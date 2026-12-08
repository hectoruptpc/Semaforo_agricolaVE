'use server';

import { revalidatePath } from 'next/cache';
import { db, ensureDbReady } from '@/db';
import {
  users,
  siembrasGps,
  publicaciones,
  comentarios,
  calificaciones,
  interesesComerciales,
  pagosTransferencias,
} from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { getCurrentUser } from '@/lib/auth';
import { tieneSuscripcionActiva } from '@/lib/permissions';
import { enviarCorreoNotificacion } from '@/lib/notifications';

export async function crearPublicacionAction(input: {
  titulo: string;
  contenido: string;
  siembraId?: string | null;
  etapaCultivo: string;
  mediaUrl?: string | null;
  mediaTipo?: 'IMAGEN' | 'VIDEO' | 'NINGUNO';
}) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Debes iniciar sesión para publicar.' };
  if (user.role !== 'AGRICULTOR' && user.role !== 'SUPER_ADMIN') {
    return { error: 'Solo los agricultores pueden publicar avances de cultivo.' };
  }

  const titulo = input.titulo.trim();
  const contenido = input.contenido.trim();
  if (!titulo || !contenido) {
    return { error: 'Título y descripción son obligatorios.' };
  }

  const esPago = tieneSuscripcionActiva(user);
  if (!esPago && input.mediaUrl) {
    return {
      error:
        'La carga de imágenes y videos está bloqueada en el Plan Gratuito. Mejora a Plan PRO o Empresarial.',
      requiresUpgrade: true,
    };
  }

  await ensureDbReady();
  const id = `pub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(publicaciones).values({
    id,
    autorId: user.id,
    siembraId: input.siembraId || null,
    titulo,
    contenido,
    mediaUrl: esPago ? input.mediaUrl || null : null,
    mediaTipo: esPago ? input.mediaTipo || 'NINGUNO' : 'NINGUNO',
    etapaCultivo: input.etapaCultivo || 'CRECIMIENTO',
  });

  revalidatePath('/');
  revalidatePath('/admin');
  return { ok: true, id };
}

export async function crearComentarioAction(input: {
  publicacionId: string;
  texto: string;
}) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Debes iniciar sesión para comentar.' };
  if (!tieneSuscripcionActiva(user)) {
    return {
      error:
        'Comentar e interactuar en el feed requiere Plan PRO o Empresarial activo.',
      requiresUpgrade: true,
    };
  }

  const texto = input.texto.trim();
  if (!texto) return { error: 'Escribe un comentario antes de enviar.' };

  await ensureDbReady();
  const id = `com-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(comentarios).values({
    id,
    publicacionId: input.publicacionId,
    autorId: user.id,
    texto,
  });

  // Notificación por correo solo si el autor de la publicación tiene plan PRO/Empresarial activo
  const [pub] = await db
    .select()
    .from(publicaciones)
    .where(eq(publicaciones.id, input.publicacionId))
    .limit(1);
  if (pub && pub.autorId !== user.id) {
    const [autor] = await db
      .select()
      .from(users)
      .where(eq(users.id, pub.autorId))
      .limit(1);
    if (autor) {
      await enviarCorreoNotificacion({
        destinatarioEmail: autor.email,
        destinatarioPermisos: autor,
        asunto: `Nuevo comentario en "${pub.titulo}"`,
        mensajeHtml: `<p><strong>${user.name}</strong> comentó en tu publicación:</p><blockquote>${texto}</blockquote>`,
      });
    }
  }

  revalidatePath('/');
  revalidatePath('/admin');
  return {
    ok: true,
    comentario: {
      id,
      publicacionId: input.publicacionId,
      autorId: user.id,
      autorNombre: user.name,
      autorAvatar: user.avatarUrl,
      autorRol: user.role,
      texto,
      createdAt: new Date().toISOString(),
    },
  };
}

export async function calificarAgricultorAction(input: {
  agricultorId: string;
  estrellas: number;
  comentario?: string;
}) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Debes iniciar sesión para calificar.' };
  if (user.id === input.agricultorId) {
    return { error: 'No puedes calificarte a ti mismo.' };
  }

  const estrellas = Math.min(5, Math.max(1, Math.round(input.estrellas)));
  await ensureDbReady();

  const id = `cal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(calificaciones).values({
    id,
    agricultorId: input.agricultorId,
    comercianteId: user.id,
    estrellas,
    comentario: input.comentario?.trim() || null,
  });

  // Recalcular promedio de estrellas del agricultor
  const todas = await db
    .select({ estrellas: calificaciones.estrellas })
    .from(calificaciones)
    .where(eq(calificaciones.agricultorId, input.agricultorId));

  const totalResenas = todas.length;
  const promedio =
    totalResenas > 0
      ? Number(
          (
            todas.reduce((acc, r) => acc + r.estrellas, 0) / totalResenas
          ).toFixed(1)
        )
      : 5.0;

  await db
    .update(users)
    .set({ promedioEstrellas: promedio, totalResenas })
    .where(eq(users.id, input.agricultorId));

  revalidatePath('/');
  revalidatePath('/mapa');
  revalidatePath('/admin');
  return { ok: true, promedio, totalResenas };
}

export async function registrarInteresAction(input: {
  agricultorId: string;
  siembraId?: string | null;
  mensajeInicial?: string;
}) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Inicia sesión como Comerciante para registrar interés.' };
  if (user.role !== 'COMERCIANTE' && user.role !== 'SUPER_ADMIN') {
    return { error: 'Esta acción está disponible para perfiles de Comerciante.' };
  }
  if (!tieneSuscripcionActiva(user)) {
    return {
      error:
        'El contacto directo ("Me Interesa") está bloqueado en el Plan Gratuito. Mejora a Plan PRO o Empresarial.',
      requiresUpgrade: true,
    };
  }

  await ensureDbReady();

  const existing = await db
    .select()
    .from(interesesComerciales)
    .where(
      and(
        eq(interesesComerciales.comercianteId, user.id),
        eq(interesesComerciales.agricultorId, input.agricultorId)
      )
    )
    .limit(1);

  if (existing.length > 0 && existing[0].siembraId === (input.siembraId || null)) {
    return { ok: true, alreadyExists: true };
  }

  const id = `int-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const msg =
    input.mensajeInicial?.trim() ||
    'Me interesa coordinar compra y logística de este lote.';
  await db.insert(interesesComerciales).values({
    id,
    comercianteId: user.id,
    agricultorId: input.agricultorId,
    siembraId: input.siembraId || null,
    estadoInteres: 'INTERESADO',
    mensajeInicial: msg,
  });

  // Notificación por correo solo si el agricultor tiene plan PRO/Empresarial activo
  const [agricultor] = await db
    .select()
    .from(users)
    .where(eq(users.id, input.agricultorId))
    .limit(1);
  if (agricultor) {
    await enviarCorreoNotificacion({
      destinatarioEmail: agricultor.email,
      destinatarioPermisos: agricultor,
      asunto: `Nuevo interés comercial de ${user.name}`,
      mensajeHtml: `<p><strong>${user.name}</strong> marcó "Me Interesa" en tu lote:</p><p>${msg}</p>`,
    });
  }

  revalidatePath('/');
  revalidatePath('/mapa');
  revalidatePath('/perfil');
  revalidatePath('/admin');
  return { ok: true, id };
}

export async function registrarSiembraGpsAction(input: {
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
  fechaSiembra?: string | null;
  diasCosecha?: number | null;
  fechaEstimadaCosecha: string;
  colorManual?: 'VERDE' | 'AMARILLO' | 'ROJO' | 'NARANJA' | null;
}) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Debes iniciar sesión para registrar una siembra.' };
  if (user.role !== 'AGRICULTOR' && user.role !== 'SUPER_ADMIN') {
    return { error: 'Solo agricultores pueden registrar parcelas GPS.' };
  }

  if (!input.nombreParcela.trim() || !input.rubroId) {
    return { error: 'Completa el nombre de la parcela y el rubro.' };
  }

  await ensureDbReady();
  const esPago = tieneSuscripcionActiva(user);
  const id = `siembra-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(siembrasGps).values({
    id,
    agricultorId: user.id,
    rubroId: input.rubroId,
    nombreParcela: input.nombreParcela.trim(),
    estado: input.estado,
    municipio: input.municipio.trim() || 'Centro',
    // Plan gratuito guarda coordenada aproximada territorial (sin pin exacto de finca)
    latitud: esPago ? Number(input.latitud) : Number(Number(input.latitud).toFixed(1)),
    longitud: esPago ? Number(input.longitud) : Number(Number(input.longitud).toFixed(1)),
    hectareas: Number(input.hectareas),
    toneladasEstimadas: Number(input.toneladasEstimadas),
    precioEstimadoUsdKg: Number(input.precioEstimadoUsdKg),
    etapaActual: input.etapaActual,
    fechaSiembra: input.fechaSiembra || new Date().toISOString().slice(0, 10),
    diasCosecha: input.diasCosecha ? Number(input.diasCosecha) : null,
    fechaEstimadaCosecha: input.fechaEstimadaCosecha,
    colorManual: input.colorManual || null,
  });

  revalidatePath('/');
  revalidatePath('/mapa');
  revalidatePath('/semaforo');
  revalidatePath('/perfil');
  revalidatePath('/admin');
  return { ok: true, id };
}

export async function actualizarColorSiembraAction(input: {
  siembraId: string;
  colorManual: 'VERDE' | 'AMARILLO' | 'ROJO' | 'NARANJA' | null;
}) {
  const user = await getCurrentUser();
  if (!user) return { error: 'No autenticado.' };

  await ensureDbReady();
  const [siembra] = await db
    .select()
    .from(siembrasGps)
    .where(eq(siembrasGps.id, input.siembraId))
    .limit(1);

  if (!siembra) return { error: 'Siembra no encontrada.' };
  if (siembra.agricultorId !== user.id && user.role !== 'SUPER_ADMIN') {
    return { error: 'Solo puedes modificar tus propias parcelas.' };
  }

  await db
    .update(siembrasGps)
    .set({ colorManual: input.colorManual })
    .where(eq(siembrasGps.id, input.siembraId));

  revalidatePath('/');
  revalidatePath('/mapa');
  revalidatePath('/semaforo');
  revalidatePath('/perfil');
  return { ok: true };
}

export async function eliminarMiSiembraAction(siembraId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: 'No autenticado.' };

  await ensureDbReady();
  const [siembra] = await db
    .select()
    .from(siembrasGps)
    .where(eq(siembrasGps.id, siembraId))
    .limit(1);

  if (!siembra) return { error: 'Parcela no encontrada.' };
  if (siembra.agricultorId !== user.id && user.role !== 'SUPER_ADMIN') {
    return { error: 'No autorizado.' };
  }

  await db.delete(siembrasGps).where(eq(siembrasGps.id, siembraId));
  revalidatePath('/');
  revalidatePath('/mapa');
  revalidatePath('/semaforo');
  revalidatePath('/perfil');
  revalidatePath('/admin');
  return { ok: true };
}

export async function actualizarPerfilAction(input: {
  name: string;
  role?: 'AGRICULTOR' | 'COMERCIANTE';
  telefono?: string;
  estado?: string;
  municipio?: string;
  latitud?: number | null;
  longitud?: number | null;
}) {
  const user = await getCurrentUser();
  if (!user) return { error: 'No autenticado.' };

  await ensureDbReady();
  await db
    .update(users)
    .set({
      name: input.name.trim() || user.name,
      role: user.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : input.role || user.role,
      telefono: input.telefono?.trim() || null,
      estado: input.estado || user.estado,
      municipio: input.municipio?.trim() || user.municipio,
      latitud: input.latitud ?? user.latitud,
      longitud: input.longitud ?? user.longitud,
    })
    .where(eq(users.id, user.id));

  revalidatePath('/');
  revalidatePath('/mapa');
  revalidatePath('/perfil');
  return { ok: true };
}

export async function registrarUsuarioDemoAction(input: {
  name: string;
  email: string;
  password: string;
  role: 'AGRICULTOR' | 'COMERCIANTE';
  estado: string;
  municipio: string;
  telefono?: string;
}) {
  await ensureDbReady();
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const password = input.password.trim();
  if (!name || !email || password.length < 4) {
    return { error: 'Nombre, correo y contraseña (mín. 4 caracteres) son obligatorios.' };
  }

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing.length > 0) {
    return { error: 'Ya existe una cuenta registrada con ese correo.' };
  }

  const id = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(users).values({
    id,
    name,
    email,
    password,
    avatarUrl:
      input.role === 'COMERCIANTE'
        ? '/images/avatar-merchant-1.svg'
        : '/images/avatar-farmer-1.svg',
    role: input.role,
    telefono: input.telefono?.trim() || null,
    estado: input.estado || 'Miranda',
    municipio: input.municipio.trim() || 'Centro',
    latitud: 10.4806,
    longitud: -66.9036,
    planSuscripcion: 'GRATUITO',
    estadoSuscripcion: 'ACTIVA',
    montoMensualUsd: 0,
    promedioEstrellas: 5.0,
    totalResenas: 0,
  });

  revalidatePath('/admin');
  return { ok: true, id, email };
}

export async function reportarPagoTransferenciaAction(input: {
  cuentaBancariaId: string;
  planSolicitado: 'PRO_MENSUAL' | 'EMPRESARIAL';
  bancoEmisor: string;
  numeroReferencia: string;
  fechaTransferencia: string;
  montoTransferido: number;
  comprobanteUrl?: string | null;
}) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Debes iniciar sesión para reportar un pago.' };

  if (
    !input.cuentaBancariaId ||
    !input.bancoEmisor.trim() ||
    !input.numeroReferencia.trim() ||
    !input.fechaTransferencia
  ) {
    return {
      error:
        'Completa la cuenta destino, banco emisor, número de referencia y fecha.',
    };
  }

  await ensureDbReady();
  const id = `pago-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await db.insert(pagosTransferencias).values({
    id,
    usuarioId: user.id,
    cuentaBancariaId: input.cuentaBancariaId,
    planSolicitado: input.planSolicitado,
    bancoEmisor: input.bancoEmisor.trim(),
    numeroReferencia: input.numeroReferencia.trim(),
    fechaTransferencia: input.fechaTransferencia,
    montoTransferido: Number(input.montoTransferido),
    comprobanteUrl: input.comprobanteUrl || null,
    estado: 'PENDIENTE_VERIFICACION',
  });

  revalidatePath('/perfil');
  revalidatePath('/admin');
  return { ok: true, id };
}
