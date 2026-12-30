import type { GuideStep } from "@/help/guided-tour";
import { badgeFor, type Card } from "./destinations";

export function availability(card: Card) {
  if (card.status === "coming-soon") return "This area is under construction. You can read about it here, but it isn’t open yet.";
  if (!card.href) return "This area requires access that hasn’t been granted to this account.";
  return card.status === "in-development" ? "This preview is for authorized testing." : "Select this destination to enter.";
}

export function cardGuide(card: Card, details: boolean): GuideStep {
  return {
    target: "card-" + card.id,
    title: details ? card.title : badgeFor(card) || card.title,
    content: <>
      <p><strong>{details ? card.subtitle : card.title}</strong></p>
      <p>{details ? card.help : card.description}</p>
      {(!card.href || card.status==="in-development") && <p>{availability(card)}</p>}
    </>,
  };
}

export const dashboardHelp: GuideStep = {
  title: "Finding your way",
  content: <>
    <p>Your dashboard brings together the places you’ll use to prepare and play. Select a card to check access or use its question mark for more detail.</p>
    <p>Choose My Account beside your username for your profile, benefits, security and preferences. Staff Only requires a separate grant.</p>
    <p><strong>The Heavens</strong> is where a G.O.D. prepares campaigns. <strong>The Realms</strong> is where players manage characters.</p>
    <p><strong>Worlds</strong> is for building settings and maps. <strong>Convergence</strong> is for playing or running a live session.</p>
    <p><strong>Coming Soon</strong> means an area is under construction. Its illustration previews its purpose.</p>
    <p>Hover over or focus a card to see it in action. Use the motion control to pause animations. Choose <strong>Take a Tour</strong> any time to replay the walkthrough.</p>
  </>,
};

const tourCopy: Record<string,string> = {
  heavens: "Every Player can create skills, races, creatures, derived abilities and items here. Explore Worlds for individual residents.",
  realms: "As a player, you’ll create characters here and manage their skills, equipment and progression.",
  worlds: "Build a setting for your adventures. Atlas will let you make maps and place settlements in your world.",
  admin: "Open the staff directory for account, membership and permission tools. Only the sections you can access will appear.",
  commons: "Open The Commons to join a room, find friends and send private messages. Choose Privacy to set who can reach you.",
  convergence: "This is where live gameplay will happen. Join as a player or run a session as the G.O.D.",
  shop: "The future Serrian Tide marketplace will offer products, adventures and additional content.",
};

export function dashboardTour(cards: Card[]): GuideStep[] {
  return [
    { target: "welcome", title: "Welcome to Serrian Tide.",
      content: "This dashboard is your starting point for creating characters, building worlds, running campaigns and joining adventures." },
    { target:"my-account",title:"My Account",content:"Manage your profile, membership, security and personal preferences here." },
    ...cards.filter(card=>card.id!=="admin"||card.href).map(card => ({
      target: "card-" + card.id, title: card.title,
      content: <>
        <p>{tourCopy[card.id] ?? card.help}</p>
        {card.status === "coming-soon" ? <p><strong>Coming Soon</strong> · This area isn’t open yet.</p>
          : <p>{availability(card)}</p>}
      </>,
    })),
    { target: "dashboard-help", title: "Help", content: "Open Help for an overview. Each card’s question mark explains who it’s for and what you’ll be able to do. Take a Tour replays these steps." },
    { target: "start-tour", title: "You’re ready to explore", content: "Return to Take a Tour whenever you need a reminder. You can leave at any step and start again later." },
  ];
}
