import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { scrimFade, dialogPop, fadeOnly } from '../../motion/variants';
import { useReducedMotion } from '../../motion/hooks/useReducedMotion';
import styles from './ConfirmDialog.module.css';

interface Props {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  /** Se llama una sola vez por apertura; se puede repetir solo si rechaza. */
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({ open, title, body, confirmLabel = 'Confirmar', onConfirm, onCancel }: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();

  // Un ref además del estado: el botón sigue montado durante la animación de
  // salida, con los handlers del último render.
  const confirmed = useRef(false);
  const [busy, setBusy] = useState(false);

  const cancel = () => { if (!confirmed.current) onCancel(); };

  const confirm = async () => {
    if (confirmed.current) return;
    confirmed.current = true;
    setBusy(true);
    try {
      await onConfirm();
    } catch (err) {
      confirmed.current = false;
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const cancelLatest = useRef(cancel);
  useEffect(() => { cancelLatest.current = cancel; });

  // aria-modal exige foco adentro: entrar al abrir, atrapar Tab entre los dos
  // botones y devolver el foco a quien lo tenía al cerrar.
  useEffect(() => {
    if (!open) return;
    confirmed.current = false;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelLatest.current();
        return;
      }
      if (e.key !== 'Tab') return;
      e.preventDefault();
      const target = document.activeElement === cancelRef.current ? confirmRef.current : cancelRef.current;
      target?.focus();
    };
    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('keydown', handler);
      previouslyFocused?.focus();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          className={styles.backdrop}
          onClick={cancel}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          variants={scrimFade}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          {/* El diálogo escala aparte del scrim: si escalaran juntos, el
              oscurecido del fondo se movería con él. */}
          <m.div
            className={styles.dialog}
            onClick={e => e.stopPropagation()}
            variants={reduced ? fadeOnly : dialogPop}
          >
            <div className={styles.header}>
              !!! {title}
            </div>
            <div className={styles.body}>{body}</div>
            <div className={styles.footer}>
              <button ref={cancelRef} type="button" className={styles.cancelBtn} onClick={cancel} aria-disabled={busy}>
                Cancelar
              </button>
              <button ref={confirmRef} type="button" className={styles.confirmBtn} onClick={confirm} aria-disabled={busy}>
                {busy ? 'Un momento…' : confirmLabel}
              </button>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
