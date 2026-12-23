import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { Project, Screenshot } from '../../../types';
import type { AdminContextValue } from '../adminContext';
import { ApiError } from '../../../api/client';
import { uploadImage } from '../../../api/projects';
import { useDirtyForm } from '../../../hooks/useDirtyForm';
import { useFocusRequest } from '../../../hooks/useFocusRequest';
import { useToast } from '../../../components/Toast/toastContext';
import {
  emptyForm, fieldId, firstInvalidField, FORM_HEADING_ID, formFromProject, parseDecisions,
  parseTechnologies, placeErrors, toInput, validateForm, type ProjectFormData,
} from './projectForm';
import { clearDraft, readDraft, saveDraft } from './projectDraft';

type ProjectsApi = AdminContextValue['projectsApi'];

interface Options {
  addProject: ProjectsApi['addProject'];
  editProject: ProjectsApi['editProject'];
}

/** Los campos que se escriben tal cual; las listas y las capturas van aparte. */
type TextField = {
  [K in keyof ProjectFormData]: ProjectFormData[K] extends string ? K : never
}[keyof ProjectFormData];

export const NEW_BUTTON_ID = 'proj-new';
export const SCREENSHOTS_GROUP_ID = 'proj-screenshots-group';
export const FORM_ERROR_ID = 'proj-form-error';
export const editButtonId = (id: string) => `proj-edit-${id}`;

const initialData = (project: Project | null) => (project ? formFromProject(project) : emptyForm());

/**
 * Todo el estado del formulario de alta/edición: datos, errores, subida de
 * imagen y lo que hay sin guardar. La página no ve nada de esto.
 *
 * Lo sin guardar se copia a un borrador, así que salir de la página, recargar
 * o que venza la sesión no lo pierde. Reemplazarlo dentro de la misma página
 * (editar otro, crear uno nuevo, cancelar) pide confirmación.
 */
export function useProjectForm({ addProject, editProject }: Options) {
  const { toast } = useToast();

  const [draft] = useState(readDraft);
  const [open, setOpen] = useState(draft !== null);
  const [editing, setEditing] = useState<Project | null>(draft?.editing ?? null);
  const [data, setData] = useState<ProjectFormData>(() => draft?.data ?? emptyForm());
  const [restored, setRestored] = useState(draft !== null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  /** Lo que se va a hacer si se confirma descartar los cambios. */
  const [onDiscard, setOnDiscard] = useState<{ run: () => void } | null>(null);
  const focusOn = useFocusRequest();
  const { snapshot, isDirty } = useDirtyForm(() => initialData(draft?.editing ?? null));

  /** Cambia cada vez que el formulario pasa a ser otro: las respuestas que
      llegan tarde comparan contra esto antes de tocar nada. */
  const session = useRef(0);

  useEffect(() => {
    if (open && isDirty(data)) saveDraft({ editing, data });
    else clearDraft();
  }, [open, editing, data, isDirty]);

  // Por ref para que `openCreate` y `openEdit` no cambien en cada tecla: el
  // layout registra las dos como handler.
  const current = useRef({ open, editing, data });
  useEffect(() => { current.current = { open, editing, data }; });

  const load = useCallback((project: Project | null) => {
    const initial = initialData(project);
    session.current += 1;
    snapshot(initial);
    setEditing(project);
    setData(initial);
    setErrors({});
    setRestored(false);
    setSubmitting(false);
    setUploading(false);
    setOnDiscard(null);
    setOpen(true);
    // Editar abre arriba de la lista, muchas veces fuera de la vista. Va al
    // título y no al primer campo para no levantar el teclado del teléfono.
    focusOn([project ? FORM_HEADING_ID : fieldId('name')], 'start');
  }, [snapshot, focusOn]);

  const close = useCallback(() => {
    session.current += 1;
    const { editing: closed } = current.current;
    focusOn([...(closed ? [editButtonId(closed.id)] : []), NEW_BUTTON_ID]);
    setOpen(false);
    setEditing(null);
    setErrors({});
    setRestored(false);
    setSubmitting(false);
    setUploading(false);
    setOnDiscard(null);
  }, [focusOn]);

  const guard = useCallback((action: () => void) => {
    if (current.current.open && isDirty(current.current.data)) setOnDiscard({ run: action });
    else action();
  }, [isDirty]);

  const openCreate = useCallback(() => guard(() => load(null)), [guard, load]);

  const openEdit = useCallback((project: Project) => {
    if (current.current.open && current.current.editing?.id === project.id) {
      focusOn([FORM_HEADING_ID], 'start');
      return;
    }
    guard(() => load(project));
  }, [guard, load, focusOn]);

  const cancel = useCallback(() => guard(close), [guard, close]);

  const closeIfEditing = useCallback((id: string) => {
    if (current.current.editing?.id === id) close();
  }, [close]);

  const change = useCallback((field: TextField, value: string) => {
    setData(prev => ({
      ...prev,
      [field]: value,
      ...(field === 'technologiesRaw' && { technologies: parseTechnologies(value) }),
      ...(field === 'decisionsRaw' && { decisions: parseDecisions(value) }),
    }));
  }, []);

  const changeScreenshot = useCallback((index: number, patch: Partial<Screenshot>) => {
    setData(prev => ({
      ...prev,
      screenshots: prev.screenshots.map((shot, i) => (i === index ? { ...shot, ...patch } : shot)),
    }));
  }, []);

  const removeScreenshot = useCallback((index: number) => {
    setData(prev => ({ ...prev, screenshots: prev.screenshots.filter((_, i) => i !== index) }));
    // Los errores van por posición, y las que siguen se corrieron un lugar.
    setErrors(prev => Object.fromEntries(Object.entries(prev).filter(([key]) => !key.startsWith('screenshots'))));
    focusOn([fieldId('screenshots')]);
  }, [focusOn]);

  const showErrors = useCallback((errs: Record<string, string>) => {
    setErrors(errs);
    const first = firstInvalidField(errs);
    // Con el cupo lleno no hay campo para subir otra captura: va al grupo.
    focusOn(first ? [fieldId(first), SCREENSHOTS_GROUP_ID] : [FORM_ERROR_ID], 'center');
  }, [focusOn]);

  const submit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    const input = toInput(data);
    const errs = validateForm(input);
    if (Object.keys(errs).length > 0) { showErrors(errs); return; }
    const mine = session.current;
    setErrors({});
    setSubmitting(true);
    // Antes de la respuesta: si se sale de la página y el guardado termina
    // bien, al volver no tiene que reaparecer un proyecto que ya existe.
    clearDraft();
    try {
      if (editing) {
        await editProject(editing.id, input);
        toast({ title: 'Proyecto actualizado', msg: input.name, variant: 'ok' });
      } else {
        await addProject(input);
        toast({ title: 'Proyecto creado', msg: input.name, variant: 'ok' });
      }
      if (session.current === mine) close();
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Error al guardar';
      if (session.current !== mine) {
        toast({ title: `No se guardó ${input.name}`, msg: reason, variant: 'danger' });
        return;
      }
      if (isDirty(data)) saveDraft({ editing, data });
      const byField = err instanceof ApiError ? placeErrors(err.fields) : {};
      showErrors(Object.keys(byField).length > 0 ? byField : { form: reason });
      setSubmitting(false);
    }
  }, [data, editing, addProject, editProject, close, isDirty, showErrors, toast]);

  const upload = useCallback(async (e: ChangeEvent<HTMLInputElement>, onUploaded: (url: string) => void) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const mine = session.current;
    setUploading(true);
    try {
      // El nombre que ya tipeó el admin viaja con la subida para que el archivo
      // quede con un nombre descriptivo y no `imagen-<random>.webp`.
      const { url } = await uploadImage(file, current.current.data.name);
      if (session.current !== mine) return;
      onUploaded(url);
      toast({ title: 'Imagen subida', msg: file.name, variant: 'ok' });
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'No se pudo subir la imagen';
      toast({ title: 'No se pudo subir la imagen', msg: reason, variant: 'danger' });
    } finally {
      if (session.current === mine) setUploading(false);
      input.value = '';
    }
  }, [toast]);

  const uploadFile = useCallback((e: ChangeEvent<HTMLInputElement>) =>
    upload(e, imageUrl => setData(prev => ({ ...prev, imageUrl }))), [upload]);

  const uploadScreenshot = useCallback((e: ChangeEvent<HTMLInputElement>) =>
    upload(e, url => {
      const index = current.current.data.screenshots.length;
      setData(prev => ({
        ...prev,
        screenshots: [...prev.screenshots, { url, alt: '', caption: '', kind: 'desktop' }],
      }));
      focusOn([fieldId(`screenshots.${index}.alt`)], 'center');
    }), [upload, focusOn]);

  return {
    open, editing, data, errors, submitting, uploading, restored,
    openCreate, openEdit, cancel, closeIfEditing, change, submit, uploadFile,
    changeScreenshot, removeScreenshot, uploadScreenshot,
    confirmDiscard: onDiscard !== null,
    discard: () => onDiscard?.run(),
    dismissDiscard: () => setOnDiscard(null),
  };
}
