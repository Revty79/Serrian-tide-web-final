"use client";

import { useSearchParams } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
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

export function AccountPanel() {
  // Never expose a submittable form before React can intercept native submission.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const params = useSearchParams();
  const active = tabs.find(({ id }) => id === params.get("tab"))?.id ?? "login";
  const preview = process.env.NODE_ENV === "development" && active === "recover"
    ? params.get("preview") : null;
  const view = preview === "reset" || preview === "expired" ? preview : active;
  const [draft, setDraft] = useState(emptyDraft);
  const tabList = useRef<HTMLDivElement>(null);

  function select(next: Destination) {
    const isPreview = next === "reset" || next === "expired";
    const tab = isPreview ? "recover" : next;
    const url = tab === "login" ? "/login" : "/login?tab=" + tab;
    if (view !== next) {
      window.history.pushState(null, "", isPreview ? url + "&preview=" + next : url);
    }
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

  if (!ready) return <p role="status">Loading account options…</p>;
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
      <p className={styles.preview}>
        {process.env.NODE_ENV === "development" ? "Development preview" : "Account services offline"}
        {" · Use sample details only"}
      </p>
      {tabs.map(({ id }) => (
        <div key={id} role="tabpanel" id={"panel-" + id} aria-labelledby={"tab-" + id} hidden={active !== id}>
          {active === id && (
            <AccountForm
              key={view}
              view={view}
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
