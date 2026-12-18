import { useEffect, useId, useRef } from 'react';

/**
 * Pila de capas modales (Dialog, Drawer, CommandPalette).
 *
 * Base UI resuelve el anidamiento cuando un Dialog se renderiza dentro de
 * otro, pero el ERP abre diálogos hermanos (un Dialog desde una página con un
 * Drawer abierto, pestañas con keep-alive…). Esta pila global garantiza que
 * `Escape` cierre solo la capa superior activa, venga de donde venga el
 * portal (CLAUDE.md §4.2).
 */
const stack: string[] = [];

export function pushLayer(id: string): void {
  const i = stack.indexOf(id);
  if (i !== -1) stack.splice(i, 1);
  stack.push(id);
}

export function removeLayer(id: string): void {
  const i = stack.indexOf(id);
  if (i !== -1) stack.splice(i, 1);
}

export function isTopLayer(id: string): boolean {
  return stack.length > 0 && stack[stack.length - 1] === id;
}

/** Instantánea de la pila (para tests y depuración). */
export function layerStack(): readonly string[] {
  return [...stack];
}

/**
 * Registra la capa mientras está abierta y activa. Devuelve un id estable y
 * una función que dice si esta capa es la superior en este momento.
 *
 * El registro se hace en el render (no en un efecto) cuando la capa pasa a
 * abierta, para que el orden de la pila coincida con el orden de apertura
 * aunque los efectos de hijos se ejecuten antes que los del padre.
 */
export function useLayer(open: boolean): { id: string; isTop: () => boolean } {
  const id = `co-layer-${useId()}`;
  const wasOpen = useRef(false);
  if (open && !wasOpen.current) pushLayer(id);
  if (!open && wasOpen.current) removeLayer(id);
  wasOpen.current = open;
  useEffect(() => {
    // Sin reordenar: el efecto de un hijo corre antes que el del padre.
    if (open && !stack.includes(id)) stack.push(id);
    if (!open) removeLayer(id);
    return () => removeLayer(id);
  }, [open, id]);
  return { id, isTop: () => isTopLayer(id) };
}
