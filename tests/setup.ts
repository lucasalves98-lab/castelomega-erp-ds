import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// jsdom no implementa scrollTo y ensucia la salida con un aviso.
vi.stubGlobal('scrollTo', () => undefined);

afterEach(() => {
  cleanup();
});
