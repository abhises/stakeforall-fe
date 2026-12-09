import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, hostFor, isLiveLocale, isLocale, localeForHost } from "@/i18n/config";

/** Pages of the public website, served in the language of the host (app/[lang]). Everything else is English only. */
const PUBLIC = /^\/(about|our-projects|investors|blog|s|login|forgot-password|set-password)(\/|$)/;

/** Host the visitor typed (behind nginx the original host is in x-forwarded-host). */
function requestHost(req: NextRequest) {
  return (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? req.nextUrl.host).split(",")[0].trim();
}

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const host = requestHost(req);

  const proto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");

  // A language that isn't live yet (fi.stakeforall.com while Finnish is off): the same page on the English site.
  const hostLocale = localeForHost(host);
  if (!isLiveLocale(hostLocale)) {
    return NextResponse.redirect(`${proto}://${hostFor(DEFAULT_LOCALE, host)}${pathname}${search}`, 307);
  }

  // /fi/about typed directly: the clean address on the language's host (English while that language is off)
  const first = pathname.split("/")[1];
  if (isLocale(first)) {
    const rest = pathname.slice(first.length + 1) || "/";
    return NextResponse.redirect(`${proto}://${hostFor(isLiveLocale(first) ? first : DEFAULT_LOCALE, host)}${rest}${search}`);
  }

  if (pathname === "/" || PUBLIC.test(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = `/${localeForHost(host)}${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  // Every page except API routes, Next internals and files (anything with a dot)
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};

