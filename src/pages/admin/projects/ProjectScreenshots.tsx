import { resolveAssetUrl } from '../../../api/client';
import type { Screenshot } from '../../../types';
import { ProjectField } from './ProjectField';
import { fieldId, LIMITS } from './projectForm';
import { useProjectsPage } from './projectsContext';
import { SCREENSHOTS_GROUP_ID } from './useProjectForm';
import shared from '../admin.module.css';
import styles from './projects.module.css';

/** Capturas del detalle: se suben, se describen y se quitan. */
export function ProjectScreenshots() {
  const { form } = useProjectsPage();
  const { data, errors, submitting, uploading } = form;
  const groupError = errors.screenshots;

  return (
    <fieldset
      id={SCREENSHOTS_GROUP_ID}
      tabIndex={-1}
      className={`${styles.shots} ${styles.formGridFull}`}
      aria-describedby={groupError ? `${fieldId('screenshots')}-error` : undefined}
    >
      <legend>
        CAPTURAS <span className={styles.fieldHint}>(hasta {LIMITS.screenshots}; se ven al desplegar el proyecto)</span>
      </legend>

      {data.screenshots.map((shot, i) => {
        const key = (field: keyof Screenshot) => `screenshots.${i}.${field}`;
        return (
          <div key={shot.url} className={styles.shot} role="group" aria-label={`Captura ${i + 1}`}>
            <img src={resolveAssetUrl(shot.url)} alt="" className={styles.shotThumb} />
            <div className={styles.shotFields}>
              <ProjectField
                name={key('alt')}
                label="QUÉ SE VE *"
                error={errors[key('alt')]}
                value={shot.alt}
                onChange={alt => form.changeScreenshot(i, { alt })}
              />
              <ProjectField
                name={key('caption')}
                label="PIE"
                error={errors[key('caption')]}
                value={shot.caption}
                onChange={caption => form.changeScreenshot(i, { caption })}
              />
              <div className={styles.field}>
                <label htmlFor={fieldId(key('kind'))}>TIPO</label>
                <select
                  id={fieldId(key('kind'))}
                  value={shot.kind}
                  onChange={e => form.changeScreenshot(i, { kind: e.target.value as Screenshot['kind'] })}
                >
                  <option value="desktop">Escritorio</option>
                  <option value="phone">Teléfono</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              className={shared.btnDanger}
              aria-label={`Quitar captura ${i + 1}`}
              onClick={() => form.removeScreenshot(i)}
            >
              Quitar
            </button>
          </div>
        );
      })}

      {data.screenshots.length < LIMITS.screenshots && (
        <div className={styles.field}>
          <label htmlFor={fieldId('screenshots')}>
            SUBIR CAPTURA <span className={styles.fieldHint}>(PNG/JPG/WEBP/GIF, máx 5MB)</span>
          </label>
          <input
            id={fieldId('screenshots')}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={form.uploadScreenshot}
            disabled={uploading || submitting}
            aria-describedby={groupError ? `${fieldId('screenshots')}-error` : undefined}
          />
        </div>
      )}
      {groupError && (
        <span id={`${fieldId('screenshots')}-error`} className={styles.fieldErr}>{groupError}</span>
      )}
    </fieldset>
  );
}
