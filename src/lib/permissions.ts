export interface PermisosUser {
  role: string;
  planSuscripcion: string;
  estadoSuscripcion: string;
}

/**
 * Valida si el usuario cuenta con suscripción activa (Plan PRO o Empresarial no vencido)
 * o si es SUPER_ADMIN.
 */
export function tieneSuscripcionActiva(
  user?: PermisosUser | null
): boolean {
  if (!user) return false;
  if (user.role === 'SUPER_ADMIN') return true;
  if (user.planSuscripcion === 'GRATUITO') return false;
  if (user.estadoSuscripcion === 'VENCIDA') return false;
  return (
    user.planSuscripcion === 'PRO_MENSUAL' ||
    user.planSuscripcion === 'EMPRESARIAL'
  );
}

export const PRECIOS_PLANES = {
  GRATUITO: 0,
  PRO_MENSUAL: 19.99,
  EMPRESARIAL: 49.0,
} as const;
