'use client';

import { useEffect, useState } from 'react';
import styles from './Timer.module.css';

interface TimerProps {
  endTime: number; // epoch ms
  totalMs: number;
  onExpire: () => void;
}

export default function Timer({ endTime, totalMs, onExpire }: TimerProps) {
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, endTime - Date.now())
  );

  useEffect(() => {
    const tick = () => {
      const rem = Math.max(0, endTime - Date.now());
      setRemainingMs(rem);
      if (rem === 0) {
        onExpire();
      }
    };

    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [endTime, onExpire]);

  const totalSecs = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  const label = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const pct = remainingMs / totalMs;
  const urgency =
    pct <= 0.05 ? 'danger' : pct <= 0.2 ? 'warning' : 'ok';

  return (
    <div className={`${styles.timer} ${styles[urgency]}`}>
      <span className={styles.icon}>⏱</span>
      <span className={styles.label}>{label}</span>
    </div>
  );
}
