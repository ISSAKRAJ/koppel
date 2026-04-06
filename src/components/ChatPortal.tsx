"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import styles from "./ChatPortal.module.css";
import ProFeatureModal from "./ProFeatureModal";
import {
  generateECDHKeyPair,
  exportPublicKey,
  importPublicKey,
  deriveSharedKey,
  encryptMessage,
  decryptMessage,
} from "@/lib/crypto";
import type Peer from "peerjs";
import type { DataConnection } from "peerjs";

interface ChatMenuProps {
  roomId: string;
}

interface ChatMessage {
  id: string;
  sender: "you" | "peer" | "system";
  text: string;
  timestamp: number;
}

export default function ChatPortal({ roomId }: ChatMenuProps) {
  const router = useRouter();
  
  const [status, setStatus] = useState<"connecting" | "handshaking" | "connected" | "disconnected">("connecting");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [showProModal, setShowProModal] = useState(false);
  
  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);
  
  // Crypto state
  const myPrivateKeyRef = useRef<CryptoKey | null>(null);
  const sharedKeyRef = useRef<CryptoKey | null>(null);

  const addSystemMessage = useCallback((text: string) => {
    setMessages((prev) => [...prev, { id: uuidv4(), sender: "system", text, timestamp: Date.now() }]);
  }, []);

  const handleBurn = useCallback(() => {
    if (connRef.current && status === "connected") {
      connRef.current.send({ type: "BURN" });
    }
    peerRef.current?.destroy();
    sessionStorage.removeItem("zk_host_id");
    router.push("/");
  }, [router, status]);

  // Network and Crypto Setup
  useEffect(() => {
    let peerInstance: Peer | null = null;
    let isCleanupCalled = false;
    
    // Use a short timeout to bypass React Strict Mode's immediate mount-unmount-mount cycle
    // which causes the PeerJS server to throw 'unavailable-id' since the first ID hasn't been fully released.
    const initTimer = setTimeout(() => {
      import("peerjs").then(({ default: PeerCtor }) => {
        if (isCleanupCalled) return;

        const hostId = sessionStorage.getItem("zk_host_id");
        const isHost = hostId === roomId;

        const peerOptions = isHost ? roomId : undefined;
        const peer = new PeerCtor(peerOptions as string, {
          debug: 0,
        });

        peerRef.current = peer;
        peerInstance = peer;

        // STEP 1: Peer created
        peer.on("open", async (id) => {
          addSystemMessage(`Node initialized. ID: ${id.split("-")[0]}...`);

          const keyPair = await generateECDHKeyPair();
          myPrivateKeyRef.current = keyPair.privateKey;
          const exportedPubKey = await exportPublicKey(keyPair.publicKey);

          const setupConnection = (conn: DataConnection) => {
            connRef.current = conn;

            conn.on("open", () => {
               setStatus("handshaking");
               addSystemMessage("DataChannel open. Initiating E2EE handshake...");
               conn.send({ type: "HANDSHAKE", payload: exportedPubKey });
            });

            conn.on("data", async (data: any) => {
              if (data.type === "HANDSHAKE" && data.payload) {
                try {
                  const theirKey = await importPublicKey(data.payload);
                  if (myPrivateKeyRef.current) {
                     const sharedAes = await deriveSharedKey(myPrivateKeyRef.current, theirKey);
                     sharedKeyRef.current = sharedAes;
                     setStatus("connected");
                     addSystemMessage("*** ECDH Key Exchanged. AES-GCM 256-bit Tunnel Secured ***");
                  }
                } catch (e) {
                  console.error(e);
                  addSystemMessage("[ERROR] Handshake failed.");
                  setStatus("disconnected");
                }
              }
              else if (data.type === "MSG" && sharedKeyRef.current) {
                try {
                  const decryptedText = await decryptMessage(
                    sharedKeyRef.current,
                    data.iv,
                    data.ciphertext
                  );
                  setMessages((prev) => [...prev, {
                    id: data.id,
                    sender: "peer",
                    text: decryptedText,
                    timestamp: Date.now()
                  }]);
                } catch (err) {
                   console.error("Decryption error", err);
                }
              }
              else if (data.type === "BURN") {
                addSystemMessage("Peer initiated PROTOCOL OVERRIDE: ROOM BURNED.");
                setStatus("disconnected");
                setTimeout(() => {
                   peerRef.current?.destroy();
                   sessionStorage.removeItem("zk_host_id");
                   router.push("/");
                }, 2000);
              }
            });

            conn.on("close", () => {
              setStatus("disconnected");
              addSystemMessage("Peer disconnected. Tunnel collapsed.");
            });

            conn.on("error", () => {
              setStatus("disconnected");
            });
          };

          if (isHost) {
            addSystemMessage("Waiting for peer to connect...");
            peer.on("connection", (conn) => {
               setupConnection(conn);
            });
          } else {
            addSystemMessage(`Attempting to dial Host ID: ${roomId.split("-")[0]}...`);
            const conn = peer.connect(roomId, { reliable: true });
            setupConnection(conn);
          }
        });

        peer.on("error", (err) => {
          addSystemMessage(`[FATAL] Peer error: ${err.type}`);
          setStatus("disconnected");
        });
      });
    }, 400);

    return () => {
       isCleanupCalled = true;
       clearTimeout(initTimer);
       peerInstance?.destroy();
       peerRef.current?.destroy();
       setStatus("disconnected");
    };
  }, [roomId, addSystemMessage, router]);

  // Message Sending
  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !sharedKeyRef.current || !connRef.current) return;
    
    const textToSend = inputValue;
    setInputValue("");
    
    // Optimistic UI insert
    const msgId = uuidv4();
    setMessages((prev) => [...prev, { id: msgId, sender: "you", text: textToSend, timestamp: Date.now() }]);

    try {
      const { iv, ciphertext } = await encryptMessage(sharedKeyRef.current, textToSend);
      connRef.current.send({
        type: "MSG",
        id: msgId,
        iv,
        ciphertext
      });
    } catch (e) {
      console.error("Failed to encrypt/send", e);
      addSystemMessage("Failed to send message: Encryption error");
    }
  };

  const onFileUploadAttempt = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.size > 10 * 1024 * 1024) {
      // > 10MB
      setShowProModal(true);
    } else if (file) {
      // Normally we'd handle file sending here, but for this exercise we pop the modal for large ones
      // and block others optionally, or implement binary chunking. Since req only focuses on the >10MB hook,
      // we alert for small files as not fully implemented yet for brevity.
      alert("Small file support is not fully implemented in this demo.");
    }
    // reset input
    e.target.value = "";
  };

  // UI Helpers
  const copyRoomLink = () => {
    navigator.clipboard.writeText(window.location.href);
    alert("Room URL copied to clipboard.");
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.statusArea}>
          <div className={styles.roomIdDisplay}>
            PORTAL ID: <span>{"..." + roomId.slice(-12)}</span>
            <button className={styles.copyButton} onClick={copyRoomLink}>Copy Link</button>
          </div>
          <div className={`${styles.statusIndicator} ${styles[status]}`}>
            <div className={styles.statusDot} />
            {status.toUpperCase()}
          </div>
        </div>
        <button className={styles.burnButton} onClick={handleBurn}>
          [ BURN ROOM ]
        </button>
      </header>

      <main className={styles.chatArea}>
        <div className={styles.messages}>
          {messages.map((m) => (
            <div key={m.id} className={`${styles.messageRow} ${styles[m.sender]}`}>
              <div className={styles.messageBubble}>
                {m.text}
                {m.sender !== "system" && (
                  <span className={styles.timestamp}>
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className={styles.inputArea}>
          <form className={styles.inputForm} onSubmit={sendMessage}>
            <label className={styles.fileButton} title="Attach File">
              <input 
                type="file" 
                style={{ display: "none" }} 
                onChange={onFileUploadAttempt}
                disabled={status !== "connected"}
              />
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
              </svg>
            </label>
            <input
              type="text"
              className={styles.messageInput}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={status === "connected" ? "Type an encrypted message..." : "Waiting for secure connection..."}
              disabled={status !== "connected"}
            />
            <button 
              type="submit" 
              className={styles.sendButton}
              disabled={status !== "connected" || !inputValue.trim()}
            >
              SEND
            </button>
          </form>
        </div>
      </main>

      {showProModal && <ProFeatureModal onClose={() => setShowProModal(false)} />}
    </div>
  );
}
