import { Icon } from '@ds';

/** Enlace a la ficha de un registro (cliente, material): azul acero y «abrir aparte» discreto al pasar el ratón. */
export function RecordLink({ children, hint, mono = false, onOpen }: { children: string; hint: string; mono?: boolean; onOpen: () => void }) {
  return (
    <a
      href="#abrir"
      className={mono ? 'co-demo-record-link co-mono' : 'co-demo-record-link'}
      title={hint}
      onClick={(e) => {
        e.preventDefault();
        onOpen();
      }}
    >
      {children}
      <Icon name="external-link" size={12} />
    </a>
  );
}
