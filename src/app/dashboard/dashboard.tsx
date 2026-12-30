"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Wordmark } from "@/components/wordmark";
import { GuidedTour, visibleSteps, type GuideStep } from "@/help/guided-tour";
import { useHint } from "@/help/use-hint";
import { labels, type Card } from "@/features/directory/destinations";
import { availability, cardGuide, dashboardHelp, dashboardTour } from "@/features/directory/guidance";
import { createPlayback, type Layout } from "@/features/directory/playback";
import { Logout } from "./logout";
import styles from "./dashboard.module.css";

const motionQuery = "(prefers-reduced-motion: reduce)";
function watchMotion(update: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}
const subscribe = () => () => {};
function usePreference(key: string, fallback: string) {
  const [chosen, setChosen] = useState<string>();
  const initial = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  }, () => fallback);
  return [chosen ?? initial, (value: string) => {
    setChosen(value);
    try { localStorage.setItem(key, value); } catch { /* Private browsing can block storage. */ }
  }] as const;
}

type ControlProps = {
  hint: string; label?: string; id?: string; className?: string; children: ReactNode;
  onClick: () => void; pressed?: boolean;
};
function Control({ hint, label, children, onClick, pressed, ...props }: ControlProps) {
  const { triggerProps, description } = useHint(hint, { portal: true });
  return <>
    <button type="button" {...triggerProps} {...props} aria-label={label} aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
    {description}
  </>;
}

function Compare({ layout, change }: { layout: Layout; change: (value: Layout) => void }) {
  return <div role="group" aria-label="Development layout comparison" className={styles.compare}>
    <span>Dev preview</span>
    <div>
      <Control hint="Compare compact illustrations on these cards. This choice stays in this browser."
        pressed={layout === "A"} onClick={() => change("A")}>A — Illustrations</Control>
      <Control hint="See the wider settings for the same destinations. This choice stays in this browser."
        pressed={layout === "B"} onClick={() => change("B")}>B — Animated Windows</Control>
    </div>
  </div>;
}

function DestinationCard({ card, open }: { card: Card; open: (step: GuideStep) => void }) {
  const hint = useHint(card.href ? "Enter " + card.title : card.help, { portal: true });
  const name = "card-" + card.id;
  const props = {
    ...hint.triggerProps, className: styles.select,
    "aria-label": card.title,
    "aria-describedby": name + "-copy " + hint.triggerProps["aria-describedby"],
  };
  return <article className={styles.card} id={name} data-id={card.id} aria-labelledby={name + "-title"}>
    <div className={styles.scene}>
      <canvas width="96" height="88" data-scene={card.scene} aria-hidden="true" />
    </div>
    <div className={styles.copy}>
      <h2 id={name + "-title"}>{card.title}</h2>
      <div id={name + "-copy"}>
        <p className={styles.subtitle}>{card.subtitle}</p>
        <p>{card.description}</p>
        <span hidden>{labels[card.status]}</span>
      </div>
    </div>
    {card.href ? <a {...props} href={card.href} /> :
      <button {...props} type="button" onClick={() => open(cardGuide(card, false))} />}
    {hint.description}
    {labels[card.status] && <Control className={styles.badge} label={labels[card.status] + " · " + card.title}
      hint={availability(card)} onClick={() => open(cardGuide(card, false))}>
      <span>{labels[card.status]}</span>
    </Control>}
    <Control className={styles.info} label={"Help with " + card.title}
      hint={"Find out who uses " + card.title + " and what they can do."}
      onClick={() => open(cardGuide(card, true))}><span aria-hidden="true">?</span></Control>
  </article>;
}

export function Dashboard({ username, cards, tourKey }: { username: string; cards: Card[]; tourKey: string }) {
  const [comparison, change] = usePreference("serrian.dashboard.layout", "A");
  const layout = process.env.NODE_ENV === "development" && comparison === "B" ? "B" : "A";
  const [seen, remember] = usePreference(tourKey, "new");
  const [steps, setSteps] = useState<GuideStep[]>([]);
  const [paused, setPaused] = useState(false);
  const reduced = useSyncExternalStore(watchMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const grid = useRef<HTMLDivElement>(null);
  const playback = useRef<ReturnType<typeof createPlayback> | null>(null);
  useLayoutEffect(() => {
    const player = createPlayback(grid.current!);
    playback.current = player;
    return () => player.dispose();
  }, [cards]);
  useLayoutEffect(() => {
    playback.current?.update(layout, paused, reduced);
  }, [cards, layout, paused, reduced]);

  function startTour() { setSteps(visibleSteps(dashboardTour(cards))); }
  function close() {
    if (steps.length > 1) remember("seen");
    setSteps([]);
  }
  const animationLabel = reduced ? "Reduced motion" : paused ? "Resume animations" : "Pause animations";
  return <main className={styles.dashboard} data-layout={layout} data-paused={paused || reduced}>
    <header className={styles.header}>
      <div className={styles.bar}>
        <div className={styles.identity}>
          <h1><Wordmark /></h1>
          <p id="welcome">Welcome, <strong>{username}</strong></p>
        </div>
        <div className={styles.tools}>
          <Control id="start-tour" className={styles.tour} hint="Walk through the destinations. You can skip or replay the tour at any time." onClick={startTour}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="m14.8 5.2-3 6.6-6.6 3 3-6.6z" stroke="currentColor" strokeLinejoin="round" />
              <path d="m14.8 5.2-3 6.6-3.6-3.6z" fill="currentColor" />
            </svg>
            Take a Tour
          </Control>
          <Control id="dashboard-help" hint="Learn which path to choose and how to check availability."
            onClick={() => setSteps([dashboardHelp])}>Help</Control>
          <Control className={styles.motion} label={animationLabel} hint={reduced ? "Your device’s reduced motion setting keeps the artwork still." : animationLabel + " on the cards and in the background."}
            onClick={() => reduced ? setSteps([{title: "Reduced motion", content: "Your device has requested still artwork. Turn off reduced motion in your device settings to allow dashboard animations."}]) : setPaused(!paused)}>
            <svg width="17" height="17" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d={reduced || paused ? "M4 2v12l10-6z" : "M3 2h3v12H3zM10 2h3v12h-3z"} />
            </svg>
          </Control>
          <Logout />
        </div>
      </div>
    </header>
    <div className={styles.content}>
      <div className={styles.heading}>
        <div className={styles.invitation}>
          <h2>Choose Your Path</h2>
          {seen === "new" && <div>
            <button type="button" onClick={startTour}>New here? <span>Take a Tour</span></button>
            <button type="button" aria-label="Dismiss tour invitation" onClick={() => remember("seen")}>×</button>
          </div>}
        </div>
        {process.env.NODE_ENV === "development" && <Compare layout={layout} change={change} />}
      </div>
      <div ref={grid} className={styles.grid}>
        {cards.map(card => <DestinationCard key={card.id} card={card} open={step => setSteps([step])} />)}
        {!cards.length && <p>No destinations are open to this account yet.</p>}
      </div>
    </div>
    {steps.length > 0 && <GuidedTour steps={steps} onExit={close}
      returnTarget={steps.length > 1 ? "start-tour" : undefined} />}
  </main>;
}
