"use client";

import { useRouter } from "next/navigation";
import styles from "./ProFeatureModal.module.css";

interface ProFeatureModalProps {
  onClose: () => void;
}

export default function ProFeatureModal({ onClose }: ProFeatureModalProps) {

  const handleUpgrade = () => {
    window.open("/upgrade", "_blank");
    onClose();
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <span className={styles.badge}>PRO FEATURE</span>
        <h2 className={styles.title}>High-Speed P2P Relay Required</h2>
        <p className={styles.description}>
          You are attempting to transfer a file larger than 10MB. 
          To ensure strict zero-knowledge performance without degrading latency, 
          large file transfers require a dedicated high-speed relay connection.
        </p>
        <div className={styles.buttonGroup}>
          <button className={styles.upgradeBtn} onClick={handleUpgrade}>
            Upgrade Access
          </button>
          <button className={styles.closeBtn} onClick={onClose}>
            Cancel Transfer
          </button>
        </div>
      </div>
    </div>
  );
}
