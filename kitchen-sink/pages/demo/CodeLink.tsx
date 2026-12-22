import type { MouseEvent, ReactNode } from 'react';

/** Código de documento clicable: azul acero, Chakra Petch y nunca partido en dos líneas. */
export function CodeLink({ children, onOpen }: { children: ReactNode; onOpen: () => void }) {
  return (
    <a
      href="#abrir"
      className="co-demo-code"
      onClick={(e: MouseEvent) => {
        e.preventDefault();
        onOpen();
      }}
    >
      {children}
    </a>
  );
}
