export interface ContactFields {
  name: string;
  email: string;
  message: string;
}

/** Los mismos topes que valida la API. */
export const LIMITS = { name: 100, email: 255, messageMin: 12, message: 2000 } as const;

export const EMPTY_FIELDS: ContactFields = { name: '', email: '', message: '' };

/** En el orden en que se ven: el foco va al primero con error. */
export const FIELD_IDS: [keyof ContactFields, string][] = [
  ['name', 'c-name'], ['email', 'c-email'], ['message', 'c-msg'],
];

export const trimFields = (f: ContactFields): ContactFields => ({
  name: f.name.trim(), email: f.email.trim(), message: f.message.trim(),
});

export function validateContact(f: ContactFields): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!f.name) errors.name = 'Nombre requerido';
  else if (f.name.length > LIMITS.name) errors.name = `Máximo ${LIMITS.name} caracteres`;

  if (!f.email) errors.email = 'Email requerido';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) errors.email = 'Email inválido';
  else if (f.email.length > LIMITS.email) errors.email = `Máximo ${LIMITS.email} caracteres`;

  if (f.message.length < LIMITS.messageMin) errors.message = `Mínimo ${LIMITS.messageMin} caracteres`;
  else if (f.message.length > LIMITS.message) {
    const extra = f.message.length - LIMITS.message;
    errors.message = `Máximo ${LIMITS.message} caracteres: te ${extra === 1 ? 'sobra' : 'sobran'} ${extra}`;
  }
  return errors;
}
