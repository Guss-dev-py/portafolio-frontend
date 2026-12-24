import { resolveAssetUrl } from '../../../api/client';
import type { Project } from '../../../types';
import styles from './ProjectDetail.module.css';

/** Capturas, problema y decisiones de un proyecto, debajo de su fila. */
export function ProjectDetail({ project, id }: { project: Project; id: string }) {
  const { name, problem, decisions = [], screenshots = [] } = project;

  return (
    <div id={id} className={styles.detail} role="region" aria-label={`Detalle de ${name}`}>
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
    </div>
  );
}
