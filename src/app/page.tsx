"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import styles from "./page.module.css";

export default function Home() {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const createRoom = () => {
    setIsGenerating(true);
    const newRoomId = uuidv4();
    sessionStorage.setItem("zk_host_id", newRoomId);
    
    // give a small intentional delay to simulate highly secure keygen (adds to the vanity feel)
    setTimeout(() => {
      router.push(`/chat/${newRoomId}`);
    }, 800);
  };

  if (!mounted) return null; // Avoid hydration mismatch

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <h1 className={styles.title}>
          KOPPEL<span className={styles.titleHighlight}>.</span>
        </h1>
        <p className={styles.description}>
          End-to-End Encrypted Peer-to-Peer Relay.
          <br /> Zero-Knowledge. Zero Database.
        </p>

        <button
          onClick={createRoom}
          disabled={isGenerating}
          className={styles.actionButton}
        >
          {isGenerating ? "INITIALIZING SECURE SESSION..." : "CREATE SECURE ROOM"}
        </button>

        <footer className={styles.footer}>
          [ SYSTEM: NO LOGS PRESERVED ]
        </footer>
      </div>
    </main>
  );
}
