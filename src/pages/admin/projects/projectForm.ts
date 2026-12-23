// Helpers puros del formulario de proyectos. Sin React, sin JSX: se pueden
// testear en aislamiento y no arrastran el componente al importarlos.
import type { Project, ProjectInput } from '../../../types';

/**
 * Estado del formulario: el input que espera la API más el texto crudo de los
 * campos que se escriben como texto y se guardan como lista. Se guardan los dos
 * porque el crudo es lo que se está tipeando (incluida la coma o el renglón
 * final, que no deben perderse mientras se escribe).
 */
export type ProjectFormData = ProjectInput & { technologiesRaw: string; decisionsRaw: string };

/** Los mismos topes que valida la API. */
export const LIMITS = {
  name: 100, description: 500, imageAlt: 200,
  problem: 600, decisions: 6, decision: 300,
  screenshots: 4, screenshotAlt: 200, caption: 80,
} as const;

export const FORM_HEADING_ID = 'proj-heading';
export const fieldId = (key: string) => `proj-${key}`;

/** Los campos en el orden en que se ven, para saber cuál es el primero con error. */
const FIELD_ORDER = [
  'name', 'url', 'repoUrl', 'description', 'technologies', 'imageUrl', 'imageAlt',
  'problem', 'decisions', 'screenshots',
];

const rootOf = (key: string) => key.split('.')[0];

/**
 * Los errores de la API vienen con la ruta del dato (`decisions.1`). Las listas
 * que se escriben en un solo campo comparten su error; el de una captura es de
 * uno de sus campos. Lo que no tiene campo va al aviso general.
 */
export function placeErrors(fields: Record<string, string>): Record<string, string> {
  const placed: Record<string, string> = {};
  for (const [path, message] of Object.entries(fields)) {
    const root = rootOf(path);
    const key = !FIELD_ORDER.includes(root) ? 'form'
      : /^screenshots\.\d+\.(alt|caption)$/.test(path) ? path
      : root;
    placed[key] ??= message;
  }
  return placed;
}

export function firstInvalidField(errors: Record<string, string>): string | null {
  const order = (key: string) => FIELD_ORDER.indexOf(rootOf(key));
  const keys = Object.keys(errors).filter(key => order(key) >= 0);
  // `sort` es estable: entre capturas queda el orden en que se validaron.
  return keys.sort((a, b) => order(a) - order(b))[0] ?? null;
}

/** «React, react, Node» → React y Node: gana la primera forma de escribirla. */
export function parseTechnologies(raw: string): string[] {
  const seen = new Set<string>();
  return raw.split(',').map(t => t.trim()).filter(t => {
    const key = t.toLowerCase();
    if (!t || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const parseDecisions = (raw: string): string[] =>
  raw.split('\n').map(line => line.trim()).filter(Boolean);

/**
 * Las dos fábricas declaran las claves en el mismo orden por legibilidad, no
 * por necesidad: `useDirtyForm` serializa ordenando las claves, así que la
 * comparación no depende de eso.
 */
export const emptyForm = (): ProjectFormData => ({
  name: '',
  description: '',
  technologies: [],
  url: '',
  repoUrl: '',
  imageUrl: '',
  imageAlt: '',
  problem: '',
  decisions: [],
  screenshots: [],
  technologiesRaw: '',
  decisionsRaw: '',
});

export const formFromProject = (project: Project): ProjectFormData => ({
  name: project.name,
  description: project.description,
  technologies: project.technologies,
  url: project.url,
  repoUrl: project.repoUrl,
  imageUrl: project.imageUrl,
  imageAlt: project.imageAlt,
  problem: project.problem ?? '',
  decisions: project.decisions ?? [],
  screenshots: project.screenshots ?? [],
  technologiesRaw: project.technologies.join(', '),
  decisionsRaw: (project.decisions ?? []).join('\n'),
});

/** Descarta el texto crudo, que es estado de UI y no viaja a la API. */
export const toInput = (data: ProjectFormData): ProjectInput => ({
  name: data.name.trim(),
  description: data.description.trim(),
  technologies: data.technologies,
  url: data.url.trim(),
  repoUrl: data.repoUrl.trim(),
  imageUrl: data.imageUrl.trim(),
  imageAlt: data.imageAlt.trim(),
  problem: data.problem.trim(),
  decisions: data.decisions,
  screenshots: data.screenshots.map(s => ({ ...s, alt: s.alt.trim(), caption: s.caption.trim() })),
});

function isHttpUrl(value: string): boolean {
  try {
    return /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
}

const tooLong = (limit: number) => `Puede tener hasta ${limit} caracteres`;

export function validateForm(data: ProjectInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!data.name) errors.name = 'El nombre es requerido';
  else if (data.name.length > LIMITS.name) errors.name = tooLong(LIMITS.name);
  if (!isHttpUrl(data.url)) errors.url = 'La URL debe ser válida';
  if (data.repoUrl && !isHttpUrl(data.repoUrl)) errors.repoUrl = 'La URL debe ser válida';
  if (!data.description) errors.description = 'La descripción es requerida';
  else if (data.description.length > LIMITS.description) errors.description = tooLong(LIMITS.description);
  if (!data.technologies.length) errors.technologies = 'Al menos una tecnología es requerida';
  if (data.imageAlt.length > LIMITS.imageAlt) errors.imageAlt = tooLong(LIMITS.imageAlt);
  if (data.problem.length > LIMITS.problem) errors.problem = tooLong(LIMITS.problem);
  if (data.decisions.length > LIMITS.decisions) errors.decisions = `Hasta ${LIMITS.decisions} decisiones, una por renglón`;
  else if (data.decisions.some(d => d.length > LIMITS.decision)) errors.decisions = `Cada decisión puede tener hasta ${LIMITS.decision} caracteres`;
  data.screenshots.forEach((shot, i) => {
    if (!shot.alt) errors[`screenshots.${i}.alt`] = 'Describí la captura';
    else if (shot.alt.length > LIMITS.screenshotAlt) errors[`screenshots.${i}.alt`] = tooLong(LIMITS.screenshotAlt);
    if (shot.caption.length > LIMITS.caption) errors[`screenshots.${i}.caption`] = tooLong(LIMITS.caption);
  });
  return errors;
}
