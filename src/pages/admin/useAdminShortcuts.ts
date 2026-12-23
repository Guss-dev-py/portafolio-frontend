import { useEffect, useRef } from 'react';
import type { ADMIN_SEGMENTS } from '../../config/adminRoutes';

export type AdminPage = Exclude<keyof typeof ADMIN_SEGMENTS, 'login'>;

interface Actions {
  goTo: (page: AdminPage) => void;
  focusSearch: () => void;
  createProject: () => void;
  openPalette: () => void;
}

const LEADER_MS = 1200;

const PAGE_BY_KEY: Record<string, AdminPage> = {
  p: 'projects', m: 'messages', l: 'logs', s: 'settings',
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') !== null;

const isModalOpen = () => document.querySelector('[aria-modal="true"]') !== null;

/** `/`, `n`, `Ctrl+K` y `g` seguida de la inicial de la página. */
export function useAdminShortcuts(actions: Actions) {
  const latest = useRef(actions);
  useEffect(() => { latest.current = actions; });

  useEffect(() => {
    let leader: ReturnType<typeof setTimeout> | null = null;
    /** Desarma la `g` y dice si estaba armada: vale para una sola tecla. */
    const takeLeader = () => {
      if (leader === null) return false;
      clearTimeout(leader);
      leader = null;
      return true;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const afterLeader = takeLeader();

      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === 'k') {
          e.preventDefault();
          if (!isModalOpen()) latest.current.openPalette();
        }
        return;
      }
      if (e.altKey || isTyping(e.target) || isModalOpen()) return;

      if (afterLeader) {
        const page = PAGE_BY_KEY[e.key];
        if (page) latest.current.goTo(page);
        return;
      }
      if (e.key === 'g') {
        leader = setTimeout(() => { leader = null; }, LEADER_MS);
      } else if (e.key === 'n') {
        // Sin esto, la "n" se escribe en el primer campo del formulario.
        e.preventDefault();
        latest.current.createProject();
      } else if (e.key === '/') {
        e.preventDefault();
        latest.current.focusSearch();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      takeLeader();
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}
