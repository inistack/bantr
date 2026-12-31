import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

import App from "./App.jsx";
import { socket } from "./socket.js";
import { ADA, mockServer } from "./test-utils.js";

const ALPHA = { id: "w1", name: "Alpha", slug: "alpha", role: "owner" };

function setup(routes = {}) {
  socket.responders["channel.join"] = () => ({ ok: true, last_seq: 0 });
  mockServer({
    "GET /auth/me": () => ({ body: ADA }),
    "GET /workspaces": () => ({ body: [ALPHA] }),
    "GET /workspaces/w1/channels": () => ({ body: [{ id: "c1", name: "general" }] }),
    "GET /workspaces/w1/channels/c1/messages": () => ({ body: [] }),
    ...routes,
  });
  render(<App />);
}

afterEach(() => vi.unstubAllGlobals());

test("a 401 while using the app returns you to sign-in with an explanation", async () => {
  const user = userEvent.setup();
  setup({
    "POST /workspaces/w1/channels/c1/messages": () => ({
      status: 401,
      body: { error: "Invalid or expired token" },
    }),
  });
  await user.type(await screen.findByLabelText("Message"), "hello");
  await user.click(screen.getByRole("button", { name: "Send" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Your session expired");
  expect(screen.getByText("Sign in with GitHub")).toBeInTheDocument();
});

test("a socket refused as unauthorized ends the session", async () => {
  setup();
  await screen.findByRole("heading", { name: "# general" });
  act(() => socket.trigger("connect_error", new Error("unauthorized")));
  expect(await screen.findByRole("alert")).toHaveTextContent("Your session expired");
});

test("other connection errors are retried, not treated as a dead session", async () => {
  setup();
  await screen.findByRole("heading", { name: "# general" });
  act(() => socket.drop());
  act(() => socket.trigger("connect_error", new Error("websocket error")));
  expect(screen.getByText("○ reconnecting…")).toBeInTheDocument();
  expect(screen.queryByText("Sign in with GitHub")).not.toBeInTheDocument();
});

test("the badge tells live, reconnecting and offline apart", async () => {
  setup();
  expect(await screen.findByText("● live")).toBeInTheDocument();
  await screen.findByRole("heading", { name: "# general" }); 
  act(() => socket.drop());
  expect(screen.getByText("○ reconnecting…")).toBeInTheDocument();
  act(() => socket.connect());
  expect(screen.getByText("● live")).toBeInTheDocument();
  act(() => socket.disconnect());
  expect(screen.getByText("○ offline")).toBeInTheDocument();
});

test("a failed first load offers a reload", async () => {
  mockServer({
    "GET /auth/me": () => ({ body: ADA }),
    "GET /workspaces": () => ({ status: 500, body: { error: "Internal Server Error" } }),
  });
  render(<App />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Internal Server Error");
  expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
});