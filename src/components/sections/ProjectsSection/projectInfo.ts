import type { Project } from '../../../types';

const REPO = /^https?:\/\/(?:www\.)?((?:github|gitlab)\.com)\/([^/]+)\/([^/?#]+)/i;

function parseRepo(url: string) {
  const match = REPO.exec(url);
  if (!match) return null;
  const [, host, owner, rawName] = match;
  const name = rawName.replace(/\.git$/, '');
  return { name, fullName: `${owner}/${name}`, id: `${host}/${owner}/${name}`.toLowerCase() };
}

/**
 * Los enlaces de un proyecto. La dirección puede ser un sitio o ya el
 * repositorio; si son dos repositorios, cada botón dice cuál es.
 */
export function projectLinks({ url, repoUrl }: Project): { label: string; href: string }[] {
  const main = parseRepo(url);
  if (!main) {
    return [
      { label: 'Ver el sitio', href: url },
      ...(repoUrl ? [{ label: 'Ver el código', href: repoUrl }] : []),
    ];
  }
  const other = parseRepo(repoUrl);
  if (!repoUrl || other?.id === main.id) return [{ label: 'Ver el código', href: url }];

  const label = other?.name.toLowerCase() === main.name.toLowerCase() ? 'fullName' : 'name';
  return [
    { label: `Ver ${main[label]}`, href: url },
    { label: `Ver ${other?.[label] ?? 'el código'}`, href: repoUrl },
  ];
}

export function hasDetail({ problem, decisions, screenshots }: Project): boolean {
  return Boolean(problem || decisions?.length || screenshots?.length);
}
