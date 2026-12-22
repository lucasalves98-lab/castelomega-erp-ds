/** Roles de vista previa y lo que cada uno puede ver o tocar en las fichas. */
export const ROLES = ['Dirección', 'Admin SAT', 'Comercial', 'Técnico Taller'] as const;
export type Role = (typeof ROLES)[number];

export type Permission =
  /** Importes, márgenes, costes, crédito y pestañas económicas. */
  | 'finance'
  /** Clasificación, perfil, plantas y logística del cliente. */
  | 'edit:commercial'
  /** Identidad fiscal y semáforo de crédito. */
  | 'edit:fiscal'
  /** Alta de contactos y fijado, edición y borrado de notas. */
  | 'edit:relations';

const GRANTS: Record<Role, readonly Permission[]> = {
  Dirección: ['finance', 'edit:commercial', 'edit:fiscal', 'edit:relations'],
  'Admin SAT': ['finance', 'edit:commercial', 'edit:fiscal', 'edit:relations'],
  Comercial: ['finance', 'edit:commercial', 'edit:relations'],
  'Técnico Taller': [],
};

export const can = (role: Role, permission: Permission): boolean => GRANTS[role].includes(permission);
