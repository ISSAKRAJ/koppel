"use client";

import { useState } from "react";
import styles from "./page.module.css";

export default function UpgradePage() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    // Mock payment delay
    setTimeout(() => {
      setIsProcessing(false);
      setIsSuccess(true);
    }, 2000);
  };

  if (isSuccess) {
    return (
      <div className={styles.container}>
        <div className={styles.card} style={{ textAlign: "center" }}>
          <div style={{ color: "var(--accent)", marginBottom: "1rem" }}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <h2 className={styles.title}>Payment Successful</h2>
          <p style={{ color: "#a1a1aa", marginBottom: "2rem" }}>
            High-Speed P2P Relay access has been granted to your current session.
          </p>
          <button 
            className={styles.payButton} 
            onClick={() => window.close()}
            style={{ width: 'auto', display: 'inline-flex' }}
          >
            Return to KOPPEL
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h1 className={styles.title}>High-Speed Relay Access</h1>
          <div className={styles.price}>
            $4.99 <span className={styles.period}>/ session</span>
          </div>
        </div>

        <ul className={styles.features}>
          <li>Remove 10MB transfer limit</li>
          <li>Dedicated stun/turn relay instances</li>
          <li>Priority bandwidth allocation</li>
          <li>Zero-logs guarantee</li>
        </ul>

        <form onSubmit={handlePayment}>
          <div className={styles.formGroup}>
            <label className={styles.label}>Cardholder Name</label>
            <input 
              required 
              type="text" 
              className={styles.input} 
              placeholder="e.g. S. Nakamoto" 
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.label}>Card Number</label>
            <input 
              required 
              type="text" 
              className={styles.input} 
              placeholder="0000 0000 0000 0000" 
              maxLength={19}
            />
          </div>

          <div className={styles.row}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Expiry</label>
              <input 
                required 
                type="text" 
                className={styles.input} 
                placeholder="MM/YY" 
                maxLength={5}
              />
            </div>
            <div className={styles.formGroup}>
              <label className={styles.label}>CVC</label>
              <input 
                required 
                type="password" 
                className={styles.input} 
                placeholder="***" 
                maxLength={4}
              />
            </div>
          </div>

          <button type="submit" disabled={isProcessing} className={styles.payButton}>
            {isProcessing ? "PROCESSING..." : (
              <>
                <svg className={styles.lockIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                SECURE CHECKOUT
              </>
            )}
          </button>
        </form>

        <div className={styles.footer}>
          Payments are securely processed directly on client. 
          No identifying data is stored in our database.
        </div>
      </div>
    </div>
  );
}
