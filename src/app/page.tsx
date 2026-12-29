import { Wordmark } from "@/components/wordmark";
import { HelpLink } from "@/help/help-link";
import { entranceHint } from "@/help/guides";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.landing}>
      <h1><Wordmark /></h1>
      <HelpLink href="/login" hint={entranceHint} className={styles.enter}>
        Enter Your Imagination
      </HelpLink>
    </main>
  );
}
