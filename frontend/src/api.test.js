import { afterEach, expect, test, vi } from "vitest";

import { ApiError, api, setUnauthorizedHandler } from "./api.js";
import { mockServer } from "./test-utils.js";

afterEach(() => {
  setUnauthorizedHandler(null);
  vi.unstubAllGlobals();
});

test("a 401 from a normal call tells the app the session has ended", async () => {
  const handler = vi.fn();
  setUnauthorizedHandler(handler);
  mockServer({ "GET /workspaces": () => ({ status: 401, body: { error: "Invalid or expired token" } }) });
  await expect(api("/workspaces")).rejects.toBeInstanceOf(ApiError);
  expect(handler).toHaveBeenCalledOnce();
});

test("a 401 from the sign-in calls is not a session ending", async () => {
  const handler = vi.fn();
  setUnauthorizedHandler(handler);
  mockServer({ "GET /auth/me": () => ({ status: 401, body: { error: "Authentication required" } }) });
  await expect(api("/auth/me")).rejects.toBeInstanceOf(ApiError);
  expect(handler).not.toHaveBeenCalled();
});

test("other errors do not end the session", async () => {
  const handler = vi.fn();
  setUnauthorizedHandler(handler);
  mockServer({ "GET /workspaces": () => ({ status: 403, body: { error: "Insufficient role" } }) });
  await expect(api("/workspaces")).rejects.toBeInstanceOf(ApiError);
  expect(handler).not.toHaveBeenCalled();
});