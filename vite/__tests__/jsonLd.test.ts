/**
 * El JSON-LD del <head> es estático (index.html) y los datos del certificado
 * viven en src/data/education.ts. Este test los mantiene de acuerdo.
 */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fillSiteUrl } from '../siteUrlPlugin';
import { itbaCertificate } from '../../src/data/education';

function personFromIndexHtml() {
  const html = fillSiteUrl(fs.readFileSync(path.resolve(__dirname, '../../index.html'), 'utf8'), 'https://ejemplo.dev');
  const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1];
  const graph = JSON.parse(raw)['@graph'] as Array<Record<string, unknown>>;
  return graph.find((n) => n['@type'] === 'Person')!;
}

describe('JSON-LD de la persona', () => {
  it('declara el certificado del ITBA con los mismos datos que la sección', () => {
    const cred = personFromIndexHtml().hasCredential as Record<string, unknown>;
    expect(cred['@type']).toBe('EducationalOccupationalCredential');
    expect(cred.name).toBe(itbaCertificate.title);
    expect(cred.url).toBe(itbaCertificate.verifyUrl);
    expect(cred.dateCreated).toBe(itbaCertificate.issued);
    expect((cred.recognizedBy as Record<string, unknown>).name).toBe('Instituto Tecnológico de Buenos Aires');
  });
});
