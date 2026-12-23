import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminContext } from './adminContext';
import { endSession } from './endSession';
import styles from './CommandPalette.module.css';

interface PaletteItem {
  id: string;
  label: string;
  hint: string;
  run: () => void;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Paleta de comandos del panel (Ctrl/Cmd+K): acciones + proyectos. */
export function CommandPalette({ open, onClose }: Props) {
  const navigate = useNavigate();
  const { projectsApi, requestOpenForm } = useAdminContext();
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const optionId = (index: number) => `${listId}-${index}`;

  const items = useMemo<PaletteItem[]>(() => {
    const actions: PaletteItem[] = [
      { id: 'go-projects', label: 'Ir a Proyectos', hint: 'g p', run: () => navigate('/admin/projects') },
      { id: 'go-messages', label: 'Ir a Mensajes', hint: 'g m', run: () => navigate('/admin/messages') },
      { id: 'go-logs', label: 'Ir a Logs', hint: 'g l', run: () => navigate('/admin/logs') },
      { id: 'go-settings', label: 'Ir a Ajustes', hint: 'g s', run: () => navigate('/admin/settings') },
      {
        id: 'new-project',
        label: 'Nuevo proyecto',
        hint: 'n',
        run: () => requestOpenForm(),
      },
      {
        id: 'logout',
        label: 'Cerrar sesión',
        hint: '',
        run: () => {
          endSession();
          navigate('/admin/login');
        },
      },
    ];
    const projectItems: PaletteItem[] = projectsApi.projects.map(p => ({
      id: `proj-${p.id}`,
      label: p.name,
      hint: 'proyecto',
      run: () => requestOpenForm(p),
    }));
    return [...actions, ...projectItems];
  }, [navigate, projectsApi.projects, requestOpenForm]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(it => it.label.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => previouslyFocused?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    listRef.current?.children[cursor]?.scrollIntoView?.({ block: 'nearest' });
  }, [cursor]);

  if (!open) return null;

  // El reset de cursor es event-driven (no en un effect) para evitar renders en cascada
  const onQueryChange = (value: string) => {
    setQuery(value);
    setCursor(0);
  };

  const runItem = (item: PaletteItem | undefined) => {
    if (!item) return;
    item.run();
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onClose();
    } else if (e.key === 'Tab') {
      // El campo es lo único enfocable: Tab saldría a la página de atrás.
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor(c => Math.min(c + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor(c => Math.max(c - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runItem(filtered[cursor]);
    }
  };

  // Sin animación, a propósito: `Ctrl+K` es una acción de 100+ usos por día y a
  // esa frecuencia cualquier transición se convierte en una espera. Aparece y
  // desaparece instantánea. (Estándar de frecuencia de `review-animations`.)
  return (
    <div
      className={styles.backdrop}
      onClick={onClose}
      onKeyDown={onKeyDown}
      role="dialog"
      aria-modal="true"
      aria-label="Paleta de comandos"
    >
      <div className={styles.palette} onClick={e => e.stopPropagation()}>
        <div className={styles.inputRow}>
          <span className={styles.glyph} aria-hidden="true">›</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => onQueryChange(e.target.value)}
            placeholder="comando o proyecto..."
            aria-label="Buscar comando o proyecto"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={filtered.length > 0}
            aria-controls={filtered.length > 0 ? listId : undefined}
            aria-activedescendant={filtered.length > 0 ? optionId(cursor) : undefined}
          />
          <kbd className={styles.kbd}>esc</kbd>
        </div>
        {filtered.length === 0 ? (
          <p className={styles.empty} role="status">Sin resultados</p>
        ) : (
          <ul
            ref={listRef}
            id={listId}
            className={styles.list}
            role="listbox"
            aria-label="Comandos y proyectos"
            // Sin esto un clic le saca el foco al campo y las flechas dejan de andar.
            onMouseDown={e => e.preventDefault()}
          >
            {filtered.map((item, i) => (
              <li
                key={item.id}
                id={optionId(i)}
                role="option"
                aria-selected={i === cursor}
                className={`${styles.item} ${i === cursor ? styles.itemActive : ''}`}
                // `move` y no `enter`: al bajar con las flechas la lista se
                // desplaza bajo el mouse quieto y le robaba la selección.
                onMouseMove={() => setCursor(i)}
                onClick={() => runItem(item)}
              >
                <span>{item.label}</span>
                {item.hint && <span className={styles.hint}>{item.hint}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
