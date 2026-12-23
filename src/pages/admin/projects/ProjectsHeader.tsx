import { useProjectsPage } from './projectsContext';
import { NEW_BUTTON_ID } from './useProjectForm';
import shared from '../admin.module.css';
import styles from './projects.module.css';

export function ProjectsHeader() {
  const { form, exportJson } = useProjectsPage();

  return (
    <div className={shared.pageHeader}>
      <div className={shared.crumbs}>admin / proyectos</div>
      <h1 id="page-title" className={shared.pageTitle} tabIndex={-1}>Proyectos</h1>
      <div className={styles.headerActions}>
        <button className={shared.btnGhost} onClick={exportJson}>Exportar JSON</button>
        <button id={NEW_BUTTON_ID} className={shared.btnPrimary} onClick={form.openCreate}>+ Nuevo proyecto [n]</button>
      </div>
    </div>
  );
}
