// Copia del formulario de proyecto mientras tiene cambios sin guardar. Va en
// sessionStorage: dura lo que la pestaña y no se cruza con otra.
import type { Project } from '../../../types';
import { emptyForm, type ProjectFormData } from './projectForm';

const KEY = 'admin:project-draft';

export interface ProjectDraft {
  /** El proyecto que se estaba editando, o null si era uno nuevo. */
  editing: Project | null;
  data: ProjectFormData;
}

export function readDraft(): ProjectDraft | null {
  try {
    const draft = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as ProjectDraft | null;
    if (!draft || typeof draft.data?.name !== 'string' || !Array.isArray(draft.data.technologies)) return null;
    // Los campos que se agreguen al formulario después no están en un borrador viejo.
    return { editing: draft.editing ?? null, data: { ...emptyForm(), ...draft.data } };
  } catch {
    return null;
  }
}

export function saveDraft(draft: ProjectDraft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch { /* almacenamiento no disponible */ }
}

export function clearDraft(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch { /* almacenamiento no disponible */ }
}
