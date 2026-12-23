import { useProjectsPage } from './projectsContext';
import { NEW_BUTTON_ID } from './useProjectForm';
import styles from '../admin.module.css';

export function ProjectsHeader() {
  const { form, exportJson } = useProjectsPage();

  return (
    <div className={styles.pageHeader}>
      <div className={styles.crumbs}>admin / proyectos</div>
      <h1 id="page-title" className={styles.pageTitle} tabIndex={-1}>Proyectos</h1>
      <div className={styles.headerActions}>
        <button className={styles.btnGhost} onClick={exportJson}>Exportar JSON</button>
        <button id={NEW_BUTTON_ID} className={styles.btnPrimary} onClick={form.openCreate}>+ Nuevo proyecto [n]</button>
      </div>
    </div>
  );
}
