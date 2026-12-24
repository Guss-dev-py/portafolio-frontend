import type { ReactNode } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { useReducedMotion } from '../../motion/hooks/useReducedMotion';
import { unfold, unfoldReduced } from '../../motion/variants';

interface Props {
  open: boolean;
  id?: string;
  /** Deja el contenido en la página aunque esté plegado: lo leen los buscadores. */
  keepMounted?: boolean;
  children: ReactNode;
}

/** Contenido que se despliega hacia abajo y empuja lo que sigue. */
export function Unfold({ open, id, keepMounted = false, children }: Props) {
  const { closed, opened } = useReducedMotion() ? unfoldReduced : unfold;

  // Objetos y no nombres de variante: con nombres cortaría la entrada escalonada
  // que los hijos heredan de la sección.
  const box = (
    <m.div id={id} inert={!open} initial={keepMounted ? false : closed} animate={open ? opened : closed} exit={closed}>
      {children}
    </m.div>
  );

  return keepMounted ? box : <AnimatePresence initial={false}>{open && box}</AnimatePresence>;
}
