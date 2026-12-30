import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { currentAccount } from "@/server/auth";
import { cardsFor, directory } from "@/features/directory/destinations";
import { can } from "@/features/members/model";
import { Dashboard } from "./dashboard";

export const metadata = { title: "Choose Your Path", robots: { index: false } };

export default async function DashboardPage() {
  const { user, actor, expired } = await currentAccount();
  if (!user || !actor) redirect(expired ? "/login?expired=1" : "/login");
  const cards = cardsFor(directory, process.env.NODE_ENV === "development", item => {
    const admin = item.id === "admin" && item.permission === "admin.enter" && can(actor,"admin.enter");
    return { visible:item.id!=="admin" || admin, enter:admin, preview:["commons","heavens"].includes(item.id) && process.env.SERRIAN_ENV==="local-development" };
  });
  const scope = createHash("sha256").update("tour:" + user.id).digest("hex").slice(0, 24);
  return <Dashboard username={user.displayUsername ?? user.username ?? user.name}
    cards={cards} settings={actor.settings} tourKey={"serrian.dashboard.tour.v1." + scope} />;
}
