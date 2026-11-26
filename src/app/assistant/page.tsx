import type { Metadata } from "next";
import { AgentSetup } from "@/components/AgentSetup";
import { Chat } from "@/components/Chat";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Ассистент" };

export default function AssistantPage() {
  return (
    <div className={`container page ${styles.layout}`}>
      <header className="page-head">
        <h1>Ассистент</h1>
        <p className="lede">
          Спросите про мероприятия, свободные места, свои билеты или программу. Записывает только после вашего подтверждения кнопкой.
        </p>
      </header>
      <section aria-label="Чат с ассистентом" className={styles.chat}>
        <Chat />
      </section>
      <section aria-labelledby="agent-title" className={styles.agent}>
        <AgentSetup />
      </section>
    </div>
  );
}
