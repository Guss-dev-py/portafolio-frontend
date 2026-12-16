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
});
