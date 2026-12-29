import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "./wordmark";
import styles from "./notice.module.css";

type NoticeProps = {
  title: string;
  message: string;
  children?: ReactNode;
};

export function Notice({ title, message, children }: NoticeProps) {
  return (
    <main className={styles.main}>
      <section className={styles.card} aria-labelledby="notice-title">
        <Link href="/" tabIndex={0} className={styles.brand} aria-label="Serrian Tide home">
          <Wordmark />
        </Link>
        <h1 id="notice-title">{title}</h1>
        <p>{message}</p>
        <nav aria-label="Page options">
          {children}
          <Link className={styles.back} href="/" tabIndex={0}>← Return to the beginning</Link>
        </nav>
      </section>
    </main>
  );
}
