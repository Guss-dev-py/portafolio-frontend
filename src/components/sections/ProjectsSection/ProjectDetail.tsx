import { m } from 'framer-motion';
import { resolveAssetUrl } from '../../../api/client';
import { useReducedMotion } from '../../../motion/hooks/useReducedMotion';
import { duration, ease, offset } from '../../../motion/tokens';
import type { Project } from '../../../types';
import styles from './ProjectDetail.module.css';

/** Capturas, problema y decisiones de un proyecto, debajo de su fila. */
export function ProjectDetail({ project, id }: { project: Project; id: string }) {
  const { name, problem, decisions = [], screenshots = [] } = project;
  const reduced = useReducedMotion();

  return (
    <m.div
      id={id}
      className={styles.detail}
      role="region"
      aria-label={`Detalle de ${name}`}
      // Solo la entrada: al cerrar, lo que importa es que la lista vuelva ya.
      initial={{ opacity: 0, transform: `translateY(${reduced ? 0 : -offset.subtle}px)` }}
      animate={{ opacity: 1, transform: 'translateY(0px)' }}
      transition={{ duration: duration.fast, ease: ease.smooth }}
    >
      {screenshots.length > 0 && (
        <div className={styles.shots}>
          {screenshots.map(shot => (
            <figure key={shot.url} className={shot.kind === 'phone' ? styles.phone : styles.desktop}>
              <a href={resolveAssetUrl(shot.url)} target="_blank" rel="noopener noreferrer">
                <img src={resolveAssetUrl(shot.url)} alt={`${shot.alt} (se abre en otra pestaña)`} decoding="async" />
              </a>
              {shot.caption && <figcaption>{shot.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}

      {(problem || decisions.length > 0) && (
        <div className={styles.text}>
          {problem && (
            <div>
              <h3><span className={styles.sym}>//</span> El problema</h3>
              <p>{problem}</p>
            </div>
          )}
          {decisions.length > 0 && (
            <div>
              <h3><span className={styles.sym}>//</span> Decisiones</h3>
              <ol>
                {decisions.map((decision, i) => <li key={i}>{decision}</li>)}
              </ol>
            </div>
          )}
        </div>
      )}
    </m.div>
  );
}
