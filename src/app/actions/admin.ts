'use server';

import { revalidatePath } from 'next/cache';
import { db, ensureDbReady } from '@/db';
import {
  users,
  rubros,
  siembrasGps,
  publicaciones,
  comentarios,
  calificaciones,
  cuentasBancarias,
  pagosTransferencias,
} from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { PRECIOS_PLANES } from '@/lib/permissions';
import { enviarCorreoNotificacion } from '@/lib/notifications';

async function requireSuperAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'SUPER_ADMIN') {
    throw new Error('Acceso denegado: se requiere perfil SUPER_ADMIN.');
  }
  await ensureDbReady();
  return user;
}

function revalidateAll() {
  revalidatePath('/');
  revalidatePath('/mapa');
  revalidatePath('/semaforo');
  revalidatePath('/admin');
  revalidatePath('/perfil');
}

// --- CONTROL DE SUSCRIPCIONES MENSUALES ---

export async function renovarSuscripcionAction(userId: string) {
  await requireSuperAdmin();
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + 30);
  const fechaVencimiento = baseDate.toISOString().slice(0, 10);

  await db
    .update(users)
    .set({
      estadoSuscripcion: 'ACTIVA',
      fechaVencimientoSuscripcion: fechaVencimiento,
    })
    .where(eq(users.id, userId));

  revalidateAll();
  return { ok: true, fechaVencimiento };
}

export async function cambiarPlanSuscripcionAction(input: {
  userId: string;
  planSuscripcion: 'GRATUITO' | 'PRO_MENSUAL' | 'EMPRESARIAL';
  estadoSuscripcion: 'ACTIVA' | 'POR_VENCER' | 'VENCIDA';
  montoMensualUsd: number;
  fechaVencimientoSuscripcion: string | null;
}) {
  await requireSuperAdmin();
  await db
    .update(users)
    .set({
      planSuscripcion: input.planSuscripcion,
      estadoSuscripcion: input.estadoSuscripcion,
      montoMensualUsd: Number(input.montoMensualUsd),
      fechaVencimientoSuscripcion: input.fechaVencimientoSuscripcion || null,
    })
    .where(eq(users.id, input.userId));

  revalidateAll();
  return { ok: true };
}

export async function suspenderActivarSuscripcionAction(
  userId: string,
  nuevoEstado: 'ACTIVA' | 'VENCIDA'
) {
  await requireSuperAdmin();
  await db
    .update(users)
    .set({ estadoSuscripcion: nuevoEstado })
    .where(eq(users.id, userId));

  revalidateAll();
  return { ok: true };
}

// --- CRUD USUARIOS ---

export async function adminCrearUsuarioAction(input: {
  name: string;
  email: string;
  role: 'AGRICULTOR' | 'COMERCIANTE' | 'SUPER_ADMIN';
  telefono?: string;
  estado?: string;
  municipio?: string;
  latitud?: number;
  longitud?: number;
  planSuscripcion?: 'GRATUITO' | 'PRO_MENSUAL' | 'EMPRESARIAL';
  montoMensualUsd?: number;
}) {
  await requireSuperAdmin();
  const id = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(users).values({
    id,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    avatarUrl:
      input.role === 'COMERCIANTE'
        ? '/images/avatar-merchant-1.svg'
        : '/images/avatar-farmer-1.svg',
    role: input.role,
    telefono: input.telefono?.trim() || null,
    estado: input.estado || 'Miranda',
    municipio: input.municipio?.trim() || 'Centro',
    latitud: input.latitud ?? 10.4806,
    longitud: input.longitud ?? -66.9036,
    planSuscripcion: input.planSuscripcion || 'GRATUITO',
    estadoSuscripcion: 'ACTIVA',
    montoMensualUsd: Number(input.montoMensualUsd || 0),
    promedioEstrellas: 5.0,
    totalResenas: 0,
  });

  revalidateAll();
  return { ok: true, id };
}

export async function adminActualizarUsuarioAction(input: {
  id: string;
  name: string;
  email: string;
  role: 'AGRICULTOR' | 'COMERCIANTE' | 'SUPER_ADMIN';
  telefono?: string;
  estado?: string;
  municipio?: string;
  latitud?: number | null;
  longitud?: number | null;
}) {
  await requireSuperAdmin();
  await db
    .update(users)
    .set({
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      role: input.role,
      telefono: input.telefono?.trim() || null,
      estado: input.estado || null,
      municipio: input.municipio?.trim() || null,
      latitud: input.latitud ?? null,
      longitud: input.longitud ?? null,
    })
    .where(eq(users.id, input.id));

  revalidateAll();
  return { ok: true };
}

export async function adminEliminarUsuarioAction(id: string) {
  const admin = await requireSuperAdmin();
  if (admin.id === id) {
    return { error: 'No puedes eliminar tu propia cuenta Superadmin.' };
  }
  await db.delete(users).where(eq(users.id, id));
  revalidateAll();
  return { ok: true };
}

// --- CRUD RUBROS Y SIEMBRAS GPS ---

export async function adminCrearRubroAction(input: {
  nombre: string;
  categoria: string;
  cicloDias: number;
  demandaReferenciaTn: number;
}) {
  await requireSuperAdmin();
  const id = `rub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  await db.insert(rubros).values({
    id,
    nombre: input.nombre.trim(),
    categoria: input.categoria.trim(),
    cicloDias: Number(input.cicloDias),
    demandaReferenciaTn: Number(input.demandaReferenciaTn),
  });
  revalidateAll();
  return { ok: true, id };
}

export async function adminActualizarRubroAction(input: {
  id: string;
  nombre: string;
  categoria: string;
  cicloDias: number;
  demandaReferenciaTn: number;
}) {
  await requireSuperAdmin();
  await db
    .update(rubros)
    .set({
      nombre: input.nombre.trim(),
      categoria: input.categoria.trim(),
      cicloDias: Number(input.cicloDias),
      demandaReferenciaTn: Number(input.demandaReferenciaTn),
    })
    .where(eq(rubros.id, input.id));
  revalidateAll();
  return { ok: true };
}

export async function adminEliminarRubroAction(id: string) {
  await requireSuperAdmin();
  await db.delete(rubros).where(eq(rubros.id, id));
  revalidateAll();
  return { ok: true };
}

export async function adminCrearSiembraAction(input: {
  agricultorId: string;
  rubroId: string;
  nombreParcela: string;
  estado: string;
  municipio: string;
  latitud: number;
  longitud: number;
  hectareas: number;
  toneladasEstimadas: number;
  precioEstimadoUsdKg: number;
  etapaActual: 'PREPARACION' | 'SIEMBRA' | 'CRECIMIENTO' | 'FLORACION' | 'COSECHA_LISTA';
  fechaEstimadaCosecha: string;
}) {
  await requireSuperAdmin();
  const id = `siembra-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(siembrasGps).values({
    id,
    ...input,
    nombreParcela: input.nombreParcela.trim(),
    municipio: input.municipio.trim(),
    latitud: Number(input.latitud),
    longitud: Number(input.longitud),
    hectareas: Number(input.hectareas),
    toneladasEstimadas: Number(input.toneladasEstimadas),
    precioEstimadoUsdKg: Number(input.precioEstimadoUsdKg),
  });
  revalidateAll();
  return { ok: true, id };
}

export async function adminActualizarSiembraAction(input: {
  id: string;
  agricultorId: string;
  rubroId: string;
  nombreParcela: string;
  estado: string;
  municipio: string;
  latitud: number;
  longitud: number;
  hectareas: number;
  toneladasEstimadas: number;
  precioEstimadoUsdKg: number;
  etapaActual: 'PREPARACION' | 'SIEMBRA' | 'CRECIMIENTO' | 'FLORACION' | 'COSECHA_LISTA';
  fechaEstimadaCosecha: string;
}) {
  await requireSuperAdmin();
  await db
    .update(siembrasGps)
    .set({
      agricultorId: input.agricultorId,
      rubroId: input.rubroId,
      nombreParcela: input.nombreParcela.trim(),
      estado: input.estado,
      municipio: input.municipio.trim(),
      latitud: Number(input.latitud),
      longitud: Number(input.longitud),
      hectareas: Number(input.hectareas),
      toneladasEstimadas: Number(input.toneladasEstimadas),
      precioEstimadoUsdKg: Number(input.precioEstimadoUsdKg),
      etapaActual: input.etapaActual,
      fechaEstimadaCosecha: input.fechaEstimadaCosecha,
    })
    .where(eq(siembrasGps.id, input.id));
  revalidateAll();
  return { ok: true };
}

export async function adminEliminarSiembraAction(id: string) {
  await requireSuperAdmin();
  await db.delete(siembrasGps).where(eq(siembrasGps.id, id));
  revalidateAll();
  return { ok: true };
}

// --- MODERACIÓN TOTAL ---

export async function adminActualizarPublicacionAction(input: {
  id: string;
  titulo: string;
  contenido: string;
  etapaCultivo: string;
}) {
  await requireSuperAdmin();
  await db
    .update(publicaciones)
    .set({
      titulo: input.titulo.trim(),
      contenido: input.contenido.trim(),
      etapaCultivo: input.etapaCultivo,
    })
    .where(eq(publicaciones.id, input.id));
  revalidateAll();
  return { ok: true };
}

export async function adminEliminarPublicacionAction(id: string) {
  await requireSuperAdmin();
  await db.delete(publicaciones).where(eq(publicaciones.id, id));
  revalidateAll();
  return { ok: true };
}

export async function adminEliminarComentarioAction(id: string) {
  await requireSuperAdmin();
  await db.delete(comentarios).where(eq(comentarios.id, id));
  revalidateAll();
  return { ok: true };
}

export async function adminEliminarCalificacionAction(id: string) {
  await requireSuperAdmin();
  const [cal] = await db
    .select()
    .from(calificaciones)
    .where(eq(calificaciones.id, id))
    .limit(1);
  await db.delete(calificaciones).where(eq(calificaciones.id, id));

  if (cal) {
    const restantes = await db
      .select({ estrellas: calificaciones.estrellas })
      .from(calificaciones)
      .where(eq(calificaciones.agricultorId, cal.agricultorId));
    const totalResenas = restantes.length;
    const promedioEstrellas =
      totalResenas > 0
        ? Number(
            (
              restantes.reduce((acc, r) => acc + r.estrellas, 0) / totalResenas
            ).toFixed(1)
          )
        : 5.0;
    await db
      .update(users)
      .set({ promedioEstrellas, totalResenas })
      .where(eq(users.id, cal.agricultorId));
  }

  revalidateAll();
  return { ok: true };
}

// --- CUENTAS BANCARIAS RECEPTORAS (CRUD) ---

export async function adminCrearCuentaBancariaAction(input: {
  banco: string;
  tipoCuenta: string;
  numeroCuenta: string;
  titular: string;
  rifCedula: string;
  pagoMovilTelefono?: string;
  moneda: string;
  tasaReferencial?: string;
}) {
  await requireSuperAdmin();
  const id = `cta-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  await db.insert(cuentasBancarias).values({
    id,
    banco: input.banco.trim(),
    tipoCuenta: input.tipoCuenta.trim(),
    numeroCuenta: input.numeroCuenta.trim(),
    titular: input.titular.trim(),
    rifCedula: input.rifCedula.trim(),
    pagoMovilTelefono: input.pagoMovilTelefono?.trim() || null,
    moneda: input.moneda.trim() || 'VES / USD',
    tasaReferencial: input.tasaReferencial?.trim() || null,
    activa: true,
  });
  revalidateAll();
  return { ok: true, id };
}

export async function adminActualizarCuentaBancariaAction(input: {
  id: string;
  banco: string;
  tipoCuenta: string;
  numeroCuenta: string;
  titular: string;
  rifCedula: string;
  pagoMovilTelefono?: string;
  moneda: string;
  tasaReferencial?: string;
  activa: boolean;
}) {
  await requireSuperAdmin();
  await db
    .update(cuentasBancarias)
    .set({
      banco: input.banco.trim(),
      tipoCuenta: input.tipoCuenta.trim(),
      numeroCuenta: input.numeroCuenta.trim(),
      titular: input.titular.trim(),
      rifCedula: input.rifCedula.trim(),
      pagoMovilTelefono: input.pagoMovilTelefono?.trim() || null,
      moneda: input.moneda.trim(),
      tasaReferencial: input.tasaReferencial?.trim() || null,
      activa: input.activa,
    })
    .where(eq(cuentasBancarias.id, input.id));
  revalidateAll();
  return { ok: true };
}

export async function adminToggleCuentaBancariaAction(
  id: string,
  activa: boolean
) {
  await requireSuperAdmin();
  await db
    .update(cuentasBancarias)
    .set({ activa })
    .where(eq(cuentasBancarias.id, id));
  revalidateAll();
  return { ok: true };
}

export async function adminEliminarCuentaBancariaAction(id: string) {
  await requireSuperAdmin();
  await db.delete(cuentasBancarias).where(eq(cuentasBancarias.id, id));
  revalidateAll();
  return { ok: true };
}

// --- PAGOS POR VERIFICAR (TRANSFERENCIAS BANCARIAS) ---

export async function adminAprobarPagoAction(pagoId: string) {
  await requireSuperAdmin();
  const [pago] = await db
    .select()
    .from(pagosTransferencias)
    .where(eq(pagosTransferencias.id, pagoId))
    .limit(1);

  if (!pago) return { error: 'Pago no encontrado.' };

  const vencimiento = new Date();
  vencimiento.setDate(vencimiento.getDate() + 30);
  const fechaVencimiento = vencimiento.toISOString().slice(0, 10);
  const montoPlan = PRECIOS_PLANES[pago.planSolicitado];

  await db
    .update(pagosTransferencias)
    .set({
      estado: 'APROBADO',
      notaAdmin: 'Transferencia verificada y plan activado por 30 días.',
    })
    .where(eq(pagosTransferencias.id, pagoId));

  await db
    .update(users)
    .set({
      planSuscripcion: pago.planSolicitado,
      estadoSuscripcion: 'ACTIVA',
      fechaVencimientoSuscripcion: fechaVencimiento,
      montoMensualUsd: montoPlan,
    })
    .where(eq(users.id, pago.usuarioId));

  const [usuario] = await db
    .select()
    .from(users)
    .where(eq(users.id, pago.usuarioId))
    .limit(1);

  if (usuario) {
    await enviarCorreoNotificacion({
      destinatarioEmail: usuario.email,
      forzarEnvio: true,
      asunto: `¡Tu ${pago.planSolicitado === 'EMPRESARIAL' ? 'Plan Empresarial' : 'Plan PRO Mensual'} ha sido activado!`,
      mensajeHtml: `<p>Hola <strong>${usuario.name}</strong>, aprobamos tu transferencia (Ref: ${pago.numeroReferencia}). Tu suscripción estará activa hasta el <strong>${fechaVencimiento}</strong> con acceso total a GPS exacto, contacto directo, comentarios y multimedia.</p>`,
    });
  }

  revalidateAll();
  return { ok: true, fechaVencimiento };
}

export async function adminRechazarPagoAction(
  pagoId: string,
  notaAdmin?: string
) {
  await requireSuperAdmin();
  await db
    .update(pagosTransferencias)
    .set({
      estado: 'RECHAZADO',
      notaAdmin:
        notaAdmin?.trim() || 'Referencia bancaria no encontrada o monto incompleto.',
    })
    .where(eq(pagosTransferencias.id, pagoId));

  revalidateAll();
  return { ok: true };
}
