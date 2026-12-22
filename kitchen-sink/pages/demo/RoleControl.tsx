import { Button, DropdownMenu, Select } from '@ds';
import { ROLES, type Role } from './roles';

interface RoleControlProps {
  role: Role;
  onRole: (role: Role) => void;
}

/** Vista previa por rol, en la cabecera de las fichas. */
export function RoleSelect({ role, onRole }: RoleControlProps) {
  return <Select aria-label="Ver como" size="sm" fieldClassName="co-demo-role" value={role} onValueChange={(v) => onRole(v as Role)} options={ROLES.map((r) => ({ value: r, label: `Ver como ${r}` }))} />;
}

/** Recordatorio en la WorkspaceBar cuando el rol recorta lo que se ve. */
export function RoleNotice({ role, onRole }: RoleControlProps) {
  return (
    <DropdownMenu
      label="Ver como"
      align="end"
      trigger={
        <Button variant="ghost" size="sm" icon="eye" className="co-demo-workspace__notice co-demo-iconize">
          {role}
        </Button>
      }
      items={ROLES.map((r) => ({ type: 'checkbox' as const, label: r, checked: r === role, onCheckedChange: () => onRole(r) }))}
    />
  );
}
