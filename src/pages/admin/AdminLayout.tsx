import { useEffect, useRef, useState, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, m } from 'framer-motion';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { scrimFade } from '../../motion/variants';
import { useMessages } from '../../hooks/useMessages';
import { useProjects } from '../../hooks/useProjects';
import { apiClient } from '../../api/client';
import { AdminContext } from './adminContext';
import { AdminThemeToggle } from './AdminThemeToggle';
import { CommandPalette } from './CommandPalette';
import type { Project } from '../../types';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useUnreadTitle } from '../../hooks/useUnreadTitle';
import { ADMIN_BASE } from '../../config/adminRoutes';
import { endSession } from './endSession';
import { useAdminShortcuts } from './useAdminShortcuts';
import styles from './AdminLayout.module.css';

interface HealthState {
  api: boolean;
  db: boolean;
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

function formatUptime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const min = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `${styles.navLink} ${isActive ? styles.active : ''}`;

export function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const messagesApi = useMessages();
  const projectsApi = useProjects();
  const { messages, unreadCount } = messagesApi;
  const { projects } = projectsApi;

  useUnreadTitle(unreadCount);

  const [now, setNow] = useState(new Date());
  const [health, setHealth] = useState<HealthState | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  // useState con inicializador lazy en vez de useRef(Date.now()):
  // llamar funciones impuras o leer refs durante el render viola las reglas de React.
  const [startTime] = useState(() => Date.now());
  const searchRef = useRef<HTMLInputElement | null>(null);
  const openFormRef = useRef<((project?: Project) => void) | null>(null);
  const pendingOpen = useRef<{ project?: Project } | null>(null);

  const setOpenFormHandler = useCallback((fn: ((project?: Project) => void) | null) => {
    openFormRef.current = fn;
    if (fn && pendingOpen.current) {
      const { project } = pendingOpen.current;
      pendingOpen.current = null;
      fn(project);
    }
  }, []);

  /** Desde otra página, el formulario se abre cuando la de proyectos esté lista. */
  const requestOpenForm = useCallback((project?: Project) => {
    if (openFormRef.current) {
      openFormRef.current(project);
      return;
    }
    pendingOpen.current = { project };
    navigate(`${ADMIN_BASE}/projects`);
  }, [navigate]);

  // En el teléfono la navegación es un cajón que tapa la página: abierto, es lo
  // único que se puede usar; cerrado, no recibe foco.
  const isDrawer = useMediaQuery('(max-width: 800px)');
  const drawerOpen = isDrawer && sidebarOpen;
  const toggleRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  const openDrawer = () => {
    flushSync(() => setSidebarOpen(true));
    navRef.current?.querySelector('a')?.focus();
  };

  const closeDrawer = useCallback((focusNext: HTMLElement | null) => {
    flushSync(() => setSidebarOpen(false));
    focusNext?.focus();
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer(toggleRef.current);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, closeDrawer]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const check = () => {
      apiClient<{ status: string; db: string }>('/api/health')
        .then((h) => { if (!cancelled && h) setHealth({ api: h.status === 'ok', db: h.db === 'ok' }); })
        .catch(() => { if (!cancelled) setHealth({ api: false, db: false }); });
    };
    check();
    const id = setInterval(check, 60_000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  useAdminShortcuts({
    goTo: page => navigate(`${ADMIN_BASE}/${page}`),
    focusSearch: () => {
      navigate(`${ADMIN_BASE}/projects`);
      setTimeout(() => searchRef.current?.focus(), 80);
    },
    createProject: () => requestOpenForm(),
    openPalette: () => setPaletteOpen(true),
  });

  const handleLogout = () => {
    endSession();
    navigate('/admin/login');
  };

  const routeLabel = location.pathname.replace('/admin', '') || '/';

  return (
    <AdminContext value={{ searchRef, requestOpenForm, setOpenFormHandler, projectsApi, messagesApi }}>
      <div className={styles.layout}>
        <header className={styles.menubar}>
          <button
            ref={toggleRef}
            type="button"
            className={styles.menuToggle}
            aria-label={drawerOpen ? 'Cerrar navegación' : 'Abrir navegación'}
            aria-expanded={drawerOpen}
            onClick={() => (drawerOpen ? closeDrawer(toggleRef.current) : openDrawer())}
          >
            ≡
          </button>
          <span className={styles.menuBrand}>▌ FREIRE/ADMIN</span>
          <span className={styles.menuSpacer} />
          <AdminThemeToggle />
          <span className={styles.menuInfo}>
            augusto@portafolio · {formatDate(now)} · {formatTime(now)}
          </span>
        </header>

        <div className={styles.workspace}>
          {/* El aside ya transiciona por CSS; lo que faltaba era que el scrim
              se desvaneciera en vez de desaparecer de golpe. */}
          <AnimatePresence>
            {drawerOpen && (
              <m.div
                className={styles.sideBackdrop}
                onClick={() => closeDrawer(toggleRef.current)}
                aria-hidden="true"
                variants={scrimFade}
                initial="hidden"
                animate="visible"
                exit="exit"
              />
            )}
          </AnimatePresence>
          <aside
            className={`${styles.sidebar} ${drawerOpen ? styles.sidebarOpen : ''}`}
            inert={isDrawer && !sidebarOpen}
          >
            <div className={styles.sideHead}>
              <p className={styles.sideEyebrow}>SESIÓN ACTIVA</p>
              <p className={styles.sideName}>◆ augusto</p>
              <p className={styles.sideHost}>portafolio · admin</p>
            </div>

            <p className={styles.sideSection}>── Navegación ──</p>
            <nav
              ref={navRef}
              className={styles.nav}
              aria-label="Navegación del panel"
              onClick={() => { if (drawerOpen) closeDrawer(mainRef.current); }}
            >
              <NavLink to="/admin/projects" className={navClass}>
                <span className={styles.glyph}>[P]</span> Proyectos
              </NavLink>
              <NavLink to="/admin/messages" className={navClass}>
                <span className={styles.glyph}>[M]</span> Mensajes
                {unreadCount > 0 && (
                  <span className={styles.badge} aria-label={`${unreadCount} no leídos`}>
                    {unreadCount}
                  </span>
                )}
              </NavLink>
              <NavLink to="/admin/logs" className={navClass}>
                <span className={styles.glyph}>[L]</span> Logs
              </NavLink>
              <NavLink to="/admin/settings" className={navClass}>
                <span className={styles.glyph}>[S]</span> Ajustes
              </NavLink>
            </nav>

            <p className={styles.sideSection}>── Atajos ──</p>
            <div className={styles.kbdList}>
              <div className={styles.kbdRow}>
                <kbd className={styles.kbd}>/</kbd>
                <span>buscar</span>
              </div>
              <div className={styles.kbdRow}>
                <kbd className={styles.kbd}>n</kbd>
                <span>nuevo proyecto</span>
              </div>
              <div className={styles.kbdRow}>
                <kbd className={styles.kbd}>g</kbd>
                <kbd className={styles.kbd}>p</kbd>
                <span>ir a proyectos</span>
              </div>
              <div className={styles.kbdRow}>
                <kbd className={styles.kbd}>g</kbd>
                <kbd className={styles.kbd}>m</kbd>
                <span>ir a mensajes</span>
              </div>
              <div className={styles.kbdRow}>
                <kbd className={styles.kbd}>g</kbd>
                <kbd className={styles.kbd}>l</kbd>
                <span>ir a logs</span>
              </div>
              <div className={styles.kbdRow}>
                <kbd className={styles.kbd}>g</kbd>
                <kbd className={styles.kbd}>s</kbd>
                <span>ir a ajustes</span>
              </div>
              <div className={styles.kbdRow}>
                <kbd className={styles.kbd}>ctrl</kbd>
                <kbd className={styles.kbd}>k</kbd>
                <span>paleta de comandos</span>
              </div>
              <div className={styles.kbdRow}>
                <kbd className={styles.kbd}>esc</kbd>
                <span>cerrar diálogo</span>
              </div>
            </div>

            <div className={styles.sideFoot}>
              <p className={styles.sideVersion}>
                API · {health === null ? '...' : health.api ? 'ok' : 'sin respuesta'}
              </p>
              <p className={styles.sideVersion}>
                DB · {health === null ? '...' : health.db ? 'ok' : 'error'}
              </p>
              <button
                type="button"
                className={styles.logoutBtn}
                onClick={handleLogout}
              >
                ↩ Cerrar sesión
              </button>
            </div>
          </aside>

          <main ref={mainRef} className={styles.main} tabIndex={-1} inert={drawerOpen}>
            <Outlet />
          </main>

          {/* Sin AnimatePresence: la paleta no anima (ver CommandPalette.tsx) */}
          {paletteOpen && <CommandPalette open onClose={() => setPaletteOpen(false)} />}
        </div>

        <footer className={styles.statusbar}>
          <span className={health === null || health.api ? styles.statusConn : styles.statusErr}>
            {health === null ? '○ CONECTANDO' : health.api ? '● CONECTADO' : '○ SIN CONEXIÓN'}
          </span>
          <span className={`${styles.statusSep} ${styles.wideOnly}`} aria-hidden="true">·</span>
          <span className={styles.wideOnly}>RUTA: /admin{routeLabel}</span>
          <span className={styles.statusSep} aria-hidden="true">·</span>
          <span>PROY: {projects.length}</span>
          <span className={styles.statusSep} aria-hidden="true">·</span>
          <span>MSG: {messages.length} ({unreadCount} no leídos)</span>
          <span className={`${styles.statusSep} ${styles.wideOnly}`} aria-hidden="true">·</span>
          <span className={styles.wideOnly}>UPTIME: {formatUptime(now.getTime() - startTime)}</span>
        </footer>
      </div>
    </AdminContext>
  );
}
