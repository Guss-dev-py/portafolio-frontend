import { useCallback, useEffect, useState } from 'react';

interface FocusRequest {
  ids: string[];
  block: ScrollLogicalPosition;
}

/**
 * Lleva el foco a un elemento que recién existe después de dibujar: el
 * formulario que se acaba de abrir, el campo con error. Va al primero de los
 * ids que esté en la página.
 */
export function useFocusRequest() {
  const [request, setRequest] = useState<FocusRequest | null>(null);

  useEffect(() => {
    if (!request) return;
    const target = request.ids.map(id => document.getElementById(id)).find(el => el !== null);
    target?.scrollIntoView?.({ block: request.block });
    target?.focus({ preventScroll: true });
  }, [request]);

  return useCallback((ids: string[], block: ScrollLogicalPosition = 'nearest') => {
    setRequest({ ids, block });
  }, []);
}
