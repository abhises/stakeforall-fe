"use client";

/* eslint-disable @next/next/no-img-element -- post images are links typed by admins, on any host */
import Link from "next/link";
import type { ReactNode } from "react";
import { useT } from "@/i18n/client";
import type { Section } from "@/lib/types";

type Data = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");
const items = (v: unknown) => (Array.isArray(v) ? (v as Data[]) : []);

/** Links admins may use: pages on the site, anchors, https and mail. Anything else is shown as plain text. */
export const safeHref = (url: string) => (/^(\/(?!\/)|#|https?:\/\/|mailto:)/i.test(url.trim()) ? url.trim() : null);
const safeImage = (url: string) => (/^(https:\/\/|\/(?!\/))/i.test(url.trim()) ? url.trim() : null);

/** **bold** and [text](url) inside a line. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) out.push(<strong key={m.index}>{m[1]}</strong>);
    else {
      const href = safeHref(m[3]!);
      out.push(
        href ? (
          <a key={m.index} href={href} className="font-medium underline underline-offset-4" {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {m[2]}
          </a>
        ) : (
          m[2]
        ),
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Paragraphs split by empty lines; "- " lines make a list, "### " a small heading. */
export function RichText({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className={`space-y-4 ${className}`}>
      {blocks.map((b, i) => {
        if (b.startsWith("### ")) return <h3 key={i} className="pt-2 text-xl font-bold text-ink">{inline(b.slice(4))}</h3>;
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*[-•] /.test(l)))
          return (
            <ul key={i} className="list-disc space-y-1.5 pl-6">
              {lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-•] /, ""))}</li>)}
            </ul>
          );
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                {inline(l)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

const anchor = (s: Section) => `s-${s.id}`;
const Heading = ({ children }: { children: string }) => (children ? <h2 className="text-2xl font-bold text-ink sm:text-3xl">{children}</h2> : null);

function SectionBlock({ s }: { s: Section }) {
  const d = s.data ?? {};
  switch (s.type) {
    case "text":
      return (
        <div className="space-y-4">
          <Heading>{str(d.heading)}</Heading>
          <RichText text={str(d.body)} className="text-[17px] leading-relaxed text-ink/85" />
        </div>
      );
    case "image": {
      const src = safeImage(str(d.url));
      if (!src) return null;
      return (
        <figure className={d.wide === true ? "lg:-mx-16" : ""}>
          <img src={src} alt={str(d.alt)} loading="lazy" className="w-full rounded-2xl bg-paper object-cover" />
          {str(d.caption) && <figcaption className="mt-2 text-sm text-muted">{str(d.caption)}</figcaption>}
        </figure>
      );
    }
    case "quote":
      return (
        <figure className="border-l-4 border-lime pl-5 sm:pl-6">
          <blockquote className="text-2xl leading-snug font-semibold sm:text-3xl">“{str(d.quote)}”</blockquote>
          {str(d.by) && <figcaption className="mt-3 font-mono text-xs uppercase tracking-wider text-muted">{str(d.by)}</figcaption>}
        </figure>
      );
    case "points":
      return (
        <div className="space-y-5">
          <Heading>{str(d.heading)}</Heading>
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {items(d.items).map((it, i) => (
              <li key={i} className="rounded-2xl bg-paper p-5">
                <span className="font-mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-lg font-bold">{str(it.title)}</h3>
                {str(it.text) && <RichText text={str(it.text)} className="mt-1 text-[15px] text-ink/75" />}
              </li>
            ))}
          </ol>
        </div>
      );
    case "stats":
      return (
        <div className="space-y-5">
          <Heading>{str(d.heading)}</Heading>
          <dl className="grid grid-cols-1 gap-3 rounded-2xl bg-ink p-6 text-white sm:grid-cols-3">
            {items(d.items).map((it, i) => (
              <div key={i}>
                <dt className="font-mono text-3xl font-semibold text-lime sm:text-4xl">{str(it.value)}</dt>
                <dd className="mt-1 text-sm text-white/65">{str(it.label)}</dd>
              </div>
            ))}
          </dl>
        </div>
      );
    case "faq":
      return (
        <div className="space-y-4">
          <Heading>{str(d.heading)}</Heading>
          <div className="divide-y divide-line border-y border-line">
            {items(d.items).map((it, i) => (
              <details key={i} className="group py-4" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {str(it.q)}
                  <span className="font-mono text-xl text-muted transition-transform group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <RichText text={str(it.a)} className="mt-2 text-ink/75" />
              </details>
            ))}
          </div>
        </div>
      );
    case "cta": {
      const href = safeHref(str(d.url));
      const dark = d.style === "dark";
      return (
        <div className={`rounded-3xl p-6 sm:p-10 ${dark ? "bg-ink text-white" : "bg-lime"}`}>
          {str(d.heading) && <h2 className="text-2xl font-bold sm:text-3xl">{str(d.heading)}</h2>}
          {str(d.text) && <RichText text={str(d.text)} className={`mt-2 ${dark ? "text-white/75" : "text-ink/80"}`} />}
          {href && str(d.button) && (
            <Link href={href} className={`${dark ? "btn-lime" : "btn-dark"} mt-5 px-5 py-3`}>{str(d.button)}</Link>
          )}
        </div>
      );
    }
    default:
      return null;
  }
}

/** Headings of the visible sections, for the table of contents. */
export const tocOf = (sections: Section[]) =>
  sections.filter((s) => !s.hidden && str(s.data?.heading)).map((s) => ({ id: anchor(s), label: str(s.data.heading) }));

/**
 * A blog post's sections, with a table of contents beside them when there are three or more headings.
 * `selected` outlines one section (the admin editor's preview).
 */
export function SectionsView({ sections, selected }: { sections: Section[]; selected?: string | null }) {
  const t = useT();
  const visible = sections.filter((s) => !s.hidden);
  const toc = tocOf(visible);
  const body = (
    <div className="min-w-0 space-y-10">
      {visible.map((s) => (
        <section
          key={s.id}
          id={anchor(s)}
          data-section={s.id}
          className={`scroll-mt-24 ${selected === s.id ? "rounded-lg outline-2 outline-offset-8 outline-lime-deep outline-dashed" : ""}`}
        >
          <SectionBlock s={s} />
        </section>
      ))}
    </div>
  );
  if (toc.length < 3) return <div className="mx-auto max-w-3xl">{body}</div>;
  return (
    <div className="mx-auto grid grid-cols-1 max-w-5xl gap-10 lg:grid-cols-[200px_1fr]">
      <nav aria-label={t("On this page")} className="self-start lg:sticky lg:top-24">
        <p className="font-mono text-[11px] uppercase tracking-widest text-muted">{t("On this page")}</p>
        <ol className="mt-3 space-y-2 border-l border-line text-sm">
          {toc.map((h) => (
            <li key={h.id}>
              <a href={`#${h.id}`} className="-ml-px block border-l border-transparent pl-3 text-ink/70 hover:border-ink hover:text-ink">{h.label}</a>
            </li>
          ))}
        </ol>
      </nav>
      {body}
    </div>
  );
}
