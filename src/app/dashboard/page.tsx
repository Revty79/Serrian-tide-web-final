import { redirect } from "next/navigation";
import { Wordmark } from "@/components/wordmark";
import { currentAccount } from "@/server/auth";
import { Logout } from "./logout";
import styles from "../login/account.module.css";

export const metadata = { title: "Welcome", robots: { index: false } };

export default async function Welcome() {
  const { user, expired } = await currentAccount();
  if (!user) redirect(expired ? "/login?expired=1" : "/login");
  return (
    <main className={styles.main}>
      <section className={styles.card}>
        <header className={styles.heading}>
          <h1><Wordmark /></h1>
          <p>Welcome, {user.displayUsername ?? user.username}</p>
        </header>
        <Logout />
      </section>
    </main>
  );
}
