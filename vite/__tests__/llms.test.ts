import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const llms = fs.readFileSync(path.resolve(__dirname, '../../seo/llms.txt'), 'utf8');

describe('seo/llms.txt', () => {
  it('el portfolio enlaza a los dos repos vigentes y no al monorepo archivado', () => {
    expect(llms).not.toMatch(/github\.com\/Guss-dev-py\/portafolio\)/);
    expect(llms).toContain('https://github.com/Guss-dev-py/portafolio-frontend');
    expect(llms).toContain('https://github.com/Guss-dev-py/portafolio-backend');
  });

  it('nombra los cuatro proyectos y la dirección vigente de LV Nutrition', () => {
    for (const name of ['Gastos Familiares', 'LV Nutrition', 'Mueblería Hermanos Jota', 'Portafolio']) {
      expect(llms).toMatch(new RegExp(`^- \\[?${name}`, 'm'));
    }
    expect(llms).toContain('https://lv-nutrition-ten.vercel.app');
    expect(llms).not.toContain('lvnutrition.store');
  });
});
