import "server-only";
import "./env-runtime";
import { createHash, timingSafeEqual } from "crypto";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { assertLoginAllowed, recordLoginAttempt } from "@/lib/admin-login-guard";
import { credentialVersion, recordLogout } from "@/lib/admin-session";
import {
  adminUserVersion,
  findAdminUserByEmail,
  normalizeAdminEmail,
  verifyPassword,
} from "@/lib/admin-users";
import { getClientIp } from "@/lib/rate-limit";
import { ADMIN_SESSION_MAX_AGE_S, type AdminSessionClaims } from "@/lib/session-policy";

/** Constant-time string comparison (hashing first makes the lengths equal). */
function safeEqual(a: string, b: string) {
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}

function credentialsMatch(email: string, password: string) {
  const adminEmail = process.env.ADMIN_EMAIL ?? "";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "";
  // Both comparisons always run, so timing doesn't reveal which one failed.
  const emailOk = safeEqual(email, adminEmail);
  const passwordOk = safeEqual(password, adminPassword);
  return Boolean(adminEmail && adminPassword) && emailOk && passwordOk;
}

declare module "next-auth" {
  interface User {
    /** super: the ADMIN_EMAIL account. admin: created by the super user. */
    role?: "super" | "admin";
    sv?: string;
  }
  interface Session {
    role?: "super" | "admin";
    loginAt?: AdminSessionClaims["loginAt"];
    sv?: AdminSessionClaims["sv"];
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: ADMIN_SESSION_MAX_AGE_S },
  pages: { signIn: "/admin/login" },
  callbacks: {
    // Stamp the sign-in time and credential version; requireAdmin checks both.
    jwt({ token, user }) {
      if (user) {
        token.loginAt = Date.now();
        token.role = user.role ?? "super";
        token.sv = user.sv ?? credentialVersion();
      }
      return token;
    },
    session({ session, token }) {
      session.role = token.role === "admin" ? "admin" : "super";
      session.loginAt = typeof token.loginAt === "number" ? token.loginAt : undefined;
      session.sv = typeof token.sv === "string" ? token.sv : undefined;
      return session;
    },
  },
  events: {
    async signOut(message) {
      const email = "token" in message ? message.token?.email : null;
      if (email) await recordLogout(email);
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials, request) => {
        const email = credentials?.email;
        const password = credentials?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }
        // Checked here rather than in the login page's action, because
        // /api/auth/callback/credentials reaches authorize() directly too.
        const attemptedEmail = email.trim().toLowerCase().slice(0, 254);
        const ip = getClientIp(request);
        await assertLoginAllowed(attemptedEmail, ip);

        // The super user (environment credentials), else an admin the super user created.
        if (credentialsMatch(email, password)) {
          await recordLoginAttempt(attemptedEmail, ip, true);
          return { id: "admin", email, name: "Super user", role: "super", sv: credentialVersion() };
        }
        const admin = await findAdminUserByEmail(email).catch(() => null);
        const adminOk = await verifyPassword(password, admin?.passwordHash ?? null);
        await recordLoginAttempt(attemptedEmail, ip, adminOk);
        if (!admin || !adminOk) return null;
        return {
          id: admin.id,
          email: normalizeAdminEmail(admin.email),
          name: "Admin",
          role: "admin",
          sv: adminUserVersion(admin.passwordHash),
        };
      },
    }),
  ],
});
