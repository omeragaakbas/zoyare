"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const ChatWidget = dynamic(() => import("./ChatWidget"), { ssr: false });

/** Loads the chat once the browser is idle, so it never competes with hydration or LCP. */
export default function ClientShell() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const schedule =
      "requestIdleCallback" in window
        ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 3000 })
        : (cb: () => void) => window.setTimeout(cb, 1500);
    schedule(() => setReady(true));
  }, []);

  return ready ? <ChatWidget /> : null;
}
