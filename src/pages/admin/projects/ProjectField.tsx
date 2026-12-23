import type { InputHTMLAttributes, ReactNode } from 'react';
import { fieldId } from './projectForm';
import styles from './projects.module.css';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'name'> {
  /** Clave del campo; es la misma con la que llega su error. */
  name: string;
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  /** Con renglones es un `textarea`. */
  rows?: number;
  full?: boolean;
  /** Lo que va entre el campo y su error. */
  children?: ReactNode;
}

/** Campo de texto del formulario, con su etiqueta y su error asociados. */
export function ProjectField({ name, label, hint, error, value, onChange, rows, full, children, ...input }: Props) {
  const id = fieldId(name);
  const shared = {
    id,
    value,
    className: error ? styles.inputErr : '',
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };

  return (
    <div className={`${styles.field} ${full ? styles.formGridFull : ''}`}>
      <label htmlFor={id}>
        {label}{hint && <> <span className={styles.fieldHint}>{hint}</span></>}
      </label>
      {rows ? <textarea {...shared} rows={rows} /> : <input {...input} {...shared} />}
      {children}
      {error && <span id={`${id}-error`} className={styles.fieldErr}>{error}</span>}
    </div>
  );
}
