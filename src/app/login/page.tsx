import Link from "next/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/wordmark";
import { AccountPanel } from "./account-panel";
import styles from "./account.module.css";

export const metadata = { title: "Account access" };

export default function AccountAccess() {
  return (
    <main className={styles.main}>
      <section className={styles.card} aria-label="Account access">
        <header className={styles.heading}>
          <h1>
            <Link href="/" tabIndex={0} aria-label="Serrian Tide home"><Wordmark /></Link>
          </h1>
          <p>Begin your journey</p>
        </header>
        <Suspense fallback={<p role="status">Loading account options…</p>}>
          <AccountPanel />
        </Suspense>
        <noscript>Enable JavaScript to use the account forms.</noscript>
      </section>
    </main>
  );
}
