import { useLayoutEffect } from "react";

import Chat from "./Chat.jsx";
import { useAuth } from "./auth-context.js";
import { socket } from "./socket.js";
import { useConnectionState } from "./useConnectionState.js";

const LABELS = { live: "● live", reconnecting: "○ reconnecting…", offline: "○ offline" };

function ConnectionBadge() {
  const state = useConnectionState();
  return (
    <span className="badge" aria-live="polite">
      {LABELS[state]}
    </span>
  );
}

export default function Home() {
  const { user, logout, expireSession } = useAuth();

  // One socket for the whole signed-in session. Connecting in a layout effect means it starts
  // before the first paint, so the badge never flashes "offline" on the way in.
  useLayoutEffect(() => {
    // A refused connection (missing or expired cookie) is not retried by the client: it ends the session.
    const onError = (error) => {
      if (error.message === "unauthorized") expireSession();
    };
    socket.on("connect_error", onError);
    socket.connect();
    return () => {
      socket.off("connect_error", onError);
      socket.disconnect();
    };
  }, [expireSession]);

  return (
    <div className="shell">
      <header className="bar">
        <strong>bantr</strong>
        <span>
          <ConnectionBadge />
          Signed in as <strong>{user.name}</strong> <button onClick={logout}>Sign out</button>
        </span>
      </header>
      <Chat />
    </div>
  );
}