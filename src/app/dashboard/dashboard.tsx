"use client";
import Link from "next/link";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FloatingDelayGroup } from "@floating-ui/react";
import { Wordmark } from "@/components/wordmark";
import { GuidedTour, visibleSteps, type GuideStep } from "@/help/guided-tour";
import { HintPreference, useHint } from "@/help/use-hint";
import { badgeFor, type Card } from "@/features/directory/destinations";
import { availability, cardGuide, dashboardHelp, dashboardTour } from "@/features/directory/guidance";
import { createPlayback } from "@/features/directory/playback";
import { Logout } from "./logout";
import styles from "./dashboard.module.css";

import { submit } from "@/features/members/client";
import type { Settings } from "@/features/members/model";

const motionQuery = "(prefers-reduced-motion: reduce)";
function watchMotion(update: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}
const subscribe = () => () => {};
type ControlProps = {
  hint: string; label?: string; id?: string; className?: string; children: ReactNode;
  onClick: () => void;
};
function Control({ hint, label, children, onClick, ...props }: ControlProps) {
  const { triggerProps, description } = useHint(hint, { portal: true });
  return <>
    <button type="button" {...triggerProps} {...props} aria-label={label} onClick={onClick}>
      {children}
    </button>
    {description}
  </>;
}

function DestinationCard({ card, open }: { card: Card; open: (step: GuideStep) => void }) {
  const hint = useHint(card.href ? "Enter " + card.title : card.help, { portal: true });
  const name = "card-" + card.id;
  const props = {
    ...hint.triggerProps, className: styles.select,
    "aria-label": card.title,
    "aria-describedby": name + "-copy " + hint.triggerProps["aria-describedby"],
  };
  return <article className={styles.card} id={name} aria-labelledby={name + "-title"}>
    <div className={styles.scene}>
      <canvas width="176" height="96" data-scene={card.scene} aria-hidden="true" />
    </div>
    <div className={styles.copy}>
      <h2 id={name + "-title"}>{card.title}</h2>
      <div id={name + "-copy"}>
        <p className={styles.subtitle}>{card.subtitle}</p>
        <p>{card.description}</p>
        <span hidden>{badgeFor(card)}</span>
      </div>
    </div>
    {card.href ? <a {...props} tabIndex={0} href={card.href} /> :
      <button {...props} type="button" onClick={() => open(cardGuide(card, false))} />}
    {hint.description}
    {badgeFor(card) && <Control className={styles.badge} label={badgeFor(card) + " · " + card.title}
      hint={availability(card)} onClick={() => open(cardGuide(card, false))}>
      <span>{badgeFor(card)}</span>
    </Control>}
    <Control className={styles.info} label={"Help with " + card.title}
      hint={"Find out who uses " + card.title + " and what they can do."}
      onClick={() => open(cardGuide(card, true))}><span aria-hidden="true">?</span></Control>
  </article>;
}

export function Dashboard({ username, cards, tourKey,settings,directoryInfo,admin=false,ownerSetup=false }: {
  directoryInfo?:{key:string;title:string;help:string}; username:string; cards:Card[]; tourKey?:string; settings:Settings; admin?:boolean; ownerSetup?:boolean;
}) {
  const area=directoryInfo?.key??(admin?"admin":"dashboard");
  const legacy=useSyncExternalStore(subscribe,()=>{
    try{return !!tourKey && settings.seen===null && localStorage.getItem(tourKey)==="seen";}catch{return false;}
  },()=>false);
  useEffect(()=>{
    if(legacy)void submit({action:"tour",tour:area,legacy:true});
    if(tourKey && settings.seen!==null)try{localStorage.removeItem(tourKey);}catch{/* Storage can be unavailable. */}
  },[legacy,area,tourKey,settings.seen]);
  const [dismissed,dismiss]=useState(false);
  const invite=settings.invitations && !settings.seen?.includes(area) && !legacy && !dismissed;
  const [steps, setSteps] = useState<GuideStep[]>([]);
  const [paused, setPaused] = useState(!settings.animations);
  const byDevice = useSyncExternalStore(watchMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const reduced = byDevice || settings.reduced;
  const grid = useRef<HTMLDivElement>(null);
  const playback = useRef<ReturnType<typeof createPlayback> | null>(null);
  useLayoutEffect(() => {
    const player = createPlayback(grid.current!);
    playback.current = player;
    return () => player.dispose();
  }, [cards]);
  useLayoutEffect(() => {
    playback.current?.update(paused, reduced);
  }, [cards, paused, reduced]);

  function remember() {
    if(!invite)return;
    dismiss(true);
    if(tourKey && settings.seen===null)try{localStorage.setItem(tourKey,"seen");}catch{/* Server saves the choice. */}
    void submit({action:"tour",tour:area});
  }
  function startTour() {
    const tour=admin||directoryInfo?[
      {target:"welcome",title:directoryInfo?.title??"Administration",content:directoryInfo?.help??"These areas reflect your current staff permissions. Changes require confirmation and a reason."},
      ...cards.map(card=>({target:"card-"+card.id,title:card.title,content:card.help})),
      {target:"dashboard-help",title:"Help",content:"Use the question marks for details. Each management section explains its controls."},
      {target:"start-tour",title:"Ready to begin",content:"Return here to replay the tour at any time."}
    ]:dashboardTour(cards);
    setSteps(visibleSteps(tour));
  }
  function close() {
    if (steps.length > 1) remember();
    setSteps([]);
  }
  const animationLabel = reduced ? "Reduced motion" : paused ? "Resume animations" : "Pause animations";
  return <HintPreference value={settings.hints}><FloatingDelayGroup delay={{ open: 350 }}>
    <main className={styles.dashboard} data-paused={paused || reduced} data-admin={admin}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <div className={styles.identity}>
            <h1><Wordmark /></h1>
            <div className={styles.welcome}>
              <p id="welcome">Welcome, <strong>{username}</strong></p>
              <Link prefetch={false} id="my-account" href="/account/profile">My Account</Link>
              {(admin||directoryInfo)&&<a href="/dashboard">Dashboard</a>}
            </div>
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
              onClick={() => setSteps([directoryInfo?{title:directoryInfo.title,content:directoryInfo.help}:admin?{title:"Administration help",content:"Select an area to open it. Only areas permitted by your current roles appear. Use the question marks for guidance. Changes are reviewed before saving. Membership never grants staff authority."}:dashboardHelp])}>Help</Control>
            <Control className={styles.motion} label={animationLabel} hint={reduced ? "Your reduced motion setting keeps the artwork still." : animationLabel + " on the cards and in the background."}
              onClick={() => reduced ? setSteps([{title: "Reduced motion", content: "Your device or Personal Preferences requests still artwork. Both must allow motion to animate the dashboard."}]) : setPaused(!paused)}>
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
            <h2>{directoryInfo?.title??(admin?"Administration":"Choose Your Path")}</h2>
            {invite && <div>
              <button type="button" onClick={startTour}>New here? <span>Take a Tour</span></button>
              <button type="button" aria-label="Dismiss tour invitation" onClick={() => remember()}>×</button>
            </div>}
          </div>
        </div>
        {admin&&ownerSetup&&<aside className={styles.ownerSetup}>
          <strong>Website Owner setup is incomplete.</strong>{" "}
          Only the confirmed Website Owner can open the Migration Center.{" "}
          <Link prefetch={false} href="/account/settings#owner-setup">Open Website Owner setup</Link>
        </aside>}
        <div ref={grid} className={styles.grid}>
          {cards.map(card => <DestinationCard key={card.id} card={card} open={step => setSteps([step])} />)}
          {!cards.length && <p>No destinations are open to this account yet.</p>}
        </div>
      </div>
      {steps.length > 0 && <GuidedTour steps={steps} onExit={close}
        returnTarget={steps.length > 1 ? "start-tour" : undefined} />}
    </main>
  </FloatingDelayGroup></HintPreference>;
}
