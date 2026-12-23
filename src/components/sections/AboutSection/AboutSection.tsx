import { useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { m } from 'framer-motion';
import { skillGroups } from '../../../data/skills';
import { itbaCertificate as cert, formatIssued } from '../../../data/education';
import { useInView } from '../../../motion/hooks/useInView';
import { useReducedMotion } from '../../../motion/hooks/useReducedMotion';
import { fadeUp, slideInLeft, staggerContainer, scaleIn } from '../../../motion/variants';
import styles from './AboutSection.module.css';

const totalSkills = skillGroups.reduce((acc, g) => acc + g.skills.length, 0);

const [certThumb1x, certThumb2x] = cert.images;
const certFull = cert.images[cert.images.length - 1];

export function AboutSection() {
  const reduced = useReducedMotion();
  const { ref, isInView } = useInView();
  const animate = reduced || isInView ? 'visible' : 'hidden';
  const [expanded, setExpanded] = useState(false);
  const restRef = useRef<HTMLParagraphElement>(null);

  const readMore = () => {
    flushSync(() => setExpanded(true));
    restRef.current?.focus({ preventScroll: true });
  };

  return (
    <section id="sobre" className={styles.section} aria-label="Sobre mí" ref={ref as RefObject<HTMLElement>}>
      <m.div
        className={styles.sectionHead}
        variants={fadeUp}
        initial="hidden"
        animate={animate}
      >
        <span className={styles.num}>01</span>
        <h2 className={styles.title}><span className={styles.sym}>//</span> sobre<span className={styles.sym}>.</span>mí</h2>
      </m.div>

      <div className={styles.aboutGrid}>
        {/* Left: Bio paragraphs */}
        <m.div
          className={styles.bioCol}
          variants={staggerContainer(0.12, 0.1)}
          initial="hidden"
          animate={animate}
        >
          <m.p className={styles.bioPara} variants={fadeUp}>
            Mi interés por la programación nació con mis primeros ejercicios en Python. Lo que comenzó como curiosidad rápidamente se convirtió en el deseo de comprender cómo se construyen las herramientas digitales que utilizamos todos los días. Descubrir que podía transformar una idea en un programa, una aplicación web o un sistema completo fue lo que me impulsó a seguir aprendiendo y a interesarme también por áreas como la ciberseguridad.
          </m.p>
          <div id="bio-rest" className={`${styles.bioRest} ${expanded ? '' : styles.bioRestCollapsed}`}>
            <m.p className={styles.bioPara} variants={fadeUp} ref={restRef} tabIndex={-1}>
              Actualmente curso el segundo año de <strong>Ingeniería Informática en la UNPAZ</strong> y desarrollo proyectos full stack, tiendas de comercio electrónico y sistemas adaptados a necesidades específicas. Trabajo con tecnologías como React, TypeScript, Node.js, Express, Python y PostgreSQL, complementándolas con herramientas de infraestructura como Docker, Nginx y Linux. Lo que más disfruto del desarrollo es aplicar la creatividad dentro de un proceso técnico para convertir una necesidad abstracta en una solución real, funcional y útil para quien la utiliza.
            </m.p>
            <m.p className={styles.bioPara} variants={fadeUp}>
              Fuera de la tecnología, disfruto de la pesca, el trekking, la música, tocar la guitarra y compartir un mate. También intento mantener un equilibrio entre la universidad, mis proyectos, el gimnasio y el tiempo con amigos. Mi objetivo profesional es continuar creciendo como desarrollador, especializarme en <strong>ciberseguridad</strong> y participar en proyectos de gran escala dentro de una empresa donde pueda asumir desafíos cada vez más complejos.
            </m.p>
          </div>
          {/* Solo se ve en el teléfono, donde la bio ocupaba casi dos pantallas
              antes de los proyectos. */}
          {!expanded && (
            <button
              type="button"
              className={styles.readMore}
              aria-expanded={false}
              aria-controls="bio-rest"
              onClick={readMore}
            >
              Seguir leyendo <span aria-hidden="true">+</span>
            </button>
          )}
        </m.div>

        {/* Right: Meta blocks */}
        <m.div
          className={styles.metaCol}
          variants={staggerContainer(0.15, 0.2)}
          initial="hidden"
          animate={animate}
        >
          {/* Reemplaza al bloque de "objetivos": el objetivo profesional ya lo
              dice el último párrafo de la bio, así que el recuadro repetía. La
              formación es dato duro y no estaba en ningún lado más que una
              línea del hero. Se usa la misma retícula clave/valor que el bloque
              de stack para no inventar vocabulario nuevo. */}
          <m.div className={styles.metaBlock} variants={slideInLeft}>
            <div className={styles.mbHead}>
              <span><span className={styles.sym}>//</span> educación</span>
              <span>2 registros</span>
            </div>
            <div className={styles.mbBody}>
              {/* Jerarquía, no grilla: la carrera manda, la institución la
                  sostiene. Los dos registros del sitio hacen el contraste —
                  mono para el título del registro, serif para la prosa. */}
              <div className={styles.eduMain}>
                <span className={styles.eduDegree}>Ingeniería Informática</span>
                <span className={styles.eduOrg}>Universidad Nacional de José C. Paz (UNPAZ) — en curso</span>
              </div>
              <div className={styles.eduHighlight}>
                <span className={styles.eduDot} aria-hidden="true">●</span>
                <span>
                  Ingreso destacado — <strong>Top 16%</strong> del Ciclo de Inicio Universitario (2026)
                </span>
              </div>
              {/* Segundo registro, separado con regla de tinta como cada fila
                  del índice de proyectos. La miniatura es la evidencia; el
                  enlace a POK, la forma de comprobarla. */}
              <div className={styles.eduCert}>
                <a className={styles.certThumb} href={certFull.src} target="_blank" rel="noopener">
                  <img
                    src={certThumb1x.src}
                    srcSet={`${certThumb1x.src} ${certThumb1x.width}w, ${certThumb2x.src} ${certThumb2x.width}w`}
                    sizes="112px"
                    width={certThumb1x.width}
                    height={certThumb1x.height}
                    alt={cert.alt}
                    loading="lazy"
                    decoding="async"
                  />
                </a>
                <div className={styles.certBody}>
                  <span className={styles.eduDegree}>{cert.title}</span>
                  <span className={styles.eduOrg}>{cert.issuer} — {cert.scholarship}</span>
                  <span className={styles.certMeta}>
                    {cert.hours} h · {cert.stack} · {formatIssued(cert.issued)}
                  </span>
                  <a className={styles.certVerify} href={cert.verifyUrl} target="_blank" rel="noopener noreferrer">
                    verificar en POK<span aria-hidden="true"> ↗</span>
                  </a>
                </div>
              </div>
            </div>
          </m.div>

          <m.div className={styles.metaBlock} variants={slideInLeft}>
            <div className={styles.mbHead}>
              <span><span className={styles.sym}>//</span> stack</span>
              <span>{totalSkills} herramientas</span>
            </div>
            <div className={`${styles.mbBody} ${styles.stackBody}`}>
              {skillGroups.map(group => (
                <div key={group.category} className={styles.srRow}>
                  <span className={styles.srK}>{group.category}</span>
                  <m.div
                    className={styles.srV}
                    variants={staggerContainer(0.06)}
                    initial="hidden"
                    animate={animate}
                  >
                    {group.skills.map(s => (
                      <m.span key={s.name} className={styles.srTag} variants={scaleIn}>{s.name}</m.span>
                    ))}
                  </m.div>
                </div>
              ))}
            </div>
          </m.div>

          <m.div className={styles.metaBlock} variants={slideInLeft}>
            <div className={styles.mbHead}>
              <span><span className={styles.sym}>//</span> sectores de interés</span>
              <span>★</span>
            </div>
            <div className={styles.mbBody}>
              <span className={styles.mbBodyText}>
                Desarrollo backend y APIs, tecnología financiera (FinTech), productos SaaS B2B y Ciberseguridad (Secure APIs, Cloud Security, Pentesting).
              </span>
            </div>
          </m.div>
        </m.div>
      </div>
    </section>
  );
}
