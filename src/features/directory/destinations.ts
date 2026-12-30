export type Status = "coming-soon" | "in-development" | "available";
export type Destination = {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  description: string;
  help: string;
  route: `/${string}`;
  scene: string;
  status: Status;
  permission: string | null;
};

export const directory: readonly Destination[] = [
  {
    id: "heavens", order: 1, title: "THE HEAVENS", subtitle: "G.O.D. Access",
    description: "Create and manage campaigns, customize game content, and prepare adventures for your players.",
    help: "Start here if you are running a game. Manage campaigns, NPCs, creatures, available races, skills and other content used throughout your adventures.",
    route: "/heavens", scene: "heavens", permission: null, status: "coming-soon",
  },
  {
    id: "realms", order: 2, title: "THE REALMS", subtitle: "Player Access",
    description: "Create characters, manage their progression and prepare for your next adventure.",
    help: "Start here if you want to create or manage a character, spend experience points, organize equipment, develop skills or prepare your spellbook.",
    route: "/realms", scene: "realms", permission: null, status: "coming-soon",
  },
  {
    id: "worlds", order: 3, title: "WORLDS", subtitle: "World Building",
    description: "Create and explore worlds, maps, settlements and the stories that bring them to life.",
    help: "Build the settings for your adventures. Use Atlas to create maps and organize locations, histories, cultures and other world information.",
    route: "/worlds", scene: "worlds", permission: null, status: "coming-soon",
  },
  {
    id: "admin", order: 4, title: "ADMIN", subtitle: "System Administration",
    description: "Manage website users, permissions, official content and system administration.",
    help: "Administrative tools for authorized staff responsible for managing Serrian Tide, its official content and website operations.",
    route: "/admin", scene: "admin", permission: "admin.enter", status: "available",
  },
  {
    id: "commons", order: 5, title: "THE COMMONS", subtitle: "Community & Communication",
    description: "Connect with other players and members of the Serrian Tide community.",
    help: "Visit the community communication center to interact with other members and participate in conversations.",
    route: "/commons", scene: "commons", permission: null, status: "in-development",
  },
  {
    id: "convergence", order: 6, title: "CONVERGENCE", subtitle: "Campaign Gameplay",
    description: "Join your fellow adventurers or run a live tabletop session as the G.O.D.",
    help: "Enter live adventures, explore maps, interact with characters and creatures, participate in combat or manage an active game session.",
    route: "/convergence", scene: "convergence", permission: null, status: "coming-soon",
  },
  {
    id: "shop", order: 7, title: "SHOP", subtitle: "Serrian Tide Marketplace",
    description: "Browse Serrian Tide products, adventures and additional content.",
    help: "Explore the Serrian Tide marketplace and discover available products and additional game content.",
    route: "/shop", scene: "shop", permission: null, status: "coming-soon",
  },
];

export const labels = { "coming-soon": "COMING SOON", "in-development": "IN DEVELOPMENT", available: "" };
export type Card = Omit<Destination, "route" | "permission"> & { href?: string };
export const badgeFor = (card:Card) => labels[card.status] || (card.href ? "" : "STAFF ONLY");
type Decision = { visible: boolean; enter: boolean; preview: boolean };

// Presentation only. Future destinations must also enforce access at their own server boundaries.
export function cardsFor(items: readonly Destination[], review: boolean, decide: (item: Destination) => Decision): Card[] {
  return items.flatMap(item => {
    const rights = decide(item);
    if (!review && !rights.visible) return [];
    const permitted = rights.visible && ((item.status === "available" && rights.enter) ||
      (item.status === "in-development" && rights.preview));
    const { id, order, title, subtitle, description, help, scene, status } = item;
    return [{ id, order, title, subtitle, description, help, scene, status, href: permitted ? item.route : undefined }];
  }).sort((a,b) => a.order - b.order);
}
