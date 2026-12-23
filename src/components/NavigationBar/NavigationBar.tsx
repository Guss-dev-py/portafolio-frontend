import { useEffect, useRef, useState } from 'react';
import { scrollToSection } from '../../utils/scroll';
import { useTheme } from '../../hooks/useTheme';
import styles from './NavigationBar.module.css';

const NAV_LINKS = [
  { id: 'inicio',    num: '00', label: 'Inicio' },
  { id: 'sobre',     num: '01', label: 'Sobre mí' },
  { id: 'proyectos', num: '02', label: 'Proyectos' },
  { id: 'contacto',  num: '03', label: 'Contacto' },
];

/** El corte donde el CSS cambia el botón de menú por los enlaces. */
const DESKTOP = '(min-width: 801px)';

const NAV_LINKS_REV = [...NAV_LINKS].reverse();

function getActiveSection(): string {
  for (const { id } of NAV_LINKS_REV) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= 120) return id;
  }
  return 'inicio';
}

/**
 * El login del admin vive en su propio chunk. Se lo pide al pasar el mouse o al
 * enfocar el link, así el click no paga la descarga. Mismo especificador que el
 * `lazy()` de `App.tsx`: Vite lo resuelve al mismo módulo, así que es el mismo
 * chunk y no una segunda copia.
 */
function preloadLogin() {
  void import('../../pages/admin/LoginPage');
}

export function NavigationBar() {
  const [active, setActive] = useState('inicio');
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  /** El foco vuelve al botón solo si la persona cerró el menú, no si eligió una sección. */
  const returnFocusRef = useRef(false);
  const closeMenu = (returnFocus: boolean) => {
    returnFocusRef.current = returnFocus;
    setMenuOpen(false);
  };

  useEffect(() => {
    let rafPending = false;
    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        setActive(getActiveSection());
        rafPending = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    // Sincronización inicial vía rAF (onScroll) — setState síncrono en un
    // effect dispara renders en cascada.
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // En el ancho de escritorio no hay botón para cerrarlo (girar una tablet).
  useEffect(() => {
    if (!menuOpen) return;
    const desktop = window.matchMedia(DESKTOP);
    const onChange = (e: { matches: boolean }) => { if (e.matches) closeMenu(false); };
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, [menuOpen]);


  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    if (menuOpen) {
      const firstLink = mobileMenuRef.current?.querySelector<HTMLElement>('a');
      firstLink?.focus();
    } else if (returnFocusRef.current) {
      hamburgerRef.current?.focus();
    }
    returnFocusRef.current = false;
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  // El menú declara aria-modal: cerrar con Escape y atrapar Tab adentro.
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMenu(true);
        return;
      }
      if (e.key !== 'Tab') return;
      const links = mobileMenuRef.current?.querySelectorAll<HTMLElement>('a');
      const hamburger = hamburgerRef.current;
      if (!links || links.length === 0 || !hamburger) return;
      const focusables = [hamburger, ...links];
      const idx = focusables.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      const next = e.shiftKey
        ? focusables[(idx - 1 + focusables.length) % focusables.length]
        : focusables[(idx + 1) % focusables.length];
      next.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <nav className={`${styles.topnav} topnav`} aria-label="Navegación principal">
        {/* Era un <div role="button" tabIndex={0}> que sólo escuchaba Enter:
            con la barra espaciadora no pasaba nada, y un botón tiene que
            responder a las dos (WCAG 2.1.1). Un <button> real lo resuelve sin
            manejo manual de teclado y trae el rol y el estado gratis. */}
        <button
          type="button"
          className={styles.brand}
          onClick={() => scrollToSection('inicio')}
        >
          FREIRE<span className={styles.dot}>.</span>AF
        </button>

        <div className={styles.navLinks}>
          {NAV_LINKS.map(({ id, num, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className={active === id ? styles.activeLink : ''}
            >
              <span className={styles.num}>{num}</span>{label}
            </a>
          ))}
        </div>

        <div className={styles.topRight}>
          <a
            href="/admin/login"
            className={styles.handle}
            onMouseEnter={preloadLogin}
            onFocus={preloadLogin}
          >Guss-dev-py</a>
          <button
            type="button"
            className={styles.themeBtn}
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
            title={theme === 'light' ? 'Activar modo oscuro' : 'Activar modo claro'}
          >
            {theme === 'light' ? '◐' : '◑'}
          </button>
          <a
            href="/cv.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.cvBtn}
          >
            CV ↓
          </a>
          <button
            ref={hamburgerRef}
            type="button"
            className={`${styles.hamburger} ${menuOpen ? styles.open : ''}`}
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => (menuOpen ? closeMenu(true) : setMenuOpen(true))}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </nav>

      <div
        id="mobile-menu"
        ref={mobileMenuRef}
        className={`${styles.mobileMenu} ${menuOpen ? styles.open : ''}`}
        role="dialog"
        aria-label="Menú de navegación"
        aria-modal="true"
      >
        {NAV_LINKS.map(({ id, num, label }) => (
          <a
            key={id}
            href={`#${id}`}
            className={`${styles.mobileLink} ${active === id ? styles.activeMobileLink : ''}`}
            onClick={() => closeMenu(false)}
          >
            <span className={styles.num}>{num}</span>{label}
          </a>
        ))}
      </div>
    </>
  );
}
