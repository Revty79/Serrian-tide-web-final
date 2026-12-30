import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { currentAccount } from "@/server/auth";
import { cardsFor, directory } from "@/features/directory/destinations";
import { Dashboard } from "./dashboard";

export const metadata = { title: "Choose Your Path", robots: { index: false } };

export default async function DashboardPage() {
  const { user, expired } = await currentAccount();
  if (!user) redirect(expired ? "/login?expired=1" : "/login");
  const review = process.env.NODE_ENV === "development";
  // No destination grants exist yet. Development exposes the illustrations only.
  const cards = cardsFor(directory, review, () => ({ visible: false, enter: false, preview: false }));
  const scope = createHash("sha256").update("tour:" + user.id).digest("hex").slice(0, 24);
  return <Dashboard username={user.displayUsername ?? user.username ?? user.name}
    cards={cards} tourKey={"serrian.dashboard.tour.v1." + scope} />;
}
