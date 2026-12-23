import type { Message } from '../../../types';
import { relDateHours } from '../../../utils/date';
import { useMessagesPage } from './messagesContext';
import { messageButtonId } from './useMessageSelection';
import shared from '../admin.module.css';
import styles from './messages.module.css';

export function MessageRow({ msg, index }: { msg: Message; index: number }) {
  const { selection, checks, deletion } = useMessagesPage();
  const isUnread = msg.status === 'unread';
  const isSelected = selection.selected?.id === msg.id;

  return (
    <div className={`${styles.msgRow} ${isSelected ? styles.selectedRow : ''} ${isUnread ? styles.unreadRow : ''}`}>
      {/* La casilla y la ✕ van por encima del área del botón: marcar para el
          borrado en lote no abre el mensaje ni lo da por leído. */}
      <input
        type="checkbox"
        className={styles.rowCheck}
        aria-label={`Seleccionar mensaje de ${msg.name}`}
        checked={checks.checked.has(msg.id)}
        onChange={() => checks.toggle(msg.id)}
      />
      <span className={shared.rowIndex}>{String(index + 1).padStart(2, '0')}</span>
      <span
        className={`${styles.statusDot} ${isUnread ? styles.statusDotUnread : styles.statusDotRead}`}
        aria-hidden="true"
      >
        {isUnread ? '●' : '○'}
      </span>
      {/* Su área cubre toda la fila (`::after`). */}
      <button
        id={messageButtonId(msg.id)}
        type="button"
        className={styles.msgOpen}
        aria-pressed={isSelected}
        onClick={() => selection.select(msg)}
      >
        {msg.name}
        {isUnread && <span className={styles.srOnly}>, no leído</span>}
      </button>
      <span className={styles.msgEmail}>{msg.email}</span>
      <span className={styles.msgDate}>{relDateHours(msg.createdAt)}</span>
      <span className={`${styles.statusPill} ${isUnread ? styles.pillUnread : styles.pillRead}`}>
        {isUnread ? 'No leído' : 'Leído'}
      </span>
      <button
        type="button"
        className={styles.btnDangerSm}
        aria-label={`Eliminar mensaje de ${msg.name}`}
        onClick={() => deletion.request(msg)}
      >✕</button>
    </div>
  );
}
