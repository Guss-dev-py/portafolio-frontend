import type { Project } from '../../../types';

const isRepo = (url: string) => /^https?:\/\/(www\.)?(github|gitlab)\.com\//.test(url);

/** Los enlaces de un proyecto: hay proyectos cuya dirección ya es el repositorio. */
export function projectLinks({ url, repoUrl }: Project): { label: string; href: string }[] {
  const site = url !== repoUrl && !isRepo(url) ? url : '';
  const code = repoUrl || (isRepo(url) ? url : '');
  return [
    ...(site ? [{ label: 'Ver el sitio', href: site }] : []),
    ...(code ? [{ label: 'Ver el código', href: code }] : []),
  ];
}

export function hasDetail({ problem, decisions, screenshots }: Project): boolean {
  return Boolean(problem || decisions?.length || screenshots?.length);
}
