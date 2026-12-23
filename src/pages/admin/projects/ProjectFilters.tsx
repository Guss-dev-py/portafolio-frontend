import { useProjectsPage } from './projectsContext';
import type { SortMode } from './useProjectFilters';
import shared from '../admin.module.css';
import styles from './projects.module.css';

const SORTS: { mode: SortMode; label: string; title?: string }[] = [
  { mode: 'updated', label: 'Modificado' },
  { mode: 'created', label: 'Creado' },
  { mode: 'name', label: 'A→Z' },
  {
    mode: 'manual',
    label: 'Orden',
    title: 'Orden manual: arrastrá las filas para reordenar el portfolio público',
  },
];

export function ProjectFilters() {
  const { filters } = useProjectsPage();
  const { search, setSearch, sortBy, setSortBy, filterTech, setFilterTech, allTechs, inputRef } = filters;

  return (
    <div className={shared.toolbar}>
      <div className={shared.searchWrap}>
        <span className={shared.searchGlyph}>/</span>
        <input
          ref={inputRef}
          type="text"
          placeholder="buscar proyecto..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className={shared.searchInput}
        />
      </div>
      <div className={shared.filterGroup}>
        {SORTS.map(({ mode, label, title }) => (
          <button
            key={mode}
            className={`${shared.filterBtn} ${sortBy === mode ? shared.filterActive : ''}`}
            onClick={() => setSortBy(mode)}
            title={title}
          >{label}</button>
        ))}
      </div>
      {/* Sin nombre accesible, un lector de pantalla lo anunciaba como
          "cuadro combinado" a secas. El texto de la opción por defecto no
          cuenta como label (WCAG 4.1.2). */}
      <select
        className={styles.techFilter}
        aria-label="Filtrar proyectos por tecnología"
        value={filterTech}
        onChange={e => setFilterTech(e.target.value)}
      >
        <option value="">Todas las techs</option>
        {allTechs.map(t => <option key={t} value={t}>{t}</option>)}
      </select>
    </div>
  );
}
