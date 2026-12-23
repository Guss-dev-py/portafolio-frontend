import { ConfirmDialog } from '../../../components/ConfirmDialog/ConfirmDialog';
import { countMessages } from './countMessages';
import { useMessagesPage } from './messagesContext';
import styles from './messages.module.css';

const consequence = (purging: boolean) => (purging
  ? 'Se borra para siempre: no se puede deshacer.'
  : 'Va a la papelera y lo podés restaurar desde ahí.');

export function MessagesDialogs() {
  const { checks, deletion, filters } = useMessagesPage();
  const inTrash = filters.filter === 'trash';
  const { pending } = deletion;
  const purging = !!pending?.deletedAt;

  return (
    <>
      <ConfirmDialog
        open={deletion.bulkOpen}
        title={inTrash ? 'Eliminar para siempre' : 'Eliminar mensajes'}
        body={
          <>
            ¿Eliminar <strong>{countMessages(checks.checked.size)}</strong>?{' '}
            {inTrash
              ? 'No se puede deshacer.'
              : 'Van a la papelera y los podés restaurar desde ahí.'}
          </>
        }
        confirmLabel={inTrash ? 'Eliminar para siempre' : 'Eliminar'}
        onConfirm={deletion.runBulk}
        onCancel={deletion.cancelBulk}
      />

      <ConfirmDialog
        open={!!pending}
        title={purging ? 'Eliminar para siempre' : 'Eliminar mensaje'}
        body={
          <>
            ¿Eliminar el mensaje de <strong>{pending?.name}</strong>? {consequence(purging)}
            {pending && (
              <p className={styles.confirmSnippet}>
                {pending.message.length > 80 ? `${pending.message.slice(0, 80)}…` : pending.message}
              </p>
            )}
          </>
        }
        confirmLabel={purging ? 'Eliminar para siempre' : 'Eliminar'}
        onConfirm={deletion.run}
        onCancel={deletion.cancel}
      />
    </>
  );
}
