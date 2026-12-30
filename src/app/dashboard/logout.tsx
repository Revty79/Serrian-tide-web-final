"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { submitAccount } from "../login/account-service";
import { useHint } from "@/help/use-hint";
import styles from "./dashboard.module.css";

const subscribe = () => () => {};

export function Logout() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const hint = useHint("End this session and return to the landing page.", { portal: true });

  useEffect(() => {
    // Never show a restored private document before revalidating its session.
    function hide() { document.body.style.visibility = "hidden"; }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    function invalidate(event: MessageEvent) {
      if (event.data === "changed") window.location.reload();
    }
    channel.current = "BroadcastChannel" in window ? new BroadcastChannel("serrian-session") : null;
    channel.current?.addEventListener("message", invalidate);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    return () => {
      channel.current?.close();
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
    };
  }, []);

  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      if ((await submitAccount({ kind: "logout" })).status === "signed-out") {
        channel.current?.postMessage("changed");
        window.location.replace("/");
        return;
      }
    } catch {
      // Stay on the page until the server has confirmed revocation.
    }
    setFailed(true);
    setBusy(false);
  }

  return <>
    <button type="button" className={styles.logout} {...hint.triggerProps} disabled={!ready || busy} onClick={logout}>Logout</button>
    {hint.description}
    {failed && <p role="alert">Logout failed. Please try again.</p>}
  </>;
}
