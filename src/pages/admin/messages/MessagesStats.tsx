import { useMessagesPage } from './messagesContext';
import { SPARK_DAYS } from './useMessageStats';
import shared from '../admin.module.css';
import styles from './messages.module.css';

export function MessagesStats() {
  const { stats, unreadCount } = useMessagesPage();
  const { activeCount, readCount, lastActivity, sparkBuckets, sparkMax } = stats;

  return (
    <div className={`${shared.statsStrip} ${styles.statsStripWide}`}>
      <div className={shared.statCell}>
        <span className={shared.statLabel}>Total</span>
        <span className={shared.statValue}>{activeCount}</span>
      </div>
      <div className={shared.statCell}>
        <span className={shared.statLabel}>No leídos</span>
        <span className={`${shared.statValue} ${unreadCount > 0 ? styles.statAccent : ''}`}>
          {unreadCount}
        </span>
      </div>
      <div className={shared.statCell}>
        <span className={shared.statLabel}>Leídos</span>
        <span className={shared.statValue}>{readCount}</span>
      </div>
      <div className={shared.statCell}>
        <span className={shared.statLabel}>Última actividad</span>
        <span className={shared.statValue}>{lastActivity}</span>
      </div>
      <div className={shared.statCell}>
        <span className={shared.statLabel}>Últimos 14 días</span>
        <div
          className={styles.sparkRow}
          role="img"
          aria-label={`Mensajes por día en los últimos ${SPARK_DAYS} días`}
        >
          {sparkBuckets.map((count, i) => (
            <span
              key={i}
              className={`${styles.sparkBar} ${count > 0 ? styles.sparkBarFilled : ''}`}
              style={{ height: `${Math.max((count / sparkMax) * 100, 8)}%` }}
              title={`${count} mensaje(s)`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
