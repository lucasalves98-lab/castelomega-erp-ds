import { DataViz } from './tokens/DataViz';
import { LegacyBridge } from './tokens/LegacyBridge';
import { RedPolicy } from './tokens/RedPolicy';
import { Semantics } from './tokens/Semantics';
import { Shape } from './tokens/Shape';
import { Surfaces } from './tokens/Surfaces';
import { Typography } from './tokens/Typography';

export const TOKENS_SECTIONS = [
  { id: 'superficies', label: 'Superficies' },
  { id: 'rojo', label: 'Política del rojo' },
  { id: 'semanticos', label: 'Estados semánticos' },
  { id: 'enlaces', label: 'Enlaces' },
  { id: 'dataviz', label: 'Data Viz' },
  { id: 'tipografia', label: 'Tipografía' },
  { id: 'radios', label: 'Micro-radios' },
  { id: 'elevacion', label: 'Elevación' },
  { id: 'densidad', label: 'Densidad' },
  { id: 'legacy', label: 'Puente legacy' },
] as const;

/** Galería de tokens de Fase 1. `revision` cambia con tema y densidad. */
export function TokensGallery({ revision }: { revision: string }) {
  return (
    <>
      <header className="co-ks-pagehead">
        <h1 className="co-ks-pagehead__title">Tokens · Grafito Técnico</h1>
        <p className="co-ks-pagehead__text">
          Fase 1 del Design System v2: primitivas OKLCH, tokens semánticos en paridad claro/oscuro, Data Viz validada para daltonismo y puente
          1:1 con las variables de v1.
        </p>
      </header>
      <div className="co-ks-stack">
        <Surfaces revision={revision} />
        <RedPolicy revision={revision} />
        <Semantics revision={revision} />
        <DataViz revision={revision} />
        <Typography />
        <Shape revision={revision} />
        <LegacyBridge revision={revision} />
      </div>
    </>
  );
}
