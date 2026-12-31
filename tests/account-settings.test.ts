import { afterEach, expect, it, vi } from "vitest";
import { createAuth } from "@/lib/auth";

const store = vi.hoisted(() => ({
  user: [] as { id: string; email: string }[],
  session: [],
  account: [],
  verification: [],
  rateLimit: [],
}));
vi.mock("@/db", () => ({
  getDb: () => ({ query: { user: { findFirst: async () => store.user[0] } } }),
}));
vi.mock("better-auth/adapters/drizzle", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return { drizzleAdapter: () => memoryAdapter(store) };
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const records of Object.values(store)) records.length = 0;
});

it("lets the client replace the handoff password and revokes earlier sessions", async () => {
  vi.stubEnv("DATABASE_URL", "postgresql://test");
  vi.stubEnv("BETTER_AUTH_URL", "https://store.example");
  vi.stubEnv(
    "BETTER_AUTH_SECRET",
    "development-test-secret-at-least-32-characters",
  );
  vi.stubEnv("ADMIN_EMAILS", "owner@example.com");
  const auth = createAuth();
  const password = "original-test-password";
  const email = "owner@example.com";
  await createAuth(true).api.signUpEmail({
    body: { email, password, name: "Owner" },
  });
  async function login(address: string, secret: string) {
    const response = await auth.api.signInEmail({
      body: { email: address, password: secret },
      asResponse: true,
    });
    expect(response.status).toBe(200);
    return new Headers({
      cookie: response.headers
        .getSetCookie()
        .map((cookie) => cookie.split(";")[0])
        .join("; "),
    });
  }
  const headers = await login(email, password);
  const newPassword = "replacement-test-password";
  await expect(
    auth.api.changePassword({
      headers,
      body: { currentPassword: "incorrect", newPassword },
    }),
  ).rejects.toThrow();
  await auth.api.changePassword({
    headers,
    body: { currentPassword: password, newPassword, revokeOtherSessions: true },
  });
  expect(await auth.api.getSession({ headers })).toBeNull();
  const oldLogin = await auth.api.signInEmail({
    body: { email, password },
    asResponse: true,
  });
  expect(oldLogin.ok).toBe(false);
  await login(email, newPassword);
  vi.stubEnv("ADMIN_EMAILS", "another@example.com");
  const denied = await auth.api.signInEmail({
    body: { email, password: newPassword },
    asResponse: true,
  });
  expect(denied.ok).toBe(false);
});
