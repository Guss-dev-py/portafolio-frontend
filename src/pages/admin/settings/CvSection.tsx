import { useRef, useState, type ChangeEvent } from 'react';
import { downloadCv, PUBLIC_CV_URL, type Cv } from '../../../api/cv';
import { ApiError } from '../../../api/client';
import { ConfirmDialog } from '../../../components/ConfirmDialog/ConfirmDialog';
import { useToast } from '../../../components/Toast/toastContext';
import { useFocusRequest } from '../../../hooks/useFocusRequest';
import { formatDate } from '../../../utils/date';
import { useCvHistory } from './useCvHistory';
import admin from '../admin.module.css';
import page from '../SettingsPage.module.css';
import styles from './CvSection.module.css';

const MAX_BYTES = 5 * 1024 * 1024;
const UPLOAD_ID = 'cv-upload';
const VIEW_ID = 'cv-view';

function formatSize(bytes: number): string {
  const kb = bytes / 1024;
  const [value, unit] = kb < 1024 ? [Math.max(1, Math.round(kb)), 'KB'] : [kb / 1024, 'MB'];
  return `${value.toLocaleString('es-AR', { maximumFractionDigits: 1 })} ${unit}`;
}

function save(blob: Blob, filename: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Safari lee el archivo después de volver del click.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

const deleteId = (cv: Cv) => `cv-delete-${cv.id}`;

type Task = 'upload' | 'change' | 'download';

/** El servidor pudo haber hecho el cambio aunque la respuesta no llegara. */
const isUnconfirmed = (task: Task, err: unknown) =>
  task !== 'download' && err instanceof ApiError && (err.status === 0 || err.status >= 502);

export function CvSection() {
  const { cvs, loading, error, reload, upload, publish, remove } = useCvHistory();
  const [busy, setBusy] = useState<Task | null>(null);
  const [pending, setPending] = useState<Cv | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const focusOn = useFocusRequest();

  /** Un pedido a la vez. Si sale bien el foco va a `next`: el botón tocado puede haberse ido. */
  const run = async (
    task: Task, failure: string, action: () => Promise<void>, buttonId: string, next = buttonId,
  ) => {
    setBusy(task);
    let target = next;
    try {
      await action();
    } catch (err) {
      target = buttonId;
      toast(isUnconfirmed(task, err)
        ? {
          title: 'No llegó la respuesta',
          msg: 'Puede que el cambio haya quedado hecho. Fijate en el historial antes de repetirlo.',
          variant: 'danger',
        }
        : { title: failure, msg: err instanceof Error ? err.message : 'Probá de nuevo.', variant: 'danger' });
      // La lista de esta pantalla puede ser vieja, y el botón tocado ya no estar.
      await reload();
    } finally {
      setBusy(null);
      focusOn([target, UPLOAD_ID]);
    }
  };

  const pickFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Vaciarlo deja elegir el mismo archivo de nuevo.
    e.target.value = '';
    if (!file) return;
    const problem =
      file.type !== 'application/pdf' ? 'Tiene que ser un PDF.'
      : file.size > MAX_BYTES ? 'Pesa más de 5 MB. Exportalo más liviano.'
      : null;
    if (problem) {
      toast({ title: 'No se subió el CV', msg: problem, variant: 'danger' });
      return;
    }
    void run('upload', 'No se subió el CV', async () => {
      const created = await upload(file);
      toast({ title: 'CV publicado', msg: created.filename, variant: 'ok' });
    }, UPLOAD_ID);
  };

  const publishOne = (cv: Cv, buttonId: string) => run('change', 'No se publicó el CV', async () => {
    await publish(cv.id);
    toast({ title: 'CV publicado', msg: cv.filename, variant: 'ok' });
  }, buttonId, VIEW_ID);

  const download = (cv: Cv, buttonId: string) => run('download', 'No se descargó el CV', async () => {
    save(await downloadCv(cv.id), cv.filename);
  }, buttonId);

  const removePending = async () => {
    if (!pending) return;
    await run('change', 'No se eliminó el CV', async () => {
      await remove(pending.id);
      toast({ title: 'CV eliminado', msg: pending.filename, variant: 'ok' });
    }, deleteId(pending), UPLOAD_ID);
    setPending(null);
  };

  return (
    <section className={page.section} aria-labelledby="cv-title">
      <div className={page.sectionHead}>
        <h2 id="cv-title" className={page.sectionTitle}>cv</h2>
        <span className={page.sectionHint}>
          El que subas reemplaza al publicado en el momento. Los anteriores quedan guardados acá.
        </span>
      </div>

      <input ref={picker} type="file" accept="application/pdf,.pdf" onChange={pickFile} hidden />
      <button
        id={UPLOAD_ID}
        type="button"
        className={admin.btnPrimary}
        onClick={() => picker.current?.click()}
        disabled={busy !== null}
      >
        {busy === 'upload' ? 'Subiendo…' : 'Subir un CV'}
      </button>
      <span className={styles.limits}>PDF de hasta 5 MB</span>

      {loading && <p className={page.loadingMsg}>Cargando historial...</p>}

      {error && (
        <div className={styles.loadError}>
          <p className={page.errorMsg} role="alert">No se pudo cargar el historial: {error}</p>
          <button type="button" className={admin.btnGhost} onClick={reload} disabled={busy !== null}>Reintentar</button>
        </div>
      )}

      {!loading && !error && cvs.length === 0 && (
        <p className={styles.empty}>
          Todavía no subiste ninguno. En el sitio se ve el{' '}
          <a href={PUBLIC_CV_URL} target="_blank" rel="noopener noreferrer">CV original</a>.
        </p>
      )}

      {cvs.length > 0 && (
        <ul className={styles.list} aria-label="Historial de CV">
          {cvs.map(cv => {
            const date = formatDate(cv.createdAt);
            // Los nombres se repiten de un CV a otro; la fecha los distingue.
            const which = `${cv.filename}, subido el ${date}`;
            const publishId = `cv-publish-${cv.id}`;
            const downloadId = `cv-download-${cv.id}`;
            return (
              <li key={cv.id} className={`${styles.item} ${cv.isCurrent ? styles.current : ''}`}>
                <div className={styles.top}>
                  <span className={styles.name}>{cv.filename}</span>
                  {cv.isCurrent && <span className={page.activeBadge}>● PUBLICADO</span>}
                </div>
                <p className={styles.meta}>{date} · {formatSize(cv.sizeBytes)}</p>
                <div className={styles.actions}>
                  {cv.isCurrent ? (
                    <a
                      id={VIEW_ID}
                      className={admin.btnGhost}
                      href={PUBLIC_CV_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Ver en el sitio
                    </a>
                  ) : (
                    <button
                      id={publishId}
                      type="button"
                      className={admin.btnGhost}
                      onClick={() => publishOne(cv, publishId)}
                      disabled={busy !== null}
                      aria-label={`Publicar ${which}`}
                    >
                      Publicar
                    </button>
                  )}
                  <button
                    id={downloadId}
                    type="button"
                    className={admin.btnGhost}
                    onClick={() => download(cv, downloadId)}
                    disabled={busy !== null}
                    aria-label={`Descargar ${which}`}
                  >
                    Descargar
                  </button>
                  {!cv.isCurrent && (
                    <button
                      id={deleteId(cv)}
                      type="button"
                      className={admin.btnDanger}
                      onClick={() => setPending(cv)}
                      disabled={busy !== null}
                      aria-label={`Eliminar ${which}`}
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={!!pending}
        title="Eliminar CV"
        body={
          <>
            ¿Eliminar <strong>{pending?.filename}</strong>, subido el{' '}
            <span className={styles.date}>{pending && formatDate(pending.createdAt)}</span>? Esta acción no se puede deshacer.
          </>
        }
        confirmLabel="Eliminar"
        onConfirm={removePending}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}
