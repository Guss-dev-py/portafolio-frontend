import { useMessagesPage } from './messagesContext';
import { formatDate } from '../../../utils/date';
import { asciiBox } from '../../../utils/asciiBox';
import { DETAIL_ID } from './useMessageSelection';
import { ActiveMessageActions, TrashedMessageActions } from './MessageDetailActions';
import styles from './messages.module.css';

const BOX_EMPTY = asciiBox('@ bandeja vacía');
const BOX_NONE_OPEN = asciiBox('@ ninguno abierto');

export function MessageDetail() {
  const { messages, selection } = useMessagesPage();
  const selected = selection.selected;

  if (!selected) {
    return (
      <div className={styles.detailPane}>
        <div className={styles.emptyDetail}>
          {/* Decoración: el párrafo de abajo dice lo mismo en palabras. */}
          <pre className={styles.asciiEnv} aria-hidden="true">
            {messages.length === 0 ? BOX_EMPTY : BOX_NONE_OPEN}
          </pre>
          <p>
            {messages.length === 0
              ? 'Cuando alguien escriba desde el portfolio, el mensaje aparece acá.'
              : 'Elegí un mensaje de la lista para leerlo.'}
          </p>
        </div>
      </div>
    );
  }

  const isUnread = selected.status === 'unread';

  return (
    <section
      id={DETAIL_ID}
      className={styles.detailPane}
      aria-label={`Mensaje de ${selected.name}`}
      tabIndex={-1}
    >
      <button type="button" className={styles.backToList} onClick={selection.backToList}>
        ↑ Volver a la lista
      </button>
      <div className={styles.detailHead}>
        <span>MSG · {selected.id.slice(0, 8)}</span>
        <span className={`${styles.statusPill} ${isUnread ? styles.pillUnread : styles.pillRead}`}>
          {isUnread ? 'No leído' : 'Leído'}
        </span>
      </div>
      <div className={styles.detailMeta}>
        <div className={styles.metaRow}>
          <span className={styles.metaKey}>De</span>
          <span className={styles.metaVal}>{selected.name}</span>
        </div>
        <div className={styles.metaRow}>
          <span className={styles.metaKey}>Email</span>
          <a href={`mailto:${selected.email}`} className={styles.metaLink}>{selected.email}</a>
        </div>
        <div className={styles.metaRow}>
          <span className={styles.metaKey}>Fecha</span>
          <span className={styles.metaVal}>{formatDate(selected.createdAt)}</span>
        </div>
      </div>
      <div className={styles.detailDivider}>──── MENSAJE ────</div>
      <div className={styles.detailBody}>{selected.message}</div>
      <div className={styles.detailActions}>
        {selected.deletedAt
          ? <TrashedMessageActions msg={selected} />
          : <ActiveMessageActions msg={selected} />}
      </div>
    </section>
  );
}
