import { useCallback, useState } from 'react';
import type { ReactNode } from 'react';
import type { Message } from '../../../types';
import { useAdminContext } from '../adminContext';
import { useToast } from '../../../components/Toast/toastContext';
import { useFocusRequest } from '../../../hooks/useFocusRequest';
import { MessagesPageContext, type MessagesPageValue } from './messagesContext';
import { useMessageChecks } from './useMessageChecks';
import { useMessageFilters } from './useMessageFilters';
import { LIST_ID, useMessageSelection } from './useMessageSelection';
import { usePartitionedMessages, useMessageStats } from './useMessageStats';
import { countMessages } from './countMessages';

/**
 * Único dueño del estado de la página de mensajes. Compone los hooks y lo
 * publica por contexto; los componentes de abajo no reciben props de estado.
 *
 * El orden importa: los checks necesitan la lista ya filtrada para saber si
 * "seleccionar todos" está completo.
 */
export function MessagesProvider({ children }: { children: ReactNode }) {
  const { messagesApi } = useAdminContext();
  const { messages, loading, error, readMessage, removeMessage, purgeMessage, restore, unreadCount } = messagesApi;
  const { toast } = useToast();
  const focusOn = useFocusRequest();

  const { active, trashed } = usePartitionedMessages(messages);
  const stats = useMessageStats(active, unreadCount);
  const filters = useMessageFilters(active, trashed);
  const selection = useMessageSelection({ readMessage, restore });
  const checks = useMessageChecks(filters.filtered, filters.filter);
  const inTrash = filters.filter === 'trash';
  // Se desestructuran las piezas estables para que los handlers de abajo no
  // dependan de los objetos completos, que se recrean en cada render.
  const { clearIfSelected } = selection;
  const { checked, replace: replaceChecks } = checks;

  const [pending, setPending] = useState<Message | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const request = useCallback((msg: Message) => setPending(msg), []);
  const cancel = useCallback(() => setPending(null), []);
  const requestBulk = useCallback(() => setBulkOpen(true), []);
  const cancelBulk = useCallback(() => setBulkOpen(false), []);

  const run = useCallback(async () => {
    if (!pending) return;
    try {
      await (pending.deletedAt ? purgeMessage : removeMessage)(pending.id);
      clearIfSelected(pending.id);
      toast({
        title: pending.deletedAt ? 'Mensaje eliminado' : 'Mensaje en la papelera',
        msg: `De: ${pending.name}`,
        variant: 'ok',
      });
      // El botón que abrió el diálogo se fue con el mensaje.
      focusOn([LIST_ID, 'page-title']);
    } catch {
      toast({ title: 'Error', msg: 'No se pudo eliminar el mensaje', variant: 'danger' });
    } finally {
      setPending(null);
    }
  }, [pending, removeMessage, purgeMessage, clearIfSelected, focusOn, toast]);

  // `allSettled` y no `all`: si uno falla queremos que los demás igual se
  // borren, y poder decir cuántos quedaron afuera.
  const runBulk = useCallback(async () => {
    const ids = [...checked];
    const results = await Promise.allSettled(ids.map(id => (inTrash ? purgeMessage(id) : removeMessage(id))));
    const failed = ids.filter((_, i) => results[i].status === 'rejected');
    clearIfSelected(new Set(ids.filter(id => !failed.includes(id))));
    if (failed.length === 0) {
      toast({
        title: inTrash ? 'Mensajes eliminados' : 'Mensajes en la papelera',
        msg: countMessages(ids.length),
        variant: 'ok',
      });
    } else {
      toast({ title: 'Error', msg: `No se pudo con ${countMessages(failed.length)}: ${failed.length === 1 ? 'queda marcado' : 'quedan marcados'}`, variant: 'danger' });
    }
    replaceChecks(failed);
    setBulkOpen(false);
    if (failed.length < ids.length) focusOn([LIST_ID, 'page-title']);
  }, [checked, inTrash, replaceChecks, removeMessage, purgeMessage, clearIfSelected, focusOn, toast]);

  const value: MessagesPageValue = {
    messages, loading, error, unreadCount,
    stats, filters, selection, checks,
    deletion: { pending, request, cancel, run, bulkOpen, requestBulk, cancelBulk, runBulk },
  };

  return <MessagesPageContext value={value}>{children}</MessagesPageContext>;
}
