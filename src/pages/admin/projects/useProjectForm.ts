import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { Project, ProjectInput } from '../../../types';
import type { AdminContextValue } from '../adminContext';
import { uploadImage } from '../../../api/projects';
import { useDirtyForm } from '../../../hooks/useDirtyForm';
import { useToast } from '../../../components/Toast/toastContext';
import {
  emptyForm, formFromProject, toInput, validateForm, type ProjectFormData,
} from './projectForm';
import { clearDraft, readDraft, saveDraft } from './projectDraft';

type ProjectsApi = AdminContextValue['projectsApi'];

interface Options {
  addProject: ProjectsApi['addProject'];
  editProject: ProjectsApi['editProject'];
}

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
  const { snapshot, isDirty } = useDirtyForm(() => initialData(draft?.editing ?? null));

  /** Cambia cada vez que el formulario pasa a ser otro: las respuestas que
      llegan tarde comparan contra esto antes de tocar nada. */
  const session = useRef(0);

  useEffect(() => {
    if (open && isDirty(data)) saveDraft({ editing, data });
    else clearDraft();
  }, [open, editing, data, isDirty]);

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
  }, [snapshot]);

  const close = useCallback(() => {
    session.current += 1;
    setOpen(false);
    setEditing(null);
    setErrors({});
    setRestored(false);
    setSubmitting(false);
    setUploading(false);
    setOnDiscard(null);
  }, []);

  // Por ref para que `openCreate` y `openEdit` no cambien en cada tecla: el
  // layout registra la primera como handler de [n].
  const current = useRef({ open, editing, data });
  useEffect(() => { current.current = { open, editing, data }; });

  const guard = useCallback((action: () => void) => {
    if (current.current.open && isDirty(current.current.data)) setOnDiscard({ run: action });
    else action();
  }, [isDirty]);

  const openCreate = useCallback(() => guard(() => load(null)), [guard, load]);

  const openEdit = useCallback((project: Project) => {
    if (current.current.open && current.current.editing?.id === project.id) return;
    guard(() => load(project));
  }, [guard, load]);

  const cancel = useCallback(() => guard(close), [guard, close]);

  const closeIfEditing = useCallback((id: string) => {
    if (current.current.editing?.id === id) close();
  }, [close]);

  const change = useCallback((field: keyof ProjectInput | 'technologiesRaw', value: string) => {
    if (field === 'technologiesRaw') {
      const techs = value.split(',').map(t => t.trim()).filter(Boolean);
      setData(prev => ({ ...prev, technologiesRaw: value, technologies: techs }));
    } else {
      setData(prev => ({ ...prev, [field]: value }));
    }
  }, []);

  const submit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    const input = toInput(data);
    const errs = validateForm(input);
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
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
      saveDraft({ editing, data });
      setErrors({ form: reason });
      setSubmitting(false);
    }
  }, [data, editing, addProject, editProject, close, toast]);

  const uploadFile = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const mine = session.current;
    setUploading(true);
    try {
      // El nombre que ya tipeó el admin viaja con la subida para que el archivo
      // quede con un nombre descriptivo y no `imagen-<random>.webp`.
      const { url } = await uploadImage(file, data.name);
      if (session.current !== mine) return;
      setData(prev => ({ ...prev, imageUrl: url }));
      toast({ title: 'Imagen subida', msg: file.name, variant: 'ok' });
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'No se pudo subir la imagen';
      toast({ title: 'No se pudo subir la imagen', msg: reason, variant: 'danger' });
    } finally {
      if (session.current === mine) setUploading(false);
      input.value = '';
    }
    // `data.name` y no `data`: la dependencia primitiva evita recrear el
    // callback en cada tecla de cualquier otro campo del formulario.
  }, [toast, data.name]);

  return {
    open, editing, data, errors, submitting, uploading, restored,
    openCreate, openEdit, cancel, closeIfEditing, change, submit, uploadFile,
    confirmDiscard: onDiscard !== null,
    discard: () => onDiscard?.run(),
    dismissDiscard: () => setOnDiscard(null),
  };
}
