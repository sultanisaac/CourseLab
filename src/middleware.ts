import createMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_LOCALE,
  isValidLocale,
  LOCALE_COOKIE_NAME,
  LOCALE_COOKIE_MAX_AGE,
  routing,
} from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

function hasLocalePrefix(pathname: string): boolean {
  return (
    pathname === "/id" ||
    pathname.startsWith("/id/") ||
    pathname === "/en" ||
    pathname.startsWith("/en/")
  );
}

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "cl_session";

function isProtectedPath(pathname: string): boolean {
  const stripped = pathname.replace(/^\/(id|en)(?=\/|$)/, "") || "/";
  return (
    stripped === "/portal" ||
    stripped.startsWith("/portal/") ||
    stripped === "/tutor" ||
    stripped.startsWith("/tutor/") ||
    stripped === "/admin" ||
    stripped.startsWith("/admin/")
  );
}

function isBackgroundOrRscRequest(request: NextRequest): boolean {
  return (
    request.headers.get("rsc") === "1" ||
    request.headers.get("next-router-prefetch") === "1" ||
    request.headers.get("purpose") === "prefetch" ||
    request.headers.get("sec-purpose") === "prefetch" ||
    request.headers.get("x-middleware-prefetch") === "1" ||
    request.nextUrl.searchParams.has("_rsc")
  );
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // For locale-less requests (e.g., "/", "/jadwal"), honor NEXT_LOCALE cookie if valid,
  // otherwise always default to Indonesian ("id") regardless of browser Accept-Language.
  if (!hasLocalePrefix(pathname)) {
    const cookieLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
    const targetLocale = isValidLocale(cookieLocale) ? cookieLocale : DEFAULT_LOCALE;
    const targetPath = pathname === "/" ? `/${targetLocale}` : `/${targetLocale}${pathname}`;
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = targetPath;
    return NextResponse.redirect(redirectUrl);
  }

  // Protected route session-cookie gate for /portal, /tutor, /admin (preserves active locale).
  // Server layouts/pages also re-validate the session & role against Redis.
  if (isProtectedPath(pathname)) {
    const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!sessionCookie) {
      const activeLocale = pathname.startsWith("/en") ? "en" : "id";
      const loginPath = activeLocale === "en" ? "/en/login" : "/id/masuk";
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = loginPath;
      redirectUrl.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(redirectUrl);
    }
  }

  const response = handleI18nRouting(request);

  // Never let background Next.js RSC/prefetch requests overwrite the user's NEXT_LOCALE cookie.
  if (isBackgroundOrRscRequest(request)) {
    return response;
  }

  // Persist the active URL locale in NEXT_LOCALE cookie on top-level document navigations.
  const activeLocale = pathname.startsWith("/en") ? "en" : "id";
  if (request.cookies.get(LOCALE_COOKIE_NAME)?.value !== activeLocale) {
    response.cookies.set(LOCALE_COOKIE_NAME, activeLocale, {
      maxAge: LOCALE_COOKIE_MAX_AGE,
      path: "/",
      sameSite: "lax",
    });
  }

  return response;
}

export const config = {
  matcher: [
    // Match all pathnames except API routes, Next.js internals, and static files with extensions
    "/((?!api|_next|_vercel|.*\\..*).*)",
  ],
};
