import { useCallback, useEffect, useState } from 'react';
import { deleteCv, getCvHistory, publishCv, uploadCv, type Cv } from '../../../api/cv';

/** Hay un solo publicado: el que llega marcado se lo saca al resto. */
const withCurrent = (cvs: Cv[], current: Cv) =>
  cvs.map(cv => (cv.id === current.id ? current : { ...cv, isCurrent: false }));

export function useCvHistory() {
  const [cvs, setCvs] = useState<Cv[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getCvHistory(controller.signal)
      .then(list => {
        if (controller.signal.aborted) return;
        setCvs(list);
        setError(null);
      })
      .catch(e => { if (e.name !== 'AbortError') setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  /** Vuelve a pedir la lista y descarta la que estuviera en camino. */
  const reload = useCallback(() => setAttempt(n => n + 1), []);

  // Cada cambio se ve enseguida y además se vuelve a pedir la lista: la que hay
  // en pantalla pudo quedar vieja, o no haber cargado nunca.
  const upload = async (file: File) => {
    const created = await uploadCv(file);
    setCvs(prev => [created, ...withCurrent(prev, created).filter(cv => cv.id !== created.id)]);
    reload();
    return created;
  };

  const publish = async (id: string) => {
    const current = await publishCv(id);
    setCvs(prev => withCurrent(prev, current));
    reload();
  };

  const remove = async (id: string) => {
    await deleteCv(id);
    setCvs(prev => prev.filter(cv => cv.id !== id));
    reload();
  };

  return { cvs, loading, error, reload, upload, publish, remove };
}
