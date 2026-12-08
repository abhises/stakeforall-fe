/**
 * Video links in Learning center posts: YouTube, Loom and Vimeo can be played on the page.
 * Returns the player address to put in an iframe, or null for any other link (docs, Notion…).
 */
export function videoEmbed(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  const id = (s: string | null | undefined) => (s && /^[\w-]{6,}$/.test(s) ? s : null);
  const part = (i: number) => url.pathname.split("/").filter(Boolean)[i];

  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = id(url.searchParams.get("v")) ?? (["shorts", "embed", "live"].includes(part(0)) ? id(part(1)) : null);
    return v ? `https://www.youtube-nocookie.com/embed/${v}` : null;
  }
  if (host === "youtu.be") {
    const v = id(part(0));
    return v ? `https://www.youtube-nocookie.com/embed/${v}` : null;
  }
  if (host === "loom.com" && (part(0) === "share" || part(0) === "embed")) {
    const v = id(part(1));
    return v ? `https://www.loom.com/embed/${v}` : null;
  }
  if (host === "vimeo.com" && /^\d+$/.test(part(0) ?? "")) return `https://player.vimeo.com/video/${part(0)}`;
  return null;
}

export const isVideo = (link: string) => videoEmbed(link) !== null;

/** A short label for a link: the site's name without "www.". */
export function linkHost(link: string) {
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return link;
  }
}
