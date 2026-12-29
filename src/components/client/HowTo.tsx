"use client";

import { Fragment, useEffect, useId, useState, type ReactNode } from "react";
import { cx } from "@/components/ui";
import { GUIDES, videoUrl, type Guide } from "@/domain/guide";
import { guideVideoAction } from "@/server/actions/app";

/** Per-tab memo so reopening a panel doesn't ask the server again. */
const picked = new Map<string, string | null>();

export function InfoButton({ name, open, controls, onClick }: { name: string; open: boolean; controls: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`How to do: ${name}`}
      aria-expanded={open}
      aria-controls={controls}
      onClick={onClick}
      className="grid size-11 shrink-0 place-items-center"
    >
      <span className={cx("grid size-6 place-items-center rounded-full border text-[13px] font-bold italic", open ? "border-accent bg-accent text-base" : "border-dash text-ink-2")} aria-hidden>
        i
      </span>
    </button>
  );
}

export function HowTo({ id, name, guide }: { id: string; name: string; guide: Guide }) {
  // undefined = loading, null = no video (show the search link)
  const [video, setVideo] = useState<string | null | undefined>(() => picked.get(name));
  useEffect(() => {
    if (picked.has(name)) return;
    let live = true;
    guideVideoAction(name)
      .catch(() => null)
      .then((v) => {
        picked.set(name, v);
        if (live) setVideo(v);
      });
    return () => void (live = false);
  }, [name]);

  return (
    <div id={id} className="rounded-field bg-base px-3 py-2.5 text-[14px] leading-snug">
      {guide.form ? (
        <dl className="mb-2 grid grid-cols-[auto_1fr] gap-x-2 gap-y-1.5 text-ink-2">
          {(
            [
              ["Targets", guide.form.muscles],
              ["Setup", guide.form.setup],
              ...(guide.form.bench ? ([["Bench angle", guide.form.bench]] as const) : []),
              ["Grip", guide.form.grip],
            ] as const
          ).map(([k, v]) => (
            <Fragment key={k}>
              <dt className="font-bold text-ink">{k}</dt>
              <dd>{v}</dd>
            </Fragment>
          ))}
        </dl>
      ) : null}
      {guide.form ? <p className="mb-1 font-bold text-ink">Steps</p> : null}
      <ol className="list-decimal space-y-1 pl-5 text-ink-2">
        {guide.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      {guide.form ? (
        <p className="mt-2 rounded-field bg-accent-soft px-2.5 py-2">
          <b>Mind-muscle: </b>
          {guide.form.feel}
        </p>
      ) : null}
      {video === undefined ? (
        <div className="mx-auto mt-2.5 aspect-[9/16] w-full max-w-[280px] animate-pulse rounded-field bg-card" aria-label="Loading video" />
      ) : video ? (
        <iframe
          className="mx-auto mt-2.5 block aspect-[9/16] w-full max-w-[280px] rounded-field border-0"
          src={`https://www.youtube-nocookie.com/embed/${video}?autoplay=1&mute=1&playsinline=1&loop=1&playlist=${video}&rel=0`}
          title={`How to do: ${name}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          loading="lazy"
        />
      ) : null}
      <a href={videoUrl(guide)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center font-bold text-accent">
        {video ? "More videos on YouTube" : "▶ Watch videos on YouTube"}
      </a>
    </div>
  );
}

/** A row with an "i" button beside it that opens the how-to panel underneath. */
export function WithHowTo({ name, children }: { name: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const guide = GUIDES[name];
  return (
    <div>
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1">{children}</div>
        {guide ? <InfoButton name={name} open={open} controls={id} onClick={() => setOpen(!open)} /> : null}
      </div>
      {open && guide ? (
        <div className="pt-1 pb-2">
          <HowTo id={id} name={name} guide={guide} />
        </div>
      ) : null}
    </div>
  );
}
