"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useRef, useState } from "react";
import { guideFor, type Guide } from "./guides";
import styles from "./help.module.css";

export function PageHelp() {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [paused, setPaused] = useState(false);
  const guide = guideFor(pathname);
  if (pathname.startsWith("/heavens") || pathname === "/commons" || pathname === "/dashboard" || pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/account/")) return null;

  return (
    <aside className={styles.bar} aria-label="Page guidance">
      {pathname === "/login" && <Link href="/" className={styles.back} tabIndex={0}>← Back to Home</Link>}
      <button
        type="button"
        className={styles.open}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <span aria-hidden="true">?</span> Help with this page
      </button>
      <dialog
        key={pathname}
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="guide-title"
        onClick={(event) => {
          if (event.currentTarget !== event.target) return;
          const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
          if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
            event.currentTarget.close();
          }
        }}
      >
        <header>
          <h2 id="guide-title">{guide.title}</h2>
          <form method="dialog"><button type="submit">Close help</button></form>
        </header>
        <p>{guide.introduction}</p>
        <label className={styles.motion}>
          <input
            id="pause-art"
            type="checkbox"
            checked={paused}
            onChange={(event) => setPaused(event.target.checked)}
          />
          Pause background animation
        </label>
        {guide.links && (
          <nav className={styles.shortcuts} aria-label="Account shortcuts">
            {guide.links.map(({ label, href }) => (
              <Link key={href} href={href} tabIndex={0} onClick={() => dialog.current?.close()}>{label}</Link>
            ))}
          </nav>
        )}
        <Topics guide={guide} />
      </dialog>
    </aside>
  );
}

function Topics({ guide }: { guide: Guide }) {
  const [query, setQuery] = useState("");
  const topics = Object.entries(guide.topics);
  if (!topics.length) return null;
  const matches = topics.filter(([name, text]) =>
    (name + " " + text).toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <label className={styles.search}>
        Find a field or topic
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <p role="status">
        {matches.length ? guide.topicHeading : "No matching topic on this page. Try a shorter term."}
      </p>
      {matches.map(([name, text]) => (
        <section key={name}>
          <h3>{name}</h3>
          <p>{text}</p>
        </section>
      ))}
    </>
  );
}
