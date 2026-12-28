import { useSyncExternalStore } from "react";

import { socket } from "./socket.js";

const EVENTS = ["connect", "disconnect", "connect_error"];

function subscribe(onChange) {
  for (const event of EVENTS) socket.on(event, onChange);
  return () => {
    for (const event of EVENTS) socket.off(event, onChange);
  };
}

// "live": connected. "reconnecting": not connected, but the client is still trying.
// "offline": not connected and it has stopped (refused by the server, or hung up on purpose).
function snapshot() {
  if (socket.connected) return "live";
  return socket.active ? "reconnecting" : "offline";
}

export function useConnectionState() {
  return useSyncExternalStore(subscribe, snapshot);
}