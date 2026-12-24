import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteCv, getCvHistory, publishCv, uploadCv, type Cv } from '../../../api/cv';

/** Hay un solo publicado: el que llega marcado se lo saca al resto. */
const withCurrent = (cvs: Cv[], current: Cv) =>
  cvs.map(cv => (cv.id === current.id ? current : { ...cv, isCurrent: false }));

export function useCvHistory() {
  const [cvs, setCvs] = useState<Cv[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef<AbortController>(null);

  /** Vuelve a pedir la lista y descarta la que estuviera en camino. */
  const reload = useCallback(() => {
    latest.current?.abort();
    const { signal } = (latest.current = new AbortController());
    const unlessStale = <T,>(show: (value: T) => void) => (value: T) => {
      if (signal.aborted) return;
      show(value);
      setLoading(false);
    };
    return getCvHistory(signal).then(
      unlessStale(list => { setCvs(list); setError(null); }),
      unlessStale((err: Error) => setError(err.message)),
    );
  }, []);

  useEffect(() => {
    void reload();
    return () => latest.current?.abort();
  }, [reload]);

  // Cada cambio se ve enseguida y además se vuelve a pedir la lista: la que hay
  // en pantalla pudo quedar vieja, o no haber cargado nunca.
  const upload = async (file: File) => {
    const created = await uploadCv(file);
    setCvs(prev => [created, ...withCurrent(prev, created).filter(cv => cv.id !== created.id)]);
    void reload();
    return created;
  };

  const publish = async (id: string) => {
    const current = await publishCv(id);
    setCvs(prev => withCurrent(prev, current));
    void reload();
  };

  const remove = async (id: string) => {
    await deleteCv(id);
    setCvs(prev => prev.filter(cv => cv.id !== id));
    void reload();
  };

  return { cvs, loading, error, reload, upload, publish, remove };
}
