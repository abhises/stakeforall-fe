/** Helpers for blog posts' HTML, CSS and JSON-LD (admin post editor tabs and the post page). */
import type { BlogPostFull } from "./types";
import { siteUrl, type Locale } from "@/i18n/config";

/** The element the post's own CSS is limited to. */
export const POST_SCOPE = ".post-body";

/**
 * Limits a post's CSS to the article, so it can't restyle the header, footer or the rest of the site.
 *   .card { … }          ->  .post-body .card { … }
 *   :scope { … }         ->  .post-body { … }
 *   @media (…) { .x {} } ->  @media (…) { .post-body .x {} }
 * @keyframes and @font-face blocks are kept as they are.
 */
export function scopeCss(css: string, scope = POST_SCOPE): string {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/</g, "");
  let out = "";
  let i = 0;
  while (i < src.length) {
    const open = src.indexOf("{", i);
    if (open < 0) break;
    const head = src.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (j < src.length && depth) {
      if (src[j] === "{") depth++;
      else if (src[j] === "}") depth--;
      j++;
    }
    const body = src.slice(open + 1, j - 1);
    if (head.startsWith("@")) {
      if (/^@(media|supports|container|layer)\b/.test(head)) out += `${head}{${scopeCss(body, scope)}}\n`;
      else if (!/^@import\b/i.test(head)) out += `${head}{${body}}\n`;
    } else if (head) {
      const sel = head
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => (s.startsWith(":scope") ? scope + s.slice(6) : s.startsWith("&") ? scope + s.slice(1) : `${scope} ${s}`))
        .join(", ");
      out += `${sel}{${body.trim()}}\n`;
    }
    i = j;
  }
  return out;
}

/** The structured data a post gets when its JSON-LD tab is empty. */
export function autoJsonLd(post: Pick<BlogPostFull, "slug" | "title" | "excerpt" | "seoTitle" | "seoDescription" | "author" | "publishedAt">, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt || undefined,
    inLanguage: locale,
    datePublished: post.publishedAt ?? undefined,
    author: { "@type": post.author === "Stakeforall" ? "Organization" : "Person", name: post.author },
    publisher: { "@type": "Organization", name: "Stakeforall", url: siteUrl(locale) },
    mainEntityOfPage: `${siteUrl(locale)}/blog/${post.slug}`,
  };
}

/** JSON for a <script type="application/ld+json">, with `<` escaped so the text can't close the tag. */
export function jsonLdScript(text: string, fallback: object): string {
  let value: unknown = fallback;
  if (text.trim()) {
    try {
      value = JSON.parse(text);
    } catch {
      value = fallback;
    }
  }
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/** One block element per line, so generated HTML is readable in the code editor. */
export const prettyHtml = (html: string) =>
  html
    // Attributes browser extensions add to the page (only data-section is ours).
    .replace(/\s+data-(?!section=)[\w-]+(="[^"]*")?/g, "")
    .replace(/\s*(<(?:section|div|nav|h[1-6]|p|ul|ol|li|figure|figcaption|blockquote|table|thead|tbody|tr|details|summary|dl|dt|dd|hr|img)[\s>/])/g, "\n$1")
    .replace(/(<\/(?:section|div|nav|ul|ol|table|tbody|thead|details|dl)>)/g, "$1\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
