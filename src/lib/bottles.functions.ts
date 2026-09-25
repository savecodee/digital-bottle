import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getSql } from "@/lib/db";

export type LetterLang = "ar" | "en";

export type Letter = {
  id: string;
  body: string;
  penName: string;
  createdAt: string;
  lang: LetterLang;
  voyageId: string;
  opens: number;
  hands: number;
  hidden: boolean;
};

export type VoyageStop = {
  id: string;
  body: string | null;
  penName: string;
  createdAt: string;
  opens: number;
  mine: boolean;
  hidden: boolean;
  lang: LetterLang;
};

export type FailReason = "empty" | "long" | "slow" | "private" | "full" | "sea";

const driftKeySchema = z.string().regex(/^[a-zA-Z0-9-]{16,80}$/);
const langSchema = z.enum(["ar", "en"]);

const throwSchema = z.object({
  body: z.string().max(2000),
  penName: z.string().max(80).optional().default(""),
  driftKey: driftKeySchema,
  lang: langSchema,
  continuesId: z.string().max(80).optional().default(""),
});

const keySchema = z.object({
  driftKey: driftKeySchema,
  lang: langSchema.optional().default("ar"),
});

const reportSchema = z.object({
  driftKey: driftKeySchema,
  bottleId: z.string().min(1).max(80),
});

const voyageSchema = z.object({
  driftKey: driftKeySchema,
  bottleId: z.string().min(1).max(80),
});

const PRIVATE =
  /([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})|(\+?\d[\d\s().-]{7,}\d)/i;

type RichRow = {
  id: string;
  body: string;
  pen_name: string;
  created_at: string | Date;
  lang: string;
  voyage_id: string | null;
  opens: number;
  hands: number;
  hidden: boolean;
};

function iso(value: string | Date): string {
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function asLang(value: string): LetterLang {
  return value === "en" ? "en" : "ar";
}

function toLetter(row: RichRow): Letter {
  return {
    id: row.id,
    body: row.body,
    penName: row.pen_name,
    createdAt: iso(row.created_at),
    lang: asLang(row.lang),
    voyageId: row.voyage_id || row.id,
    opens: row.opens ?? 0,
    hands: row.hands ?? 1,
    hidden: Boolean(row.hidden),
  };
}

function cleanBody(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cleanName(raw: string): string {
  return raw.replace(/[\u0000-\u001F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 32);
}

export const getTide = createServerFn({ method: "GET" }).handler(async () => {
  const sql = await getSql();
  const rows = await sql<{ tide: number }>`
    select count(*) as tide from bottles where hidden = false
  `;
  return { tide: rows[0]?.tide ?? 0 };
});

export const getJournal = createServerFn({ method: "POST" })
  .validator((data: unknown) => keySchema.parse(data))
  .handler(async ({ data }) => {
    const sql = await getSql();
    const sentRows = await sql<RichRow>`
      select
        b.id, b.body, b.pen_name, b.created_at, b.lang, b.voyage_id, b.hidden,
        (select count(*) from finds f where f.bottle_id = b.id) as opens,
        (select count(*) from bottles v where v.voyage_id = b.voyage_id) as hands
      from bottles b
      where b.drift_key = ${data.driftKey}
      order by b.created_at desc
      limit 24
    `;
    const foundRows = await sql<RichRow>`
      select
        b.id, b.body, b.pen_name, b.created_at, b.lang, b.voyage_id, b.hidden,
        (select count(*) from finds f2 where f2.bottle_id = b.id) as opens,
        (select count(*) from bottles v where v.voyage_id = b.voyage_id) as hands
      from finds f
      join bottles b on b.id = f.bottle_id
      where f.drift_key = ${data.driftKey}
      order by f.created_at desc
      limit 24
    `;
    const unreadRows = await sql<{ unread: number }>`
      select count(*) as unread
      from bottles b
      where b.hidden = false
        and b.drift_key <> ${data.driftKey}
        and not exists (
          select 1 from finds f
          where f.bottle_id = b.id and f.drift_key = ${data.driftKey}
        )
        and not exists (
          select 1 from reports r
          where r.bottle_id = b.id and r.drift_key = ${data.driftKey}
        )
    `;
    return {
      unread: unreadRows[0]?.unread ?? 0,
      sent: sentRows.map(toLetter),
      found: foundRows.map(toLetter),
    };
  });

export const throwBottle = createServerFn({ method: "POST" })
  .validator((data: unknown) => throwSchema.parse(data))
  .handler(async ({ data }) => {
    const body = cleanBody(data.body);
    const penName = cleanName(data.penName);
    if (!body) return { ok: false as const, reason: "empty" as const };
    if (body.length > 420) return { ok: false as const, reason: "long" as const };
    if (PRIVATE.test(body) || PRIVATE.test(penName)) {
      return { ok: false as const, reason: "private" as const };
    }

    const sql = await getSql();
    const recent = await sql<{ n: number }>`
      select count(*) as n from bottles
      where drift_key = ${data.driftKey}
        and created_at > now() - interval '20 seconds'
    `;
    if ((recent[0]?.n ?? 0) >= 1) {
      return { ok: false as const, reason: "slow" as const };
    }
    const lifetime = await sql<{ n: number }>`
      select count(*) as n from bottles where drift_key = ${data.driftKey}
    `;
    if ((lifetime[0]?.n ?? 0) >= 30) {
      return { ok: false as const, reason: "full" as const };
    }

    let voyageId = "";
    let prevId: string | null = null;
    if (data.continuesId) {
      const prev = await sql<{ id: string; voyage_id: string | null }>`
        select b.id, b.voyage_id
        from bottles b
        join finds f on f.bottle_id = b.id and f.drift_key = ${data.driftKey}
        where b.id = ${data.continuesId}
          and b.drift_key <> ${data.driftKey}
        limit 1
      `;
      if (prev[0]) {
        voyageId = prev[0].voyage_id || prev[0].id;
        prevId = prev[0].id;
      }
    }

    const id = crypto.randomUUID();
    if (!voyageId) voyageId = id;
    const rows = await sql<RichRow>`
      insert into bottles (id, body, pen_name, drift_key, lang, voyage_id, prev_id)
      values (${id}, ${body}, ${penName}, ${data.driftKey}, ${data.lang}, ${voyageId}, ${prevId})
      returning
        id, body, pen_name, created_at, lang, voyage_id, hidden,
        0::int as opens,
        1::int as hands
    `;
    const row = rows[0];
    if (!row) return { ok: false as const, reason: "sea" as const };
    const hands = await sql<{ hands: number }>`
      select count(*) as hands from bottles where voyage_id = ${voyageId}
    `;
    row.hands = hands[0]?.hands ?? 1;
    return { ok: true as const, letter: toLetter(row) };
  });

export const drawBottle = createServerFn({ method: "POST" })
  .validator((data: unknown) => keySchema.parse(data))
  .handler(async ({ data }) => {
    const sql = await getSql();
    const rows = await sql<RichRow>`
      select
        b.id, b.body, b.pen_name, b.created_at, b.lang, b.voyage_id, b.hidden,
        (select count(*) from finds f where f.bottle_id = b.id) as opens,
        (select count(*) from bottles v where v.voyage_id = b.voyage_id) as hands
      from bottles b
      where b.hidden = false
        and b.drift_key <> ${data.driftKey}
        and not exists (
          select 1 from finds f
          where f.bottle_id = b.id and f.drift_key = ${data.driftKey}
        )
        and not exists (
          select 1 from reports r
          where r.bottle_id = b.id and r.drift_key = ${data.driftKey}
        )
      order by case when b.lang = ${data.lang} then 0 else 1 end, random()
      limit 1
    `;
    const row = rows[0];
    if (!row) return { ok: true as const, letter: null };

    await sql`
      insert into finds (id, bottle_id, drift_key)
      values (${crypto.randomUUID()}, ${row.id}, ${data.driftKey})
      on conflict (bottle_id, drift_key) do nothing
    `;
    row.opens = (row.opens ?? 0) + 1;
    return { ok: true as const, letter: toLetter(row) };
  });

export const reportBottle = createServerFn({ method: "POST" })
  .validator((data: unknown) => reportSchema.parse(data))
  .handler(async ({ data }) => {
    const sql = await getSql();
    const owned = await sql<{ id: string }>`
      select id from bottles
      where id = ${data.bottleId} and drift_key = ${data.driftKey}
      limit 1
    `;
    if (owned[0]) return { ok: false as const, reason: "own" as const };

    const recent = await sql<{ n: number }>`
      select count(*) as n from reports
      where drift_key = ${data.driftKey}
        and created_at > now() - interval '1 day'
    `;
    if ((recent[0]?.n ?? 0) >= 8) {
      return { ok: false as const, reason: "limit" as const };
    }

    await sql`
      insert into reports (id, bottle_id, drift_key)
      values (${crypto.randomUUID()}, ${data.bottleId}, ${data.driftKey})
      on conflict (bottle_id, drift_key) do nothing
    `;
    const counted = await sql<{ n: number }>`
      select count(*) as n from reports where bottle_id = ${data.bottleId}
    `;
    const hidden = (counted[0]?.n ?? 0) >= 2;
    if (hidden) {
      await sql`update bottles set hidden = true where id = ${data.bottleId}`;
    }
    return { ok: true as const, hidden };
  });

export const getVoyage = createServerFn({ method: "POST" })
  .validator((data: unknown) => voyageSchema.parse(data))
  .handler(async ({ data }) => {
    const sql = await getSql();
    const head = await sql<{ voyage_id: string | null }>`
      select voyage_id from bottles where id = ${data.bottleId} limit 1
    `;
    if (!head[0]) return { stops: [] as VoyageStop[] };
    const voyageId = head[0].voyage_id || data.bottleId;
    const rows = await sql<{
      id: string;
      body: string;
      pen_name: string;
      created_at: string | Date;
      lang: string;
      hidden: boolean;
      mine: boolean;
      opens: number;
    }>`
      select
        id, body, pen_name, created_at, lang, hidden,
        (drift_key = ${data.driftKey}) as mine,
        (select count(*) from finds f where f.bottle_id = bottles.id) as opens
      from bottles
      where voyage_id = ${voyageId}
      order by created_at asc
      limit 40
    `;
    return {
      stops: rows.map((row) => {
        const mine = Boolean(row.mine);
        const hidden = Boolean(row.hidden);
        const concealed = hidden && !mine;
        return {
          id: row.id,
          body: concealed ? null : row.body,
          penName: concealed ? "" : row.pen_name,
          createdAt: iso(row.created_at),
          opens: row.opens ?? 0,
          mine,
          hidden,
          lang: asLang(row.lang),
        } satisfies VoyageStop;
      }),
    };
  });

