import { usePublicWorkStatus } from '../../hooks/workStatusContext';
import { STATUS_LABEL } from '../../data/workStatus';
import styles from './RegBar.module.css';

export function RegBar() {
  const { status } = usePublicWorkStatus();

  return (
    <div className={`${styles.regbar} regbar`}>
      <span className={styles.id}>AF / PORTFOLIO / 2026</span>
      <span className={styles.issue}>VOL.01 · ED. BRUTALIST PAPER · IMPRESO EN BUENOS AIRES, AR</span>
      {/* Sin dato la celda queda vacía en vez de asumir 'open'. El `min-width`
          del CSS reserva el ancho de la etiqueta más larga para que no salte. */}
      <span className={`${styles.status} ${status ? styles[`status_${status}`] : styles.status_loading}`}>
        {status && STATUS_LABEL[status]}
      </span>
      <span className={styles.rates}>EUR / USD / ARS</span>
    </div>
  );
}
