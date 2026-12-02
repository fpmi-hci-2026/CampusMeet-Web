"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import styles from "./AgentSetup.module.css";

const SERVER_DIR = "/путь/к/CampusMeet-Server";

const CONFIGS = {
  claude: {
    label: "Claude Desktop",
    file: "claude_desktop_config.json",
    code: JSON.stringify(
      {
        mcpServers: {
          campusmeet: {
            command: "python3",
            args: ["-m", "campusmeet.mcp_server", "--token", "demo-artem"],
            cwd: SERVER_DIR,
            env: { CAMPUSMEET_DB: `${SERVER_DIR}/database/campusmeet.db` },
          },
        },
      },
      null,
      2,
    ),
  },
  cursor: {
    label: "Cursor",
    file: ".cursor/mcp.json",
    code: JSON.stringify(
      {
        mcpServers: {
          campusmeet: {
            command: "python3",
            args: ["-m", "campusmeet.mcp_server", "--db", `${SERVER_DIR}/database/campusmeet.db`, "--token", "demo-artem"],
            cwd: SERVER_DIR,
          },
        },
      },
      null,
      2,
    ),
  },
  inspector: {
    label: "MCP Inspector",
    file: "терминал",
    code: `cd ${SERVER_DIR}\nnpx @modelcontextprotocol/inspector python3 -m campusmeet.mcp_server --token demo-artem`,
  },
} as const;

type Key = keyof typeof CONFIGS;

export function AgentSetup() {
  const [tab, setTab] = useState<Key>("claude");
  const [copied, setCopied] = useState(false);
  const config = CONFIGS[tab];

  async function copy() {
    await navigator.clipboard.writeText(config.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className={styles.setup}>
      <h2 id="agent-title">Подключить своего ИИ-агента</h2>
      <p className={styles.text}>
        CampusMeet поставляет MCP-сервер с 11 инструментами: поиск и карточки мероприятий, свободные места, программа, ваши билеты, регистрация, отмена и
        личная программа. Агент работает с той же базой, что и сайт, и действует от имени одного пользователя.
      </p>
      <ol className={styles.steps}>
        <li>Склонируйте CampusMeet-Server и установите зависимости: <code>pip install -r requirements.txt</code>.</li>
        <li>Добавьте конфигурацию в клиент и перезапустите его.</li>
        <li>Спросите: «Найди митап про ИИ и проверь свободные места».</li>
      </ol>
      <div className={styles.tabs} role="tablist" aria-label="Клиент">
        {(Object.keys(CONFIGS) as Key[]).map((key) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} aria-controls="agent-config" className={styles.tab} onClick={() => setTab(key)}>
            {CONFIGS[key].label}
          </button>
        ))}
      </div>
      <div id="agent-config" role="tabpanel" aria-label={config.label}>
      <figure className={styles.code}>
        <figcaption>
          <span>{config.file}</span>
          <button type="button" className="btn btn--ghost" onClick={copy}>
            {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
            <span aria-live="polite">{copied ? "Скопировано" : "Копировать"}</span>
            <span className="visually-hidden"> конфигурацию</span>
          </button>
        </figcaption>
        <pre tabIndex={0}>
          <code>{config.code}</code>
        </pre>
      </figure>
      </div>
      <p className={styles.note}>
        Токен <code>demo-artem</code> работает только в локальной учебной сборке. Чтобы агент действовал от вашего аккаунта, передайте в{" "}
        <code>--token</code> свой access-токен. Сервер не принимает от агента user_id, SQL или пути к файлам, а каждый вызов записывается в журнал аудита.
      </p>
    </div>
  );
}
