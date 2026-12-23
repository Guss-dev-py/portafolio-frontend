import type { Project } from '../../../types';

const REPO = /^https?:\/\/(?:www\.)?(?:github|gitlab)\.com\/[^/]+\/([^/?#]+)/;
const repoName = (url: string) => REPO.exec(url)?.[1].replace(/\.git$/, '');

/**
 * Los enlaces de un proyecto. La dirección puede ser un sitio o ya el
 * repositorio; si son dos repositorios, cada botón dice cuál es.
 */
export function projectLinks({ url, repoUrl }: Project): { label: string; href: string }[] {
  const urlRepo = repoName(url);
  if (urlRepo && repoUrl && repoUrl !== url) {
    return [
      { label: `Ver ${urlRepo}`, href: url },
      { label: `Ver ${repoName(repoUrl) ?? 'el código'}`, href: repoUrl },
    ];
  }
  if (urlRepo) return [{ label: 'Ver el código', href: url }];
  return [
    { label: 'Ver el sitio', href: url },
    ...(repoUrl ? [{ label: 'Ver el código', href: repoUrl }] : []),
  ];
}

export function hasDetail({ problem, decisions, screenshots }: Project): boolean {
  return Boolean(problem || decisions?.length || screenshots?.length);
}
