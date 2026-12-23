import { useState, useEffect, useCallback, useRef } from 'react';
import type { Project, ProjectInput } from '../types';
import { getProjects, createProject, updateProject, deleteProject, reorderProjects } from '../api/projects';

/** Los que no están en `ids` quedan al final, en el orden que tenían. */
function sortByIds(projects: Project[], ids: string[]): Project[] {
  const byId = new Map(projects.map((p) => [p.id, p]));
  const sorted = ids.flatMap((id) => byId.get(id) ?? []);
  const listed = new Set(ids);
  return [...sorted, ...projects.filter((p) => !listed.has(p.id))];
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const refetch = useCallback(() => {
    setError(null);
    setLoading(true);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getProjects(controller.signal)
      .then(setProjects)
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  const addProject = async (data: ProjectInput) => {
    const created = await createProject(data);
    setProjects((prev) => [created, ...prev]);
    return created;
  };

  const editProject = async (id: string, data: ProjectInput) => {
    const updated = await updateProject(id, data);
    setProjects((prev) => prev.map((p) => (p.id === id ? updated : p)));
    return updated;
  };

  const removeProject = async (id: string) => {
    await deleteProject(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  // Los cambios de orden salen de a uno: en paralelo, el servidor podía
  // quedarse con el anterior si llegaba último.
  const lastReorder = useRef<Promise<unknown>>(Promise.resolve());

  const reorder = async (ids: string[]) => {
    const previous = projects;
    setProjects((prev) => sortByIds(prev, ids));
    const mine = lastReorder.current.then(() => reorderProjects(ids));
    const settled = mine.catch(() => {});
    lastReorder.current = settled;
    try {
      await mine;
    } catch (e) {
      // Si hay otro cambio en la cola, ese define el orden final.
      if (lastReorder.current === settled) {
        setProjects(await getProjects().catch(() => previous));
      }
      throw e;
    }
  };

  return { projects, loading, error, refetch, addProject, editProject, removeProject, reorder };
}
