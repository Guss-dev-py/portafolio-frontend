import { useState, useEffect } from 'react';
import type { Message } from '../types';
import { getMessages, markAsRead, deleteMessage, purgeMessage as purge, restoreMessage } from '../api/messages';

export function useMessages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getMessages(controller.signal)
      .then(setMessages)
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const readMessage = async (id: string) => {
    const updated = await markAsRead(id);
    // Solo el estado: la respuesta puede llegar con el mensaje ya en la papelera.
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: updated.status } : m)));
    return updated;
  };

  const removeMessage = async (id: string) => {
    await deleteMessage(id);
    setMessages((prev) =>
      prev.map((m) => (m.id === id && !m.deletedAt ? { ...m, deletedAt: new Date().toISOString() } : m))
    );
  };

  const purgeMessage = async (id: string) => {
    await purge(id);
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const restore = async (id: string) => {
    const restored = await restoreMessage(id);
    setMessages((prev) => prev.map((m) => (m.id === id ? restored : m)));
    return restored;
  };

  const unreadCount = messages.filter((m) => m.status === 'unread' && !m.deletedAt).length;

  return { messages, loading, error, readMessage, removeMessage, purgeMessage, restore, unreadCount };
}
