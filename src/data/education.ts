/**
 * Certificado del ITBA. Lo usan la sección "Sobre mí" y el test que mantiene
 * de acuerdo al JSON-LD de `index.html` (que es estático y no puede importar).
 *
 * Datos tomados del certificado y de su página de verificación en POK.
 */
export interface CertificateImage {
  /** Ruta servida desde `public/`. */
  src: string;
  width: number;
  height: number;
}

export interface Certificate {
  title: string;
  issuer: string;
  scholarship: string;
  hours: number;
  stack: string;
  /** Fecha de emisión, ISO (la pide schema.org). */
  issued: string;
  verifyUrl: string;
  alt: string;
  /** De menor a mayor: las dos primeras son el srcset de la miniatura, la última el certificado completo. */
  images: readonly CertificateImage[];
}

export const itbaCertificate: Certificate = {
  title: 'Certificación Avanzada en Full Stack Developer',
  issuer: 'ITBA · Educación Ejecutiva',
  scholarship: 'Beca Santander Open Academy',
  hours: 306,
  stack: 'MERN',
  issued: '2026-12-10',
  verifyUrl:
    'https://view.pok.tech/social/b7426954-9485-48aa-81a5-b70a97aca58e/7007f0542863aa51f670769eb2815bc0e3315bba921538ffba1abed44c1e5d2aa5756d182a4e7d951f7a7c2257cbb556b701d5321203fd9516caad06be288a58',
  alt: 'Certificado del ITBA: Certificación Avanzada en Full Stack Developer, 306 horas, a nombre de Augusto Freire',
  images: [
    { src: '/certificados/itba-full-stack-developer-2026-240.webp', width: 240, height: 170 },
    { src: '/certificados/itba-full-stack-developer-2026-480.webp', width: 480, height: 339 },
    { src: '/certificados/itba-full-stack-developer-2026-1754.webp', width: 1754, height: 1240 },
  ],
};

/** "2026-12-10" → "10/12/2026", sin pasar por Date (evita el corrimiento de zona horaria). */
export function formatIssued(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
