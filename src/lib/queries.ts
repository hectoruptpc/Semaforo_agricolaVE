import { db, ensureDbReady } from '@/db';
import {
  users,
  rubros,
  siembrasGps,
  publicaciones,
  comentarios,
  calificaciones,
  interesesComerciales,
  visitasUsuarios,
  cuentasBancarias,
  pagosTransferencias,
} from '@/db/schema';
import { desc } from 'drizzle-orm';
import {
  evaluarSemaforo4Colores,
  obtenerResultadoPorColor,
  calcularDistanciaKm,
  calcularPuntajeRecomendacion,
  type ColorSemaforo4,
  type ResultadoSemaforo4,
} from './agro-logic';
import { tieneSuscripcionActiva } from './permissions';

export interface RubroSemaforoResumen {
  rubroId: string;
  nombre: string;
  categoria: string;
  cicloDias: number;
  demandaReferenciaTn: number;
  ofertaTotalTn: number;
  totalParcelas: number;
  estadosPresentes: string[];
  precioPromedioUsdKg: number;
  semaforo: ResultadoSemaforo4;
}

export interface SiembraEnriquecida {
  id: string;
  agricultorId: string;
  agricultorNombre: string;
  agricultorAvatar: string | null;
  agricultorTelefono: string | null;
  agricultorPlan: string;
  agricultorEstadoSuscripcion: string;
  agricultorEstrellas: number;
  agricultorResenas: number;
  rubroId: string;
  rubroNombre: string;
  rubroCategoria: string;
  nombreParcela: string;
  estado: string;
  municipio: string;
  latitud: number;
  longitud: number;
  hectareas: number;
  toneladasEstimadas: number;
  precioEstimadoUsdKg: number;
  etapaActual: string;
  fechaSiembra: string | null;
  diasCosecha: number | null;
  fechaEstimadaCosecha: string;
  colorManual: ColorSemaforo4 | null;
  semaforo: ResultadoSemaforo4;
  distanciaKm: number | null;
  puntajeRecomendacion: number;
  ubicacionRestringida: boolean;
}

export interface ComentarioEnriquecido {
  id: string;
  publicacionId: string;
  autorId: string;
  autorNombre: string;
  autorAvatar: string | null;
  autorRol: string;
  texto: string;
  createdAt: string;
}

export interface PublicacionEnriquecida {
  id: string;
  titulo: string;
  contenido: string;
  mediaUrl: string | null;
  mediaTipo: 'IMAGEN' | 'VIDEO' | 'NINGUNO';
  etapaCultivo: string;
  createdAt: string;
  autor: {
    id: string;
    name: string;
    avatarUrl: string | null;
    role: string;
    estado: string | null;
    municipio: string | null;
    telefono: string | null;
    planSuscripcion: string;
    estadoSuscripcion: string;
    promedioEstrellas: number;
    totalResenas: number;
  };
  siembra: {
    id: string;
    nombreParcela: string;
    rubroId: string;
    rubroNombre: string;
    estado: string;
    municipio: string;
    latitud: number;
    longitud: number;
    hectareas: number;
    toneladasEstimadas: number;
    precioEstimadoUsdKg: number;
    fechaEstimadaCosecha: string;
  } | null;
  semaforo: ResultadoSemaforo4 | null;
  distanciaKm: number | null;
  comentarios: ComentarioEnriquecido[];
  totalInteresados: number;
  usuarioInteresado: boolean;
}

export async function getSemaforoData(viewer?: {
  id?: string;
  role?: string;
  planSuscripcion?: string;
  estadoSuscripcion?: string;
  latitud?: number | null;
  longitud?: number | null;
} | null) {
  await ensureDbReady();

  const viewerHasPaidPlan =
    viewer && viewer.role && viewer.planSuscripcion && viewer.estadoSuscripcion
      ? tieneSuscripcionActiva({
          role: viewer.role,
          planSuscripcion: viewer.planSuscripcion,
          estadoSuscripcion: viewer.estadoSuscripcion,
        })
      : false;

  const [allUsers, allRubros, allSiembras, allPubs, allComments, allIntereses] =
    await Promise.all([
      db.select().from(users),
      db.select().from(rubros),
      db.select().from(siembrasGps).orderBy(desc(siembrasGps.createdAt)),
      db.select().from(publicaciones).orderBy(desc(publicaciones.createdAt)),
      db.select().from(comentarios).orderBy(comentarios.createdAt),
      db.select().from(interesesComerciales),
    ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const rubroMap = new Map(allRubros.map((r) => [r.id, r]));

  // Aggregate supply per rubro
  const ofertaPorRubro = new Map<string, number>();
  const siembrasPorRubro = new Map<string, typeof allSiembras>();

  for (const s of allSiembras) {
    ofertaPorRubro.set(
      s.rubroId,
      (ofertaPorRubro.get(s.rubroId) || 0) + s.toneladasEstimadas
    );
    const list = siembrasPorRubro.get(s.rubroId) || [];
    list.push(s);
    siembrasPorRubro.set(s.rubroId, list);
  }

  const semaforoPorRubroMap = new Map<string, ResultadoSemaforo4>();
  const resumenRubros: RubroSemaforoResumen[] = allRubros.map((r) => {
    const ofertaTotalTn = Number((ofertaPorRubro.get(r.id) || 0).toFixed(1));
    const semaforo = evaluarSemaforo4Colores(ofertaTotalTn, r.demandaReferenciaTn);
    semaforoPorRubroMap.set(r.id, semaforo);
    const list = siembrasPorRubro.get(r.id) || [];
    const estadosPresentes = Array.from(new Set(list.map((x) => x.estado)));
    const precioPromedioUsdKg =
      list.length > 0
        ? Number(
            (
              list.reduce((acc, x) => acc + x.precioEstimadoUsdKg, 0) /
              list.length
            ).toFixed(2)
          )
        : 0;

    return {
      rubroId: r.id,
      nombre: r.nombre,
      categoria: r.categoria,
      cicloDias: r.cicloDias,
      demandaReferenciaTn: r.demandaReferenciaTn,
      ofertaTotalTn,
      totalParcelas: list.length,
      estadosPresentes,
      precioPromedioUsdKg,
      semaforo,
    };
  });

  const viewerLat = viewer?.latitud ?? null;
  const viewerLon = viewer?.longitud ?? null;

  const siembrasEnriquecidas: SiembraEnriquecida[] = allSiembras
    .map((s) => {
      const agr = userMap.get(s.agricultorId);
      const rub = rubroMap.get(s.rubroId);
      const semaforoCalculado =
        semaforoPorRubroMap.get(s.rubroId) ||
        evaluarSemaforo4Colores(s.toneladasEstimadas, rub?.demandaReferenciaTn || 100);
      const colorManualVal = (s.colorManual as ColorSemaforo4 | null) || null;
      const semaforo = colorManualVal
        ? obtenerResultadoPorColor(
            colorManualVal,
            semaforoCalculado.ratioPorcentaje,
            true
          )
        : semaforoCalculado;
      const isOwnParcel = Boolean(viewer?.id && viewer.id === s.agricultorId);
      const canSeeExact = viewerHasPaidPlan || isOwnParcel;
      const distanciaKm =
        canSeeExact && viewerLat !== null && viewerLon !== null
          ? calcularDistanciaKm(viewerLat, viewerLon, s.latitud, s.longitud)
          : null;
      const puntajeRecomendacion = calcularPuntajeRecomendacion({
        distanciaKm,
        promedioEstrellas: agr?.promedioEstrellas ?? 4.5,
        planSuscripcion: agr?.planSuscripcion ?? 'GRATUITO',
        estadoSuscripcion: agr?.estadoSuscripcion ?? 'ACTIVA',
      });

      return {
        id: s.id,
        agricultorId: s.agricultorId,
        agricultorNombre: agr?.name || 'Agricultor',
        agricultorAvatar: agr?.avatarUrl || null,
        agricultorTelefono: canSeeExact ? agr?.telefono || null : null,
        agricultorPlan: agr?.planSuscripcion || 'GRATUITO',
        agricultorEstadoSuscripcion: agr?.estadoSuscripcion || 'ACTIVA',
        agricultorEstrellas: agr?.promedioEstrellas ?? 5.0,
        agricultorResenas: agr?.totalResenas ?? 0,
        rubroId: s.rubroId,
        rubroNombre: rub?.nombre || 'Rubro',
        rubroCategoria: rub?.categoria || 'General',
        nombreParcela: s.nombreParcela,
        estado: s.estado,
        municipio: s.municipio,
        latitud: canSeeExact ? s.latitud : Number(s.latitud.toFixed(1)),
        longitud: canSeeExact ? s.longitud : Number(s.longitud.toFixed(1)),
        hectareas: s.hectareas,
        toneladasEstimadas: s.toneladasEstimadas,
        precioEstimadoUsdKg: s.precioEstimadoUsdKg,
        etapaActual: s.etapaActual,
        fechaSiembra: s.fechaSiembra || null,
        diasCosecha: s.diasCosecha ?? rub?.cicloDias ?? null,
        fechaEstimadaCosecha: s.fechaEstimadaCosecha,
        colorManual: colorManualVal,
        semaforo,
        distanciaKm,
        puntajeRecomendacion,
        ubicacionRestringida: !canSeeExact,
      };
    })
    .sort((a, b) => b.puntajeRecomendacion - a.puntajeRecomendacion);

  const siembraMap = new Map(siembrasEnriquecidas.map((s) => [s.id, s]));

  const commentsByPub = new Map<string, ComentarioEnriquecido[]>();
  for (const c of allComments) {
    const autor = userMap.get(c.autorId);
    const list = commentsByPub.get(c.publicacionId) || [];
    list.push({
      id: c.id,
      publicacionId: c.publicacionId,
      autorId: c.autorId,
      autorNombre: autor?.name || 'Usuario',
      autorAvatar: autor?.avatarUrl || null,
      autorRol: autor?.role || 'AGRICULTOR',
      texto: c.texto,
      createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
    });
    commentsByPub.set(c.publicacionId, list);
  }

  const publicacionesEnriquecidas: PublicacionEnriquecida[] = allPubs
    .map((p) => {
      const autor = userMap.get(p.autorId);
      const siembra = p.siembraId ? siembraMap.get(p.siembraId) || null : null;
      const lat = siembra?.latitud ?? autor?.latitud ?? null;
      const lon = siembra?.longitud ?? autor?.longitud ?? null;
      const isOwnPost = Boolean(viewer?.id && viewer.id === p.autorId);
      const canSeePostContact = viewerHasPaidPlan || isOwnPost;
      const distanciaKm =
        canSeePostContact &&
        viewerLat !== null &&
        viewerLon !== null &&
        lat !== null &&
        lon !== null
          ? calcularDistanciaKm(viewerLat, viewerLon, lat, lon)
          : null;

      const matchingIntereses = allIntereses.filter(
        (i) =>
          (p.siembraId && i.siembraId === p.siembraId) ||
          (!p.siembraId && i.agricultorId === p.autorId)
      );

      const usuarioInteresado = Boolean(
        viewer?.id &&
          matchingIntereses.some((i) => i.comercianteId === viewer.id)
      );

      return {
        id: p.id,
        titulo: p.titulo,
        contenido: p.contenido,
        mediaUrl: p.mediaUrl,
        mediaTipo: p.mediaTipo,
        etapaCultivo: p.etapaCultivo,
        createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : new Date().toISOString(),
        autor: {
          id: autor?.id || p.autorId,
          name: autor?.name || 'Agricultor',
          avatarUrl: autor?.avatarUrl || null,
          role: autor?.role || 'AGRICULTOR',
          estado: autor?.estado || null,
          municipio: autor?.municipio || null,
          telefono: canSeePostContact ? autor?.telefono || null : null,
          planSuscripcion: autor?.planSuscripcion || 'GRATUITO',
          estadoSuscripcion: autor?.estadoSuscripcion || 'ACTIVA',
          promedioEstrellas: autor?.promedioEstrellas ?? 5.0,
          totalResenas: autor?.totalResenas ?? 0,
        },
        siembra: siembra
          ? {
              id: siembra.id,
              nombreParcela: siembra.nombreParcela,
              rubroId: siembra.rubroId,
              rubroNombre: siembra.rubroNombre,
              estado: siembra.estado,
              municipio: siembra.municipio,
              latitud: siembra.latitud,
              longitud: siembra.longitud,
              hectareas: siembra.hectareas,
              toneladasEstimadas: siembra.toneladasEstimadas,
              precioEstimadoUsdKg: siembra.precioEstimadoUsdKg,
              fechaEstimadaCosecha: siembra.fechaEstimadaCosecha,
            }
          : null,
        semaforo: siembra?.semaforo || null,
        distanciaKm,
        comentarios: commentsByPub.get(p.id) || [],
        totalInteresados: matchingIntereses.length,
        usuarioInteresado,
      };
    })
    // Prioridad en el feed: suscripción activa PRO/EMPRESARIAL primero, sin ocultar gratuitos; vencidos bajan
    .sort((a, b) => {
      const weight = (pub: PublicacionEnriquecida) => {
        if (pub.autor.estadoSuscripcion === 'VENCIDA') return 0;
        if (pub.autor.planSuscripcion === 'EMPRESARIAL') return 3;
        if (pub.autor.planSuscripcion === 'PRO_MENSUAL') return 2;
        return 1;
      };
      const diff = weight(b) - weight(a);
      if (diff !== 0) return diff;
      return b.createdAt.localeCompare(a.createdAt);
    });

  return {
    resumenRubros,
    siembrasEnriquecidas,
    publicacionesEnriquecidas,
    rubros: allRubros,
  };
}

export async function getAdminFullData() {
  await ensureDbReady();

  const [
    allUsers,
    allRubros,
    allSiembras,
    allPublicaciones,
    allComentarios,
    allCalificaciones,
    allIntereses,
    allVisitas,
    allCuentasBancarias,
    allPagos,
  ] = await Promise.all([
    db.select().from(users).orderBy(desc(users.createdAt)),
    db.select().from(rubros),
    db.select().from(siembrasGps).orderBy(desc(siembrasGps.createdAt)),
    db.select().from(publicaciones).orderBy(desc(publicaciones.createdAt)),
    db.select().from(comentarios).orderBy(desc(comentarios.createdAt)),
    db.select().from(calificaciones).orderBy(desc(calificaciones.createdAt)),
    db.select().from(interesesComerciales).orderBy(desc(interesesComerciales.createdAt)),
    db.select().from(visitasUsuarios).orderBy(desc(visitasUsuarios.fechaVisita)).limit(300),
    db.select().from(cuentasBancarias).orderBy(desc(cuentasBancarias.createdAt)),
    db.select().from(pagosTransferencias).orderBy(desc(pagosTransferencias.createdAt)),
  ]);

  return {
    users: allUsers,
    rubros: allRubros,
    siembras: allSiembras,
    publicaciones: allPublicaciones,
    comentarios: allComentarios,
    calificaciones: allCalificaciones,
    intereses: allIntereses,
    visitas: allVisitas,
    cuentasBancarias: allCuentasBancarias,
    pagos: allPagos,
  };
}
