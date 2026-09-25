import { useEffect, useState } from "react";
import { getVoyage, type VoyageStop } from "@/lib/bottles.functions";
import { dict, localeOf } from "@/lib/copy";
import type { Lang } from "@/lib/drift";

export function VoyagePath({
  bottleId,
  driftKey,
  lang,
  onBack,
}: {
  bottleId: string;
  driftKey: string;
  lang: Lang;
  onBack: () => void;
}) {
  const t = dict(lang);
  const locale = localeOf(lang);
  const [stops, setStops] = useState<VoyageStop[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setStops(null);
    setFailed(false);
    getVoyage({ data: { driftKey, bottleId } })
      .then((result) => {
        if (!cancelled) setStops(result.stops);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [bottleId, driftKey]);

  return (
    <section className="sheet">
      <div className="mb-3 flex items-center justify-between gap-3">
        <button type="button" className="icon-btn px-4 text-sm" onClick={onBack}>
          {t.back}
        </button>
        <h2 className="text-xl text-foam">{t.voyageTitle}</h2>
      </div>
      <p className="mb-4 text-sm leading-relaxed text-mist">{t.voyageLede}</p>
      {failed ? <p className="text-sm text-lantern">{t.reasons.sea}</p> : null}
      {stops === null && !failed ? <p className="text-sm text-mist">{t.drawing}</p> : null}
      {stops && stops.length > 0 ? (
        <ol className="voyage">
          {stops.map((stop, index) => (
            <li
              key={stop.id}
              className={`voyage-stop${stop.mine ? " mine" : ""}${stop.hidden ? " pulled" : ""}`}
              dir={stop.lang === "en" ? "ltr" : "rtl"}
            >
              <p className="text-xs text-ink-soft">
                {index === 0 ? t.firstHand : t.nextHand}
                {stop.mine ? ` · ${t.yourHand}` : ""}
              </p>
              {stop.hidden && !stop.mine ? (
                <p className="mt-1 text-base text-mist">{t.pulled}</p>
              ) : (
                <p className="mt-1 font-letter text-lg leading-relaxed whitespace-pre-wrap">{stop.body}</p>
              )}
              <p className="mt-2 text-sm text-ink-soft">
                {!stop.hidden || stop.mine ? stop.penName || t.unsigned : t.pulled}
                <span className="tabular-nums">
                  {" · "}
                  {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(stop.createdAt))}
                </span>
              </p>
              {stop.hidden && !stop.mine ? null : (
                <p className="mt-1 text-sm text-ink-soft">{t.opensLine(stop.opens)}</p>
              )}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
