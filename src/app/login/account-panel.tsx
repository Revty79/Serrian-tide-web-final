"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { submitAccount } from "./account-service";
import { AccountForm } from "./account-form";
import styles from "./account.module.css";

const tabs = [
  { id: "login", label: "Login" },
  { id: "create", label: "Create Account" },
  { id: "recover", label: "Recover" },
] as const;

type Tab = (typeof tabs)[number]["id"];
export type Destination = Tab | "reset" | "expired";

// Only non-sensitive drafts live above the keyed form.
const emptyDraft = {
  identifier: "", remember: false, name: "", username: "", email: "", recoveryEmail: "",
};
export type Draft = typeof emptyDraft;

const subscribe = () => () => {};

type AccessProps = { signedIn: boolean; expired: boolean };

export function AccountPanel(props: AccessProps) {
  // Never expose a submittable form before React can intercept native submission.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return ready ? <Tabs {...props} /> : <p role="status">Loading account options…</p>;
}

function Tabs({ signedIn, expired }: AccessProps) {
  const params = useSearchParams();
  const active = tabs.find(({ id }) => id === params.get("tab"))?.id ?? "login";
  // The fragment never travels in a request URL. Remove it from history and
  // keep the credential only for the lifetime of this form.
  const [token, setToken] = useState(() => active === "recover" && location.hash.startsWith("#reset=")
    ? location.hash.slice(7) || "invalid" : undefined);
  const [link, setLink] = useState<"reset" | "expired" | "unavailable">();
  const view = active === "recover" && token && (link === "reset" || link === "expired") ? link : active;
  const inspection = useRef<ReturnType<typeof submitAccount> | null>(null);
  useEffect(() => {
    // Opening another message in the same tab may only change the fragment.
    function openLink() {
      if (location.hash.startsWith("#reset=")) location.reload();
    }
    window.addEventListener("hashchange", openLink);
    return () => window.removeEventListener("hashchange", openLink);
  }, []);
  useEffect(() => {
    if (!token) return;
    window.history.replaceState(null, "", "/login?tab=recover");
    inspection.current ??= submitAccount({ kind: "inspect" }, token);
    void inspection.current.then(({ status }) => {
      setLink(status === "valid" ? "reset" : status === "expired" ? "expired" : "unavailable");
    }).catch(() => setLink("unavailable"));
    function clear() { setToken(undefined); }
    window.addEventListener("popstate", clear);
    window.addEventListener("pagehide", clear);
    return () => {
      window.removeEventListener("popstate", clear);
      window.removeEventListener("pagehide", clear);
    };
  }, [token]);
  const [draft, setDraft] = useState(emptyDraft);
  const tabList = useRef<HTMLDivElement>(null);

  function select(next: Destination) {
    const tab = next === "reset" || next === "expired" ? "recover" : next;
    const url = tab === "login" ? "/login" : "/login?tab=" + tab;
    if (signedIn && tab !== "recover") {
      window.location.assign(url);
      return;
    }
    if (token) setToken(undefined);
    if (active !== tab) window.history.pushState(null, "", url);
    tabList.current?.querySelector<HTMLButtonElement>("#tab-" + tab)?.focus();
  }

  function navigate(event: KeyboardEvent, index: number) {
    let target: number;
    switch (event.key) {
      case "ArrowLeft": target = (index + tabs.length - 1) % tabs.length; break;
      case "ArrowRight": target = (index + 1) % tabs.length; break;
      case "Home": target = 0; break;
      case "End": target = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    select(tabs[target].id);
  }

  return (
    <>
      <div ref={tabList} className={styles.tabs} role="tablist" aria-label="Account access">
        {tabs.map(({ id, label }, index) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={"tab-" + id}
            aria-selected={active === id}
            aria-controls={"panel-" + id}
            tabIndex={active === id ? 0 : -1}
            onClick={() => select(id)}
            onKeyDown={(event) => navigate(event, index)}
          >
            {label}
          </button>
        ))}
      </div>
      {expired && active === "login" && <p className={styles.notice} role="status">Your session ended. Please sign in again.</p>}
      {token && !link && <p role="status">Checking your recovery link…</p>}
      {token && link === "unavailable" && <p role="alert">Unable to check this link. Try opening the email again later.</p>}
      {tabs.map(({ id }) => (
        <div key={id} role="tabpanel" id={"panel-" + id} aria-labelledby={"tab-" + id} hidden={active !== id}>
          {active === id && (!token || link) && (
            <AccountForm
              key={view}
              view={view}
              token={view === "reset" ? token : undefined}
              draft={draft}
              updateDraft={(change) => setDraft((previous) => ({ ...previous, ...change }))}
              select={select}
            />
          )}
        </div>
      ))}
    </>
  );
}
