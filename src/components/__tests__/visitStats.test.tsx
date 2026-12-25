/** Las visitas se cuentan solo en el sitio publicado y nunca en el panel. */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';

const site = vi.hoisted(() => ({ SITE_URL: '' }));
vi.mock('../../config/site', () => site);

import { ADMIN_ROUTES } from '../../config/adminRoutes';
import { VisitStats } from '../VisitStats/VisitStats';
import { skipAdmin } from '../VisitStats/skipAdmin';

const scripts = () => [...document.head.querySelectorAll('script')].map(s => s.src);
const view = (path: string) => ({ type: 'pageview' as const, url: `https://sitio.test${path}` });

describe('estadísticas de visitas', () => {
  beforeEach(() => { document.head.innerHTML = ''; });

  it('en el dominio publicado carga un solo script', () => {
    site.SITE_URL = window.location.origin;
    render(<VisitStats />);
    expect(scripts()).toHaveLength(1);
  });

  it('en cualquier otro dominio no carga nada', () => {
    site.SITE_URL = 'https://otro.test';
    render(<VisitStats />);
    expect(scripts()).toEqual([]);
  });

  it.each(ADMIN_ROUTES)('no cuenta %s', (path) => {
    expect(skipAdmin(view(path))).toBeNull();
  });

  it.each(['/', '/?utm_source=linkedin', '/#proyectos', '/administracion'])('cuenta %s', (path) => {
    expect(skipAdmin(view(path))).toEqual(view(path));
  });
});
