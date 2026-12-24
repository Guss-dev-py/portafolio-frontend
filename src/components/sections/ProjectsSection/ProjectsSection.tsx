import { useId, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { m } from 'framer-motion';
import { useProjects } from '../../../hooks/useProjects';
import { useProjectsJsonLd } from '../../../hooks/useProjectsJsonLd';
import { useInView } from '../../../motion/hooks/useInView';
import { useReducedMotion } from '../../../motion/hooks/useReducedMotion';
import { fadeUp, staggerContainer } from '../../../motion/variants';
import { duration, ease, stagger, offset } from '../../../motion/tokens';
import { resolveAssetUrl } from '../../../api/client';
import type { Project } from '../../../types';
import { Unfold } from '../../Unfold/Unfold';
import { ProjectDetail } from './ProjectDetail';
import { hasDetail, projectLinks } from './projectInfo';
import styles from './ProjectsSection.module.css';

const VISIBLE_TECHS = 3;

function relYear(iso: string): string {
  const y = new Date(iso).getFullYear();
  return isNaN(y) ? '—' : y.toString();
}

function ProjectRow({ project: p, index }: { project: Project; index: number }) {
  const [techsExpanded, setTechsExpanded] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const detailId = useId();
  const firstHiddenRef = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const hiddenCount = p.technologies.length - VISIBLE_TECHS;
  const visibleTechs = techsExpanded ? p.technologies : p.technologies.slice(0, VISIBLE_TECHS);

  // El botón desaparece al desplegar: sin esto el foco se cae al body.
  const expandTechs = () => {
    flushSync(() => setTechsExpanded(true));
    firstHiddenRef.current?.focus({ preventScroll: true });
  };

  return (
    <>
      {/* La fila es un contenedor y el link es el nombre, estirado por CSS para
          cubrirla entera (`.rowLink::after`). Las acciones propias viven por
          encima de esa área, y el detalle afuera de la fila. */}
      <m.div className={styles.indexRow} variants={fadeUp}>
        <span className={styles.rowNum}>
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className={styles.rowName}>
          {p.imageUrl && (
            // La sección está debajo del fold, así que la miniatura se difiere;
            // `decoding="async"` evita que el decodificado bloquee el hilo
            // principal. width/height explícitos aunque el CSS ya fija 60×60:
            // si el CSS tarda, el navegador igual reserva la caja.
            <img
              src={resolveAssetUrl(p.imageUrl)}
              alt={p.imageAlt || p.name}
              className={styles.rowThumb}
              width={60}
              height={60}
              loading="lazy"
              decoding="async"
            />
          )}
          <div>
            <span className={styles.projName}>
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.rowLink}
              >
                {p.name}
              </a><span className={styles.ext}> .proj</span>
            </span>
            <span className={styles.projDesc}>{p.description}</span>
            <div className={styles.projActions}>
              {projectLinks(p).map(({ label, href }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.action}
                  aria-label={`${label} de ${p.name} (se abre en otra pestaña)`}
                >
                  {label} <span aria-hidden="true">↗</span>
                </a>
              ))}
              {hasDetail(p) && (
                <button
                  type="button"
                  className={`${styles.action} ${styles.toggle} ${detailOpen ? styles.actionOn : ''}`}
                  onClick={() => setDetailOpen(open => !open)}
                  aria-expanded={detailOpen}
                  aria-controls={detailOpen ? detailId : undefined}
                >
                  {detailOpen ? 'Cerrar detalle' : 'Ver detalle'}
                  <span className={styles.srOnly}> de {p.name}</span>
                  <span aria-hidden="true"> {detailOpen ? '×' : '+'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
        <div className={styles.rowTech} onMouseLeave={() => setTechsExpanded(false)}>
          {visibleTechs.map((t, ti) => (
            <m.span
              key={t}
              ref={ti === VISIBLE_TECHS ? firstHiddenRef : undefined}
              tabIndex={ti === VISIBLE_TECHS ? -1 : undefined}
              className={styles.techChip}
              // Solo los chips revelados por el "+N" entran animados; los siempre
              // visibles no deben re-animarse en cada expansión.
              initial={ti >= VISIBLE_TECHS && !reduced
                ? { opacity: 0, transform: `translateX(-${offset.subtle}px) scale(0.9)` }
                : false}
              animate={{ opacity: 1, transform: 'translateX(0px) scale(1)' }}
              transition={{
                duration: duration.base,
                ease: ease.smooth,
                delay: (ti - VISIBLE_TECHS) * stagger.base,
              }}
            >
              {t}
            </m.span>
          ))}
          {!techsExpanded && hiddenCount > 0 && (
            <button
              type="button"
              className={styles.techMore}
              onMouseEnter={() => setTechsExpanded(true)}
              onClick={expandTechs}
              aria-expanded={techsExpanded}
              aria-label={`Mostrar ${hiddenCount} tecnología${hiddenCount === 1 ? '' : 's'} más`}
            >
              +{hiddenCount}
            </button>
          )}
        </div>
        <span className={styles.rowYear}>{relYear(p.createdAt)}</span>
      </m.div>
      <Unfold open={detailOpen}>
        <ProjectDetail project={p} id={detailId} />
      </Unfold>
    </>
  );
}

export function ProjectsSection() {
  const { projects, loading, error, refetch } = useProjects();
  // El structured data de proyectos se emite desde acá porque acá están los
  // datos vivos. Ver el docblock de useProjectsJsonLd.
  useProjectsJsonLd(projects);
  const reduced = useReducedMotion();
  const { ref, isInView } = useInView();
  const animate = reduced || isInView ? 'visible' : 'hidden';

  return (
    <section id="proyectos" className={styles.section} aria-label="Proyectos" ref={ref as RefObject<HTMLElement>}>
      <m.div
        className={styles.sectionHead}
        variants={fadeUp}
        initial="hidden"
        animate={animate}
      >
        <span className={styles.num}>02</span>
        <h2 className={styles.title}><span className={styles.sym}>//</span> proyectos</h2>
      </m.div>

      {loading && (
        <div className={styles.skeletonList}>
          {[1, 2, 3].map(i => (
            <div key={i} className={styles.skeletonRow}>
              <span className={styles.skeletonNum} />
              <div className={styles.skeletonName}>
                <span className={styles.skeletonBar} style={{ width: '40%' }} />
                <span className={styles.skeletonBar} style={{ width: '65%' }} />
              </div>
              <div className={styles.skeletonTech}>
                <span className={styles.skeletonChip} />
                <span className={styles.skeletonChip} />
              </div>
              <span className={styles.skeletonBar} style={{ width: '32px' }} />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className={styles.emptyState} role="alert">
          <span className={styles.emptyIcon}>[!]</span>
          <p className={styles.emptyTitle}>No pude cargar el índice de proyectos.</p>
          <p className={styles.emptyHint}>
            <button type="button" className={styles.retryBtn} onClick={refetch}>
              Reintentar
            </button>
            {' '}o vé directo a{' '}
            <a href="https://github.com/Guss-dev-py" target="_blank" rel="noopener noreferrer">
              github.com/Guss-dev-py →
            </a>
          </p>
        </div>
      )}

      {!loading && !error && projects.length > 0 && (
        <m.div
          className={styles.indexList}
          variants={staggerContainer(0.08, 0.1)}
          initial="hidden"
          animate={animate}
        >
          <div className={styles.indexHeader}>
            <span>#</span>
            <span>Nombre</span>
            <span>Tecnologías</span>
            <span>Año</span>
          </div>
          {projects.map((p, i) => (
            <ProjectRow key={p.id} project={p} index={i} />
          ))}
        </m.div>
      )}

      {!loading && !error && projects.length === 0 && (
        <m.div
          className={styles.emptyState}
          variants={fadeUp}
          initial="hidden"
          animate={animate}
        >
          <span className={styles.emptyIcon}>[ ]</span>
          <p className={styles.emptyTitle}>Sin proyectos cargados aún.</p>
          <p className={styles.emptyHint}>
            Mientras tanto, podés ver todo mi trabajo en{' '}
            <a href="https://github.com/Guss-dev-py" target="_blank" rel="noopener noreferrer">
              github.com/Guss-dev-py →
            </a>
          </p>
        </m.div>
      )}

      <div className={styles.listFooter}>
        <span>
          {projects.length > 0 && (
            <>─── FIN DEL LISTADO · {projects.length} {projects.length === 1 ? 'REGISTRO' : 'REGISTROS'} ───</>
          )}
        </span>
        <a
          href="https://github.com/Guss-dev-py"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.githubLink}
        >
          ver todo en github →
        </a>
      </div>
    </section>
  );
}
