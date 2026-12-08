'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  Star,
  MessageCircle,
  HeartHandshake,
  MapPin,
  Crown,
  ImagePlus,
  Send,
  X,
  CheckCircle2,
  Sprout,
  Filter,
  Loader2,
  Phone,
  Calendar,
  Scale,
  Lock,
} from 'lucide-react';
import UpgradePlanModal from './UpgradePlanModal';
import { tieneSuscripcionActiva } from '@/lib/permissions';
import type {
  PublicacionEnriquecida,
  RubroSemaforoResumen,
  SiembraEnriquecida,
} from '@/lib/queries';
import {
  ETAPAS_CULTIVO,
  etiquetaEtapa,
  type ColorSemaforo4,
} from '@/lib/agro-logic';
import {
  crearPublicacionAction,
  crearComentarioAction,
  calificarAgricultorAction,
  registrarInteresAction,
} from '@/app/actions/social';

interface FeedUser {
  id: string;
  name: string;
  role: string;
  avatarUrl: string | null;
  planSuscripcion: string;
  estadoSuscripcion: string;
}

export default function AgroFeed({
  initialPosts,
  resumenRubros,
  misSiembras,
  currentUser,
}: {
  initialPosts: PublicacionEnriquecida[];
  resumenRubros: RubroSemaforoResumen[];
  misSiembras: SiembraEnriquecida[];
  currentUser: FeedUser | null;
}) {
  const [posts, setPosts] = useState<PublicacionEnriquecida[]>(initialPosts);
  const [filtroColor, setFiltroColor] = useState<ColorSemaforo4 | 'TODOS'>('TODOS');
  const [filtroRubro, setFiltroRubro] = useState<string>('TODOS');
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Modal de calificación (z-50)
  const [ratingTarget, setRatingTarget] = useState<{
    agricultorId: string;
    agricultorNombre: string;
  } | null>(null);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  // Modal de Me Interesa (z-50)
  const [interestTarget, setInterestTarget] = useState<PublicacionEnriquecida | null>(
    null
  );
  const [interestMsg, setInterestMsg] = useState(
    'Hola, me interesa coordinar la compra y transporte de este lote.'
  );

  // Compositor de Publicación Rápida (Agricultor)
  const [titulo, setTitulo] = useState('');
  const [contenido, setContenido] = useState('');
  const [siembraId, setSiembraId] = useState(misSiembras[0]?.id || '');
  const [etapaCultivo, setEtapaCultivo] = useState('CRECIMIENTO');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaTipo, setMediaTipo] = useState<'IMAGEN' | 'VIDEO' | 'NINGUNO'>('NINGUNO');
  const [uploading, setUploading] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isPaidUser = tieneSuscripcionActiva(currentUser);

  const openUpgrade = (reason: string) => {
    setUpgradeReason(reason);
    setUpgradeOpen(true);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Subida híbrida (Cloudflare R2 URL prefirmada o fallback local)
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const presignRes = await fetch('/api/upload/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, contentType: file.type }),
      });
      const presignData = await presignRes.json();

      if (presignData.mode === 'r2' && presignData.uploadUrl) {
        await fetch(presignData.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        });
        setMediaUrl(presignData.publicUrl);
        setMediaTipo(file.type.startsWith('video/') ? 'VIDEO' : 'IMAGEN');
        showToast('Archivo subido a Cloudflare R2 correctamente.');
      } else {
        const fd = new FormData();
        fd.append('file', file);
        const localRes = await fetch('/api/upload', {
          method: 'POST',
          body: fd,
        });
        const localData = await localRes.json();
        if (localData.url) {
          setMediaUrl(localData.url);
          setMediaTipo(localData.mediaTipo || 'IMAGEN');
          showToast('Archivo cargado correctamente.');
        } else {
          showToast(localData.error || 'Error al subir archivo.');
        }
      }
    } catch {
      showToast('No se pudo subir el archivo multimedia.');
    } finally {
      setUploading(false);
    }
  }

  function handleCrearPublicacion(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await crearPublicacionAction({
        titulo,
        contenido,
        siembraId: siembraId || null,
        etapaCultivo,
        mediaUrl,
        mediaTipo,
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      setTitulo('');
      setContenido('');
      setMediaUrl(null);
      setMediaTipo('NINGUNO');
      showToast('¡Publicación agroalimentaria publicada en el feed!');
      window.location.reload();
    });
  }

  function handleEnviarComentario(pubId: string) {
    const texto = (commentDrafts[pubId] || '').trim();
    if (!texto) return;
    startTransition(async () => {
      const res = await crearComentarioAction({ publicacionId: pubId, texto });
      if (res.error) {
        showToast(res.error);
        return;
      }
      if (res.comentario) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === pubId
              ? { ...p, comentarios: [...p.comentarios, res.comentario!] }
              : p
          )
        );
        setCommentDrafts((prev) => ({ ...prev, [pubId]: '' }));
      }
    });
  }

  function handleEnviarCalificacion(e: React.FormEvent) {
    e.preventDefault();
    if (!ratingTarget) return;
    startTransition(async () => {
      const res = await calificarAgricultorAction({
        agricultorId: ratingTarget.agricultorId,
        estrellas: ratingStars,
        comentario: ratingComment,
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      setPosts((prev) =>
        prev.map((p) =>
          p.autor.id === ratingTarget.agricultorId
            ? {
                ...p,
                autor: {
                  ...p.autor,
                  promedioEstrellas: res.promedio ?? p.autor.promedioEstrellas,
                  totalResenas: res.totalResenas ?? p.autor.totalResenas + 1,
                },
              }
            : p
        )
      );
      setRatingTarget(null);
      setRatingComment('');
      setRatingStars(5);
      showToast('¡Calificación registrada y promedio actualizado!');
    });
  }

  function handleConfirmarInteres(e: React.FormEvent) {
    e.preventDefault();
    if (!interestTarget) return;
    startTransition(async () => {
      const res = await registrarInteresAction({
        agricultorId: interestTarget.autor.id,
        siembraId: interestTarget.siembra?.id || null,
        mensajeInicial: interestMsg,
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      setPosts((prev) =>
        prev.map((p) =>
          p.id === interestTarget.id
            ? {
                ...p,
                usuarioInteresado: true,
                totalInteresados: res.alreadyExists
                  ? p.totalInteresados
                  : p.totalInteresados + 1,
              }
            : p
        )
      );
      setInterestTarget(null);
      showToast('Interés comercial registrado. Puedes contactar al agricultor.');
    });
  }

  const rubrosActivos = resumenRubros.filter((r) => r.totalParcelas > 0);
  const conteoColores: Record<ColorSemaforo4, number> = {
    VERDE: rubrosActivos.filter((r) => r.semaforo.color === 'VERDE').length,
    AMARILLO: rubrosActivos.filter((r) => r.semaforo.color === 'AMARILLO').length,
    ROJO: rubrosActivos.filter((r) => r.semaforo.color === 'ROJO').length,
    NARANJA: rubrosActivos.filter((r) => r.semaforo.color === 'NARANJA').length,
  };

  const filteredPosts = posts.filter((p) => {
    if (filtroColor !== 'TODOS' && p.semaforo?.color !== filtroColor) return false;
    if (filtroRubro !== 'TODOS' && p.siembra?.rubroId !== filtroRubro) return false;
    return true;
  });

  const canPost =
    currentUser?.role === 'AGRICULTOR' || currentUser?.role === 'SUPER_ADMIN';

  return (
    <div className="space-y-6">
      {/* Notificación flotante (z-40) */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-40 max-w-sm bg-emerald-900 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2.5 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 text-lime-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Encabezado Hero Compacto + Semáforo de 4 Colores Interactivo */}
      <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <Sprout className="w-3.5 h-3.5" />
              Innova Venezuela 2026 • Abastecimiento en Tiempo Real
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-emerald-950 mt-2">
              Red Social Agrícola & Semáforo Territorial
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Conecta agricultores y comerciantes mediante GPS, reportes visuales de siembra y alertas de 4 colores.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href="/mapa"
              className="btn-lighting px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2"
            >
              <MapPin className="w-4 h-4" />
              Ver Mapa GPS
            </Link>
            <Link
              href="/semaforo"
              className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#DCECE1] bg-[#F6FAF7] text-emerald-900 hover:bg-emerald-50 transition-colors"
            >
              Tablero 4 Colores
            </Link>
          </div>
        </div>

        {/* 4 Tarjetas interactivas de estado del Semáforo */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {(
            [
              {
                color: 'VERDE' as const,
                emoji: '🟢',
                titulo: 'Verde • Óptimo',
                desc: 'Equilibrio oferta/demanda',
                activeCls: 'ring-2 ring-emerald-500 bg-emerald-50',
                baseCls: 'bg-emerald-50/50 border-emerald-200 text-emerald-900',
              },
              {
                color: 'AMARILLO' as const,
                emoji: '🟡',
                titulo: 'Amarillo • Alerta',
                desc: 'Demanda en alza',
                activeCls: 'ring-2 ring-amber-500 bg-amber-50',
                baseCls: 'bg-amber-50/50 border-amber-200 text-amber-900',
              },
              {
                color: 'ROJO' as const,
                emoji: '🔴',
                titulo: 'Rojo • Escasez',
                desc: 'Desabastecimiento crítico',
                activeCls: 'ring-2 ring-red-500 bg-red-50',
                baseCls: 'bg-red-50/50 border-red-200 text-red-900',
              },
              {
                color: 'NARANJA' as const,
                emoji: '🟠',
                titulo: 'Naranja • Sobreoferta',
                desc: 'Saturación • Movilizar carga',
                activeCls: 'ring-2 ring-orange-500 bg-orange-50',
                baseCls: 'bg-orange-50/50 border-orange-200 text-orange-900',
              },
            ] as const
          ).map((item) => {
            const active = filtroColor === item.color;
            return (
              <button
                key={item.color}
                onClick={() =>
                  setFiltroColor(active ? 'TODOS' : item.color)
                }
                className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${item.baseCls} ${
                  active ? item.activeCls : 'hover:shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">
                    {item.emoji} {item.titulo}
                  </span>
                  <span className="text-lg font-extrabold">
                    {conteoColores[item.color]}
                  </span>
                </div>
                <p className="text-[11px] opacity-80 mt-1 truncate">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Layout Principal: Feed (izquierda/centro) + Resumen lateral (derecha) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* Caja de Publicación Rápida (Solo Agricultores / Superadmin) */}
          {canPost ? (
            <form
              onSubmit={handleCrearPublicacion}
              className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-3">
                <img
                  src={currentUser?.avatarUrl || '/images/avatar-farmer-1.svg'}
                  alt={currentUser?.name || 'Agricultor'}
                  className="w-11 h-11 shrink-0 rounded-full object-cover border border-emerald-200"
                />
                <div className="min-w-0">
                  <p className="font-bold text-sm text-emerald-950 truncate">
                    Diario de Cultivo — {currentUser?.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Comparte avances de siembra, fotos o videos con comerciantes cercanos
                  </p>
                </div>
              </div>

              <input
                type="text"
                required
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej: Cosecha de Papa Andina lista para despacho en Mérida..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />

              <textarea
                required
                rows={3}
                value={contenido}
                onChange={(e) => setContenido(e.target.value)}
                placeholder="Describe calidad, toneladas disponibles, humedad, control biológico o fecha de corte..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Vincular Parcela GPS
                  </label>
                  <select
                    value={siembraId}
                    onChange={(e) => setSiembraId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-white text-sm"
                  >
                    <option value="">Sin parcela específica</option>
                    {misSiembras.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.rubroNombre} — {s.nombreParcela} ({s.estado})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Etapa del Cultivo
                  </label>
                  <select
                    value={etapaCultivo}
                    onChange={(e) => setEtapaCultivo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-white text-sm"
                  >
                    {ETAPAS_CULTIVO.map((et) => (
                      <option key={et.value} value={et.value}>
                        {et.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {mediaUrl && (
                <div className="relative rounded-xl overflow-hidden border border-[#DCECE1] bg-slate-50">
                  {mediaTipo === 'VIDEO' ? (
                    <video
                      src={mediaUrl}
                      controls
                      className="w-full aspect-video object-cover"
                    />
                  ) : (
                    <img
                      src={mediaUrl}
                      alt="Vista previa"
                      className="w-full max-h-64 object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMediaUrl(null);
                      setMediaTipo('NINGUNO');
                    }}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/70 text-white hover:bg-slate-900 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DCECE1]">
                {isPaidUser ? (
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] hover:bg-emerald-50 text-emerald-800 text-xs font-semibold cursor-pointer">
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                    <span>{uploading ? 'Subiendo...' : 'Subir Foto / Video'}</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      openUpgrade(
                        'La carga de fotos y videos de campo está bloqueada en el Plan Gratuito.'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Foto / Video (Plan PRO)</span>
                  </button>
                )}

                <button
                  type="submit"
                  disabled={isPending || uploading}
                  className="btn-lighting px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{isPending ? 'Publicando...' : 'Publicar en Feed'}</span>
                </button>
              </div>
            </form>
          ) : !currentUser ? (
            <div className="bg-white border border-[#DCECE1] rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <p className="text-sm text-slate-700">
                ¿Eres <strong>Agricultor</strong> o <strong>Comerciante</strong>? Inicia sesión para publicar cosechas, marcar lotes de interés y calificar con estrellas.
              </p>
              <Link
                href="/login"
                className="btn-lighting px-4 py-2 rounded-xl text-xs font-bold shrink-0"
              >
                Iniciar Sesión / Demo
              </Link>
            </div>
          ) : null}

          {/* Barra de Filtros */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#DCECE1] rounded-2xl px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
              <Filter className="w-4 h-4 text-emerald-700" />
              <span>Filtrar publicaciones ({filteredPosts.length})</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filtroRubro}
                onChange={(e) => setFiltroRubro(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-xs font-semibold text-slate-700"
              >
                <option value="TODOS">Todos los rubros</option>
                {resumenRubros.map((r) => (
                  <option key={r.rubroId} value={r.rubroId}>
                    {r.nombre}
                  </option>
                ))}
              </select>
              {(filtroColor !== 'TODOS' || filtroRubro !== 'TODOS') && (
                <button
                  onClick={() => {
                    setFiltroColor('TODOS');
                    setFiltroRubro('TODOS');
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          </div>

          {/* Tarjetas del Feed Social */}
          {filteredPosts.length === 0 ? (
            <div className="bg-white border border-[#DCECE1] rounded-2xl p-10 text-center text-slate-500">
              No hay publicaciones que coincidan con el filtro seleccionado.
            </div>
          ) : (
            filteredPosts.map((post) => {
              const isPro =
                post.autor.estadoSuscripcion !== 'VENCIDA' &&
                (post.autor.planSuscripcion === 'PRO_MENSUAL' ||
                  post.autor.planSuscripcion === 'EMPRESARIAL');
              const commentsVisible = !!openComments[post.id];

              return (
                <article
                  key={post.id}
                  className="bg-white border border-[#DCECE1] rounded-2xl shadow-sm overflow-hidden"
                >
                  {/* Cabecera con Avatar protegido (shrink-0) y truncate */}
                  <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={post.autor.avatarUrl || '/images/avatar-farmer-1.svg'}
                        alt={post.autor.name}
                        className="w-10 h-10 md:w-11 md:h-11 shrink-0 rounded-full object-cover border border-emerald-200"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h2 className="font-bold text-sm md:text-base text-emerald-950 truncate">
                            {post.autor.name}
                          </h2>
                          {isPro && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 shrink-0">
                              <Crown className="w-3 h-3" />
                              {post.autor.planSuscripcion === 'EMPRESARIAL'
                                ? 'EMPRESARIAL'
                                : 'PRO'}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-0.5">
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            {post.autor.promedioEstrellas.toFixed(1)} (
                            {post.autor.totalResenas})
                          </span>
                          {post.siembra && (
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              {post.siembra.estado}, {post.siembra.municipio}
                            </span>
                          )}
                          {post.distanciaKm !== null && (
                            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                              a {post.distanciaKm} km
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {post.semaforo && (
                      <span
                        className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${post.semaforo.badgeClass}`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${post.semaforo.dotClass}`}
                        />
                        {post.semaforo.etiquetaCorta}
                      </span>
                    )}
                  </div>

                  {/* Contenido textual */}
                  <div className="px-4 sm:px-5 pb-3 space-y-2">
                    <h3 className="font-bold text-base text-slate-900">
                      {post.titulo}
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {post.contenido}
                    </p>

                    {/* Metadatos de Siembra GPS */}
                    {post.siembra && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#F6FAF7] border border-[#DCECE1] text-emerald-900">
                          <Sprout className="w-3.5 h-3.5 text-emerald-700" />
                          {post.siembra.rubroNombre} • {etiquetaEtapa(post.etapaCultivo)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#F6FAF7] border border-[#DCECE1] text-amber-900">
                          <Scale className="w-3.5 h-3.5 text-[#854D0E]" />
                          {post.siembra.toneladasEstimadas} Tn • ${post.siembra.precioEstimadoUsdKg}/kg
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-[#F6FAF7] border border-[#DCECE1] text-slate-700">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          Cosecha: {post.siembra.fechaEstimadaCosecha}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Visor Multimedia Responsive */}
                  {post.mediaUrl && post.mediaTipo !== 'NINGUNO' && (
                    <div className="w-full bg-emerald-50/40 border-y border-[#DCECE1]">
                      {post.mediaTipo === 'VIDEO' ? (
                        <video
                          src={post.mediaUrl}
                          controls
                          className="w-full aspect-video object-cover"
                        />
                      ) : (
                        <img
                          src={post.mediaUrl}
                          alt={post.titulo}
                          className="w-full max-h-[460px] object-cover"
                        />
                      )}
                    </div>
                  )}

                  {/* Barra de Acciones con botones Lighting */}
                  <div className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          if (!currentUser) {
                            showToast('Inicia sesión para calificar al agricultor.');
                            return;
                          }
                          setRatingTarget({
                            agricultorId: post.autor.id,
                            agricultorNombre: post.autor.name,
                          });
                        }}
                        className="btn-lighting-amber px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 fill-white" />
                        <span>Calificar (1-5 ⭐)</span>
                      </button>

                      <button
                        onClick={() =>
                          setOpenComments((prev) => ({
                            ...prev,
                            [post.id]: !prev[post.id],
                          }))
                        }
                        className="px-3.5 py-2 rounded-xl text-xs font-bold border border-[#DCECE1] bg-[#F6FAF7] text-emerald-900 hover:bg-emerald-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Comentar ({post.comentarios.length})</span>
                      </button>
                    </div>

                    {/* Botón Me Interesa (Comerciantes / Superadmin) */}
                    {(!currentUser ||
                      currentUser.role === 'COMERCIANTE' ||
                      currentUser.role === 'SUPER_ADMIN') && (
                      <button
                        onClick={() => {
                          if (!currentUser) {
                            showToast(
                              'Inicia sesión como Comerciante para marcar interés en este lote.'
                            );
                            return;
                          }
                          if (!isPaidUser) {
                            openUpgrade(
                              'El contacto directo ("Me Interesa", teléfono y WhatsApp) requiere Plan PRO o Empresarial.'
                            );
                            return;
                          }
                          setInterestTarget(post);
                        }}
                        className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          !isPaidUser
                            ? 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
                            : post.usuarioInteresado
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'btn-lighting'
                        }`}
                      >
                        {!isPaidUser ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : (
                          <HeartHandshake className="w-4 h-4" />
                        )}
                        <span>
                          {!isPaidUser
                            ? 'Me Interesa (PRO)'
                            : post.usuarioInteresado
                              ? `Interés registrado (${post.totalInteresados})`
                              : `Me Interesa (${post.totalInteresados})`}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Panel de Comentarios en tiempo real */}
                  {commentsVisible && (
                    <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-[#DCECE1] bg-[#F6FAF7]/70 space-y-3">
                      {post.comentarios.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          Sé el primero en comentar sobre este lote.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {post.comentarios.map((c) => (
                            <div
                              key={c.id}
                              className="flex items-start gap-2.5 bg-white p-3 rounded-xl border border-[#DCECE1]"
                            >
                              <img
                                src={c.autorAvatar || '/images/avatar-merchant-1.svg'}
                                alt={c.autorNombre}
                                className="w-8 h-8 shrink-0 rounded-full object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-emerald-950 truncate">
                                    {c.autorNombre}
                                  </span>
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 shrink-0">
                                    {c.autorRol}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-700 mt-1">
                                  {c.texto}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {currentUser ? (
                        isPaidUser ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={commentDrafts[post.id] || ''}
                              onChange={(e) =>
                                setCommentDrafts((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleEnviarComentario(post.id);
                                }
                              }}
                              placeholder="Escribe una consulta sobre calidad, flete o disponibilidad..."
                              className="flex-1 px-3 py-2 rounded-xl border border-[#DCECE1] bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                            <button
                              onClick={() => handleEnviarComentario(post.id)}
                              disabled={isPending}
                              className="btn-lighting px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer"
                            >
                              Enviar
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                            <span className="inline-flex items-center gap-1.5 font-semibold">
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                              Comentar en el feed requiere Plan PRO o Empresarial.
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                openUpgrade(
                                  'Participar en la sección de comentarios está reservado para Plan PRO y Empresarial.'
                                )
                              }
                              className="btn-lighting-amber px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              Mejorar Plan
                            </button>
                          </div>
                        )
                      ) : (
                        <p className="text-xs text-slate-500">
                          <Link
                            href="/login"
                            className="text-emerald-700 font-bold underline"
                          >
                            Inicia sesión
                          </Link>{' '}
                          para participar en los comentarios.
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        {/* Columna Lateral: Estado Rápido de Rubros */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-sm text-emerald-950">
                Semáforo por Rubro (Nacional)
              </h2>
              <Link
                href="/semaforo"
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Ver detalle
              </Link>
            </div>
            <div className="space-y-2.5">
              {rubrosActivos.map((r) => (
                <div
                  key={r.rubroId}
                  className="p-3 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]/70 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-slate-900 truncate">
                      {r.nombre}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Oferta: {r.ofertaTotalTn} Tn / Ref: {r.demandaReferenciaTn} Tn
                    </p>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold border ${r.semaforo.badgeClass}`}
                  >
                    {r.semaforo.color} ({r.semaforo.ratioPorcentaje}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-800 to-lime-700 text-white rounded-2xl p-5 shadow-sm space-y-2.5">
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-300 shrink-0" />
              <h3 className="font-bold text-sm">
                {isPaidUser ? 'Tu Plan Verificado Activo' : 'Desbloquea Plan PRO / Empresarial'}
              </h3>
            </div>
            <p className="text-xs text-emerald-50 leading-relaxed">
              {isPaidUser
                ? 'Disfrutas de GPS exacto, contacto directo, comentarios, fotos/videos y prioridad en el feed.'
                : 'Activa ubicación GPS exacta, contacto directo, comentarios, fotos/videos y prioridad en recomendaciones.'}
            </p>
            <button
              type="button"
              onClick={() =>
                openUpgrade(
                  isPaidUser
                    ? 'Renueva o sube a Plan Empresarial mediante transferencia bancaria.'
                    : 'Elige Plan PRO ($19.99/mes) o Empresarial ($49.00/mes) para desbloquear todas las funciones.'
                )
              }
              className="inline-block mt-1 px-4 py-2 rounded-xl bg-white text-emerald-900 font-bold text-xs hover:bg-emerald-50 transition-colors cursor-pointer"
            >
              Mejorar Plan
            </button>
          </div>
        </aside>
      </div>

      {/* MODAL MEJORAR PLAN + TRANSFERENCIA BANCARIA (z-50) */}
      <UpgradePlanModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        currentPlan={currentUser?.planSuscripcion}
        reason={upgradeReason}
      />

      {/* MODAL CALIFICAR (z-50 Zero-Overlap) */}
      {ratingTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleEnviarCalificacion}
            className="bg-white border border-[#DCECE1] rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-base text-emerald-950 truncate">
                Calificar a {ratingTarget.agricultorNombre}
              </h3>
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRatingStars(num)}
                  className="p-1 transition-transform hover:scale-110 cursor-pointer"
                >
                  <Star
                    className={`w-9 h-9 ${
                      num <= ratingStars
                        ? 'fill-amber-400 text-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-center text-xs font-semibold text-amber-700">
              Puntuación seleccionada: {ratingStars} de 5 estrellas
            </p>

            <textarea
              rows={3}
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder="Reseña verificada: calidad del producto, puntualidad, transparencia..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold border border-[#DCECE1] text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="btn-lighting-amber px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
              >
                {isPending ? 'Guardando...' : 'Guardar Calificación'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ME INTERESA (z-50 Zero-Overlap) */}
      {interestTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmarInteres}
            className="bg-white border border-[#DCECE1] rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-base text-emerald-950 truncate">
                Interés Comercial en Lote
              </h3>
              <button
                type="button"
                onClick={() => setInterestTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F6FAF7] border border-[#DCECE1] space-y-1 text-xs">
              <p className="font-bold text-emerald-950">
                {interestTarget.autor.name}
              </p>
              {interestTarget.siembra && (
                <p className="text-slate-600">
                  {interestTarget.siembra.rubroNombre} •{' '}
                  {interestTarget.siembra.toneladasEstimadas} Tn • $
                  {interestTarget.siembra.precioEstimadoUsdKg}/kg
                </p>
              )}
              {interestTarget.autor.telefono && (
                <p className="inline-flex items-center gap-1 font-semibold text-emerald-700 pt-1">
                  <Phone className="w-3.5 h-3.5" />
                  Contacto directo: {interestTarget.autor.telefono}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mensaje inicial para el agricultor
              </label>
              <textarea
                rows={3}
                required
                value={interestMsg}
                onChange={(e) => setInterestMsg(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInterestTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold border border-[#DCECE1] text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="btn-lighting px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
              >
                {isPending ? 'Enviando...' : 'Confirmar Interés'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
