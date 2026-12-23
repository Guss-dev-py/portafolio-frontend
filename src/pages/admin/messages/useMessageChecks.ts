import { useCallback, useMemo, useState } from 'react';
import type { Message } from '../../../types';

/**
 * Selección múltiple para el borrado en lote. Solo cuenta lo que está a la
 * vista: un mensaje que salió de la lista (borrado, filtrado o fuera de la
 * búsqueda) no puede quedar marcado sin que se vea.
 *
 * `scope` es la vista activa. Al cambiarla se empieza de cero: la papelera
 * borra para siempre y no puede heredar marcas de la bandeja.
 */
export function useMessageChecks(visible: Message[], scope: string) {
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  const [lastScope, setLastScope] = useState(scope);
  if (scope !== lastScope) {
    setLastScope(scope);
    setMarked(new Set());
  }

  const checked = useMemo(
    () => new Set(visible.filter(m => marked.has(m.id)).map(m => m.id)),
    [visible, marked],
  );

  const toggle = useCallback((id: string) => {
    setMarked(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const replace = useCallback((ids: Iterable<string>) => setMarked(new Set(ids)), []);

  const allVisibleChecked = visible.length > 0 && checked.size === visible.length;

  const toggleAll = useCallback(() => {
    replace(allVisibleChecked ? [] : visible.map(m => m.id));
  }, [allVisibleChecked, visible, replace]);

  return { checked, toggle, toggleAll, replace, allVisibleChecked };
}
