import { tieneSuscripcionActiva, type PermisosUser } from './permissions';

/**
 * Servicio de notificaciones por correo electrónico.
 * Solo envía alertas de interacción a usuarios con Plan PRO o Empresarial activo.
 * Si se configura RESEND_API_KEY + EMAIL_FROM en las variables de entorno, envía correo real;
 * de lo contrario registra el evento estructurado para auditoría.
 */
export async function enviarCorreoNotificacion(params: {
  destinatarioEmail: string;
  destinatarioPermisos?: PermisosUser | null;
  forzarEnvio?: boolean;
  asunto: string;
  mensajeHtml: string;
}): Promise<{ enviado: boolean; motivo?: string }> {
  if (
    !params.forzarEnvio &&
    !tieneSuscripcionActiva(params.destinatarioPermisos)
  ) {
    return {
      enviado: false,
      motivo: 'Usuario en Plan Gratuito o vencido (correos bloqueados).',
    };
  }

  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'Semáforo Agrícola VE <no-reply@semaforoagricola.ve>';

  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [params.destinatarioEmail],
          subject: params.asunto,
          html: params.mensajeHtml,
        }),
      });
      if (res.ok) return { enviado: true };
    } catch (err) {
      console.error('Error enviando correo vía Resend:', err);
    }
  }

  console.info(
    `[NOTIFICACION_CORREO] Para: ${params.destinatarioEmail} | Asunto: ${params.asunto}`
  );
  return { enviado: true, motivo: 'logged' };
}
