import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "@tanstack/react-router";
import { BookOpen, PenLine, Route, Waves } from "lucide-react";
import {
  drawBottle,
  getJournal,
  reportBottle,
  throwBottle,
  type FailReason,
  type Letter,
} from "@/lib/bottles.functions";
import { dict, localeOf } from "@/lib/copy";
import { driftKey, saveLang, storedLang, type Lang } from "@/lib/drift";
import { GlassBottle, Sea } from "@/components/glass-bottle";
import { VoyagePath } from "@/components/voyage-path";

type Journal = {
  unread: number;
  sent: Letter[];
  found: Letter[];
};

type Phase =
  | { name: "shore" }
  | { name: "compose" }
  | { name: "throwing" }
  | { name: "sent" }
  | { name: "drawing" }
  | { name: "reading"; letter: Letter; fresh: boolean; own: boolean }
  | { name: "quiet" }
  | { name: "journal" }
  | { name: "voyage"; bottleId: string; back: "reading" | "journal"; letter: Letter; own: boolean };

const emptyJournal: Journal = { unread: 0, sent: [], found: [] };

function prefersStill() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function BottleShore({ initialTide }: { initialTide: number }) {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("ar");
  const [phase, setPhase] = useState<Phase>({ name: "shore" });
  const [tide, setTide] = useState(initialTide);
  const [journal, setJournal] = useState<Journal>(emptyJournal);
  const [body, setBody] = useState("");
  const [penName, setPenName] = useState("");
  const [reason, setReason] = useState<FailReason | null>(null);
  const [reportNote, setReportNote] = useState<string | null>(null);
  const [continuesFrom, setContinuesFrom] = useState<Letter | null>(null);
  const [pending, setPending] = useState(false);
  const mark = useRef<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const t = dict(lang);
  const locale = localeOf(lang);

  useEffect(() => {
    const next = storedLang();
    setLang(next);
    mark.current = driftKey();
    const key = mark.current;
    let cancelled = false;
    getJournal({ data: { driftKey: key } })
      .then((result) => {
        if (!cancelled) setJournal(result);
      })
      .catch(() => {
        if (!cancelled) setReason("sea");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = dict(lang).name;
    saveLang(lang);
  }, [lang]);

  useEffect(() => {
    setTide(initialTide);
  }, [initialTide]);

  useEffect(() => {
    if (phase.name !== "compose") return;
    field.current?.focus();
  }, [phase.name]);

  useEffect(() => {
    if (phase.name !== "throwing") return;
    const wait = prefersStill() ? 350 : 2100;
    const timer = window.setTimeout(() => setPhase({ name: "sent" }), wait);
    return () => window.clearTimeout(timer);
  }, [phase.name]);

  function ensureMark() {
    if (!mark.current) mark.current = driftKey();
    return mark.current;
  }

  async function refreshJournal(key: string) {
    try {
      setJournal(await getJournal({ data: { driftKey: key } }));
    } catch {
      setReason("sea");
    }
  }

  async function onThrow(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    setReason(null);
    setPending(true);
    try {
      const result = await throwBottle({
        data: {
          body,
          penName,
          driftKey: ensureMark(),
          lang,
          continuesId: continuesFrom?.id ?? "",
        },
      });
      if (!result.ok) {
        setReason(result.reason);
        return;
      }
      setBody("");
      setPenName("");
      setContinuesFrom(null);
      setTide((n) => n + 1);
      setJournal((current) => ({
        ...current,
        sent: [result.letter, ...current.sent].slice(0, 24),
      }));
      setPhase({ name: "throwing" });
      void router.invalidate();
    } catch {
      setReason("sea");
    } finally {
      setPending(false);
    }
  }

  async function onDraw() {
    if (pending) return;
    setReason(null);
    setPending(true);
    setPhase({ name: "drawing" });
    const started = performance.now();
    try {
      const key = ensureMark();
      const result = await drawBottle({ data: { driftKey: key, lang } });
      const minimum = prefersStill() ? 200 : 1200;
      const wait = Math.max(0, minimum - (performance.now() - started));
      await new Promise((resolve) => window.setTimeout(resolve, wait));
      if (!result.letter) {
        setPhase({ name: "quiet" });
        return;
      }
      setJournal((current) => ({
        unread: Math.max(0, current.unread - 1),
        sent: current.sent,
        found: [result.letter, ...current.found.filter((item) => item.id !== result.letter.id)].slice(0, 24),
      }));
      setPhase({ name: "reading", letter: result.letter, fresh: true, own: false });
    } catch {
      setReason("sea");
      setPhase({ name: "shore" });
    } finally {
      setPending(false);
    }
  }

  function openCompose(from: Letter | null) {
    setReason(null);
    setContinuesFrom(from);
    setPhase({ name: "compose" });
  }

  function openVoyage(letter: Letter, own: boolean, back: "reading" | "journal") {
    setPhase({ name: "voyage", bottleId: letter.id, letter, own, back });
  }

  async function onReport(letter: Letter) {
    if (pending) return;
    setPending(true);
    setReportNote(null);
    try {
      const result = await reportBottle({
        data: { driftKey: ensureMark(), bottleId: letter.id },
      });
      if (!result.ok) {
        setReportNote(result.reason === "own" ? t.ownReport : result.reason === "limit" ? t.reportLimit : t.reasons.sea);
        return;
      }
      setReportNote(result.hidden ? t.pulled : t.reported);
      if (result.hidden) {
        setTide((n) => Math.max(0, n - 1));
        setJournal((current) => ({
          ...current,
          found: current.found.map((item) => (item.id === letter.id ? { ...item, hidden: true } : item)),
          sent: current.sent.map((item) => (item.id === letter.id ? { ...item, hidden: true } : item)),
        }));
        void router.invalidate();
      }
    } catch {
      setReportNote(t.reasons.sea);
    } finally {
      setPending(false);
    }
  }

  const pose =
    phase.name === "throwing" ? "cast" : phase.name === "drawing" ? "wash" : phase.name === "shore" || phase.name === "sent" || phase.name === "quiet" ? "idle" : "still";

  const showBottle = phase.name === "shore" || phase.name === "sent" || phase.name === "quiet" || phase.name === "throwing" || phase.name === "drawing";

  return (
    <main className="relative min-h-dvh">
      <Sea />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5">
        <header className="flex items-center justify-between gap-3 pt-5">
          <p className="font-letter text-lg text-foam">{t.name}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="icon-btn px-3 text-sm"
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            >
              {t.langLabel}
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={t.journalLabel}
              onClick={() => {
                setPhase({ name: "journal" });
                void refreshJournal(ensureMark());
              }}
            >
              <BookOpen className="size-5" strokeWidth={1.75} />
            </button>
          </div>
        </header>

        <div className="flex flex-1 flex-col">
          {phase.name === "shore" || phase.name === "sent" || phase.name === "quiet" || phase.name === "drawing" || phase.name === "throwing" ? (
            <section className="stagger pt-8" aria-live="polite">
              {phase.name === "shore" ? (
                <>
                  <p className="text-sm text-lantern">{t.kicker}</p>
                  <h1 className="mt-2 text-4xl text-foam">{t.name}</h1>
                  <p className="mt-3 max-w-md text-base leading-relaxed text-mist">{t.lede}</p>
                  <p className="mt-4 text-sm text-foam">{t.ritual}</p>
                </>
              ) : null}
              {phase.name === "throwing" ? <h1 className="text-3xl text-foam">{t.leaving}</h1> : null}
              {phase.name === "drawing" ? <h1 className="text-3xl text-foam">{t.drawing}</h1> : null}
              {phase.name === "sent" ? (
                <>
                  <p className="text-sm text-lantern">{t.kicker}</p>
                  <h1 className="mt-2 text-4xl text-foam">{t.sentTitle}</h1>
                  <p className="mt-3 max-w-md text-base leading-relaxed text-mist">{t.sentBody}</p>
                </>
              ) : null}
              {phase.name === "quiet" ? (
                <>
                  <h1 className="text-4xl text-foam">{t.quietTitle}</h1>
                  <p className="mt-3 max-w-md text-base leading-relaxed text-mist">{t.quietBody}</p>
                </>
              ) : null}
              {reason && phase.name === "shore" ? (
                <p className="mt-4 text-sm text-lantern" role="alert">
                  {t.reasons[reason]}
                </p>
              ) : null}
            </section>
          ) : (
            <div className="flex-1" />
          )}

          {showBottle ? (
            <div className="flex flex-1 items-end justify-center pb-4 pt-6">
              <GlassBottle pose={pose} />
            </div>
          ) : (
            <div className="flex-1" />
          )}
        </div>

        {phase.name === "shore" || phase.name === "sent" || phase.name === "quiet" ? (
          <div className="dock sticky bottom-0 z-10 -mx-5 flex flex-col gap-3 px-5 pb-8 pt-10">
            {phase.name === "sent" ? (
              <button type="button" className="btn btn-primary w-full" onClick={() => void onDraw()}>
                <Waves className="size-5" strokeWidth={1.75} />
                {t.draw}
              </button>
            ) : (
              <button type="button" className="btn btn-primary w-full" onClick={() => openCompose(null)}>
                <PenLine className="size-5" strokeWidth={1.75} />
                {t.write}
              </button>
            )}
            {phase.name === "sent" || phase.name === "quiet" ? (
              <button type="button" className="btn btn-quiet w-full" onClick={phase.name === "sent" ? () => openCompose(null) : () => void onDraw()}>
                {phase.name === "sent" ? t.another : t.draw}
              </button>
            ) : (
              <button type="button" className="btn btn-quiet w-full" onClick={() => void onDraw()} disabled={pending}>
                <Waves className="size-5" strokeWidth={1.75} />
                {t.draw}
              </button>
            )}
            <p className="text-center text-sm text-mist tabular-nums">
              {t.tide(tide)}
              {journal.unread > 0 ? ` · ${t.unread(journal.unread)}` : ""}
            </p>
          </div>
        ) : null}
      </div>

      {phase.name === "compose" ? (
        <form className="sheet" onSubmit={onThrow}>
          <div className="mb-3 flex items-center justify-between">
            <button type="button" className="icon-btn px-4 text-sm" onClick={() => setPhase({ name: "shore" })}>
              {t.back}
            </button>
            <p className="text-sm text-mist">{continuesFrom ? t.continueNote : t.letter}</p>
          </div>
          <div className="stationery">
            <label className="sr-only" htmlFor="letter">
              {t.letter}
            </label>
            <textarea
              id="letter"
              ref={field}
              dir="auto"
              className="letter-field"
              maxLength={480}
              value={body}
              placeholder={t.placeholder}
              onChange={(event) => setBody(event.target.value)}
            />
          </div>
          <div className="mt-4 rounded-2xl bg-paper px-4 py-3 text-ink">
            <label className="block text-sm text-ink-soft" htmlFor="pen">
              {t.penLabel}
            </label>
            <input
              id="pen"
              className="pen-field"
              dir="auto"
              maxLength={32}
              value={penName}
              placeholder={t.penPlaceholder}
              onChange={(event) => setPenName(event.target.value)}
            />
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{t.caution}</p>
            {reason ? (
              <p className="mt-2 text-sm text-ink" role="alert">
                {t.reasons[reason]}
              </p>
            ) : null}
            <button type="submit" className="btn btn-primary mt-4 w-full" disabled={pending}>
              {pending ? t.sealing : t.seal}
            </button>
          </div>
        </form>
      ) : null}

      {phase.name === "reading" ? (
        <section className="sheet" aria-live="polite">
          <div className="mb-3 flex items-center justify-between gap-3">
            <button type="button" className="icon-btn px-4 text-sm" onClick={() => setPhase({ name: "shore" })}>
              {t.shore}
            </button>
            <p className="text-sm text-lantern">{phase.fresh ? t.arrived : t.fromJournal}</p>
          </div>
          <article className="stationery">
            <div className="letter-body" dir="auto">
              {phase.letter.body}
            </div>
          </article>
          <div className="mt-4 flex flex-col gap-3">
            <p className="text-sm text-mist">
              {t.from}{" "}
              <span className="text-foam">{phase.letter.penName || t.unsigned}</span>
              <span className="tabular-nums">
                {" · "}
                {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(phase.letter.createdAt))}
              </span>
            </p>
            <p className="text-sm text-lantern">{phase.letter.hidden ? t.pulled : t.handsLine(phase.letter.hands)}</p>
            {reportNote ? (
              <p className="text-sm text-mist" role="status">
                {reportNote}
              </p>
            ) : null}
            <button type="button" className="btn btn-primary w-full" onClick={() => openCompose(phase.own ? null : phase.letter)}>
              <PenLine className="size-5" strokeWidth={1.75} />
              {t.passOn}
            </button>
            <button
              type="button"
              className="btn btn-quiet w-full"
              onClick={() => openVoyage(phase.letter, phase.own, "reading")}
            >
              <Route className="size-5" strokeWidth={1.75} />
              {t.track}
            </button>
            {phase.own ? null : (
              <button
                type="button"
                className="min-h-11 text-sm text-mist"
                onClick={() => void onReport(phase.letter)}
                disabled={pending}
              >
                {t.report}
              </button>
            )}
          </div>
        </section>
      ) : null}

      {phase.name === "journal" ? (
        <section className="sheet">
          <div className="mb-3 flex items-center justify-between">
            <button type="button" className="icon-btn px-4 text-sm" onClick={() => setPhase({ name: "shore" })}>
              {t.back}
            </button>
            <h2 className="text-xl text-foam">{t.journal}</h2>
          </div>
          <div className="min-h-0 flex-1 space-y-6 overflow-auto pb-4">
            <JournalList
              heading={t.foundHeading}
              empty={t.emptyFound}
              letters={journal.found}
              unsigned={t.unsigned}
              actionLabel={t.openLetter}
              trackLabel={t.track}
              status={(letter) => (letter.hidden ? t.pulled : t.handsLine(letter.hands))}
              onOpen={(letter) => {
                setReportNote(null);
                setPhase({ name: "reading", letter, fresh: false, own: false });
              }}
              onTrack={(letter) => openVoyage(letter, false, "journal")}
            />
            <JournalList
              heading={t.sentHeading}
              empty={t.emptySent}
              letters={journal.sent}
              unsigned={t.unsigned}
              actionLabel={t.openLetter}
              trackLabel={t.track}
              status={(letter) => (letter.hidden ? t.pulled : letter.opens > 0 ? t.opensLine(letter.opens) : t.stillAdrift)}
              onOpen={(letter) => {
                setReportNote(null);
                setPhase({ name: "reading", letter, fresh: false, own: true });
              }}
              onTrack={(letter) => openVoyage(letter, true, "journal")}
            />
          </div>
        </section>
      ) : null}

      {phase.name === "voyage" ? (
        <VoyagePath
          bottleId={phase.bottleId}
          driftKey={ensureMark()}
          lang={lang}
          onBack={() => {
            if (phase.back === "journal") setPhase({ name: "journal" });
            else setPhase({ name: "reading", letter: phase.letter, fresh: false, own: phase.own });
          }}
        />
      ) : null}
    </main>
  );
}

function JournalList({
  heading,
  empty,
  letters,
  unsigned,
  actionLabel,
  trackLabel,
  status,
  onOpen,
  onTrack,
}: {
  heading: string;
  empty: string;
  letters: Letter[];
  unsigned: string;
  actionLabel: string;
  trackLabel: string;
  status: (letter: Letter) => string;
  onOpen: (letter: Letter) => void;
  onTrack: (letter: Letter) => void;
}) {
  return (
    <div>
      <h3 className="mb-2 text-lg text-foam">{heading}</h3>
      {letters.length === 0 ? (
        <p className="text-sm text-mist">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {letters.map((letter) => (
            <li key={letter.id} className="journal-card">
              <button type="button" className="w-full text-start" onClick={() => onOpen(letter)}>
                <span className="sr-only">{actionLabel}</span>
                <span className="line-clamp-2 font-letter text-lg leading-relaxed">
                  {letter.hidden ? status(letter) : letter.body}
                </span>
                <span className="mt-1 block text-sm text-mist">{letter.penName || unsigned}</span>
                <span className="mt-1 block text-sm text-lantern">{status(letter)}</span>
              </button>
              <button type="button" className="mt-2 min-h-11 text-sm text-foam" onClick={() => onTrack(letter)}>
                {trackLabel}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
