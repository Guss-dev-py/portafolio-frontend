/** `ls stack/` agrupa por carpeta: en columnas de espacios se desarmaba en el teléfono. */

import { it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../../../../motion/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
import { WorkStatusContext } from '../../../../hooks/workStatusContext';
import { HeroSection } from '../HeroSection';

it.each([
  ['frontend/', ['react', 'typescript', 'vite']],
  ['backend/', ['node', 'express', 'python']],
  ['data/', ['postgres', 'zod']],
  ['devops/', ['docker', 'nginx', 'linux']],
])('%s lleva lo suyo', (folder, items) => {
  render(<WorkStatusContext value={{ status: 'open', loading: false }}><HeroSection /></WorkStatusContext>);
  const group = screen.getByText(folder).parentElement!;
  expect([...group.querySelectorAll('li')].map(li => li.textContent)).toEqual(items);
});
