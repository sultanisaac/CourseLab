import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { Session } from "@/lib/schemas/auth";
import type { User, UserRole } from "@/lib/schemas/user";
import {
  createSessionRecord,
  deleteSessionRecord,
  destroyAllUserSessions,
  getSessionRecord,
  SESSION_TTL_SECONDS,
} from "../repositories/sessions";
import { getUserById } from "../repositories/users";

export {
  createSessionRecord,
  deleteSessionRecord,
  destroyAllUserSessions,
  getSessionRecord,
  SESSION_TTL_SECONDS,
};

export function getSessionCookieName(): string {
  return process.env.SESSION_COOKIE_NAME || "cl_session";
}

function isSecureCookie(): boolean {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  return process.env.NODE_ENV === "production" && siteUrl.startsWith("https://");
}

export async function setSessionCookie(sessionId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(getSessionCookieName(), sessionId, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(getSessionCookieName(), "", {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export interface AuthenticatedContext {
  session: Session;
  user: User;
}

/**
 * Re-validates the session cookie against Redis and loads the User record server-side.
 * Never trusts cookie presence alone.
 */
export async function getCurrentAuth(): Promise<AuthenticatedContext | null> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(getSessionCookieName())?.value;
  if (!sessionId) return null;

  const session = await getSessionRecord(sessionId);
  if (!session) return null;

  const user = await getUserById(session.userId);
  if (!user) return null;

  return { session, user };
}

export async function getCurrentUser(): Promise<User | null> {
  const auth = await getCurrentAuth();
  return auth?.user ?? null;
}

export function getHomePathForRole(role: UserRole): "/portal" | "/tutor" | "/admin" {
  if (role === "admin") return "/admin";
  if (role === "tutor") return "/tutor";
  return "/portal";
}

/**
 * Server guard for authenticated pages & layouts (checks session + verified email).
 */
export async function requireUser(locale: Locale): Promise<AuthenticatedContext> {
  const auth = await getCurrentAuth();
  if (!auth) {
    redirect({ href: "/masuk", locale });
    throw new Error("Unreachable redirect");
  }
  if (!auth.user.emailVerifiedAt) {
    redirect({ href: "/verifikasi-email", locale });
    throw new Error("Unreachable redirect");
  }
  return auth;
}

/**
 * Server guard for role-restricted routes (e.g., tutor / admin).
 */
export async function requireRole(
  allowedRoles: readonly UserRole[],
  locale: Locale,
): Promise<AuthenticatedContext> {
  const auth = await requireUser(locale);
  if (!allowedRoles.includes(auth.user.role)) {
    redirect({ href: getHomePathForRole(auth.user.role), locale });
    throw new Error("Unreachable redirect");
  }
  return auth;
}
