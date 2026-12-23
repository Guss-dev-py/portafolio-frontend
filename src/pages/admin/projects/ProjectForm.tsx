import { ProjectField } from './ProjectField';
import { FORM_HEADING_ID, LIMITS } from './projectForm';
import { ProjectFormPreview } from './ProjectFormPreview';
import { ProjectScreenshots } from './ProjectScreenshots';
import { useProjectsPage } from './projectsContext';
import { FORM_ERROR_ID } from './useProjectForm';
import shared from '../admin.module.css';
import styles from './projects.module.css';

export function ProjectForm() {
  const { form } = useProjectsPage();
  const { open, editing, data, errors, submitting, uploading, restored, change, submit, cancel, uploadFile } = form;

  if (!open) return null;

  return (
    <section className={styles.formCard} aria-labelledby={FORM_HEADING_ID}>
      <div className={styles.formCardHead}>
        <h2 id={FORM_HEADING_ID} tabIndex={-1}>
          <span aria-hidden="true">┌─ </span>{editing ? `editando: ${editing.name}` : 'nuevo proyecto'}
        </h2>
        <button type="button" className={styles.closeBtn} aria-label="Cerrar formulario" onClick={cancel}>✕</button>
      </div>

      {restored && (
        <p className={styles.formNote} role="status">
          Se recuperó lo que habías escrito sin guardar.
        </p>
      )}

      {errors.form && (
        <div id={FORM_ERROR_ID} tabIndex={-1} className={styles.formAlert} role="alert">{errors.form}</div>
      )}

      <form onSubmit={submit} noValidate className={styles.form}>
        <div className={styles.formGrid}>
          <ProjectField
            name="name" label="NOMBRE *" error={errors.name}
            value={data.name} onChange={v => change('name', v)}
          />
          <ProjectField
            name="url" label="URL DEL PROYECTO *" error={errors.url} placeholder="https://miproyecto.com"
            inputMode="url" value={data.url} onChange={v => change('url', v)}
          />
          <ProjectField
            name="repoUrl" label="URL DEL REPO" error={errors.repoUrl} placeholder="https://github.com/..."
            inputMode="url" value={data.repoUrl} onChange={v => change('repoUrl', v)}
          />
          <ProjectField
            name="description" label="DESCRIPCIÓN *" error={errors.description} rows={3} full
            value={data.description} onChange={v => change('description', v)}
          />
          <ProjectField
            name="technologies" label="TECNOLOGÍAS *" hint="(separadas por coma)" error={errors.technologies} full
            placeholder="React, TypeScript, Node.js"
            value={data.technologiesRaw} onChange={v => change('technologiesRaw', v)}
          >
            {data.technologies.length > 0 && (
              <div className={styles.chipPreview}>
                {data.technologies.map(t => (
                  <span key={t} className={styles.chip}>{t}</span>
                ))}
              </div>
            )}
          </ProjectField>
          <ProjectField
            name="imageUrl" label="URL IMAGEN" error={errors.imageUrl}
            value={data.imageUrl} onChange={v => change('imageUrl', v)}
          />
          <div className={styles.field}>
            <label htmlFor="proj-imageFile">
              SUBIR IMAGEN <span className={styles.fieldHint}>(PNG/JPG/WEBP/GIF, máx 5MB)</span>
            </label>
            <input
              id="proj-imageFile"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={uploadFile}
              disabled={uploading || submitting}
            />
            {uploading && <span className={styles.fieldHint}>Subiendo...</span>}
          </div>
          <ProjectField
            name="imageAlt" label="ALT TEXTO" error={errors.imageAlt}
            value={data.imageAlt} onChange={v => change('imageAlt', v)}
          />

          <p className={`${styles.formSection} ${styles.formGridFull}`}>
            ── Detalle desplegable (opcional) ──
          </p>
          <ProjectField
            name="problem" label="PROBLEMA" hint="(qué hacía falta resolver)" error={errors.problem} rows={3} full
            value={data.problem} onChange={v => change('problem', v)}
          />
          <ProjectField
            name="decisions" label="DECISIONES" hint={`(una por renglón, hasta ${LIMITS.decisions})`}
            error={errors.decisions} rows={4} full
            value={data.decisionsRaw} onChange={v => change('decisionsRaw', v)}
          />
          <ProjectScreenshots />
        </div>

        <ProjectFormPreview />

        <div className={styles.formActions}>
          <button type="submit" className={shared.btnPrimary} disabled={submitting || uploading}>
            {submitting ? 'Guardando...' : uploading ? 'Subiendo imagen...' : editing ? '↵ Guardar cambios' : '↵ Crear proyecto'}
          </button>
          <button type="button" className={shared.btnGhost} onClick={cancel}>
            Cancelar
          </button>
        </div>
      </form>
    </section>
  );
}
