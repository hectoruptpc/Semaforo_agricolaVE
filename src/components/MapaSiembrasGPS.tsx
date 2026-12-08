'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMapEvents,
  useMap,
} from 'react-leaflet';
import {
  LocateFixed,
  MapPin,
  Star,
  Crown,
  PlusCircle,
  HeartHandshake,
  CheckCircle2,
  X,
  Phone,
  Sprout,
  Lock,
} from 'lucide-react';
import UpgradePlanModal from './UpgradePlanModal';
import { tieneSuscripcionActiva } from '@/lib/permissions';
import type { SiembraEnriquecida } from '@/lib/queries';
import type { Rubro } from '@/db/schema';
import {
  calcularDistanciaKm,
  calcularPuntajeRecomendacion,
  ESTADOS_VENEZUELA,
  ETAPAS_CULTIVO,
  etiquetaEtapa,
  type ColorSemaforo4,
} from '@/lib/agro-logic';
import {
  registrarSiembraGpsAction,
  registrarInteresAction,
} from '@/app/actions/social';

interface MapUser {
  id: string;
  name: string;
  role: string;
  planSuscripcion: string;
  estadoSuscripcion: string;
  latitud: number | null;
  longitud: number | null;
}

function MapClickHandler({
  onSelect,
}: {
  onSelect: (lat: number, lon: number) => void;
}) {
  useMapEvents({
    click(e) {
      onSelect(
        Number(e.latlng.lat.toFixed(5)),
        Number(e.latlng.lng.toFixed(5))
      );
    },
  });
  return null;
}

function FlyToPoint({ center }: { center: [number, number] | null }) {
  const map = useMap();
  if (center) {
    map.setView(center, 9, { animate: true });
  }
  return null;
}

export default function MapaSiembrasGPS({
  siembras,
  rubros,
  currentUser,
}: {
  siembras: SiembraEnriquecida[];
  rubros: Rubro[];
  currentUser: MapUser | null;
}) {
  const [userPos, setUserPos] = useState<[number, number] | null>(
    currentUser?.latitud && currentUser?.longitud
      ? [currentUser.latitud, currentUser.longitud]
      : null
  );
  const [flyTarget, setFlyTarget] = useState<[number, number] | null>(null);
  const [filtroColor, setFiltroColor] = useState<ColorSemaforo4 | 'TODOS'>('TODOS');
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // Formulario nueva siembra GPS
  const [rubroId, setRubroId] = useState(rubros[0]?.id || '');
  const [nombreParcela, setNombreParcela] = useState('');
  const [estado, setEstado] = useState<string>('Mérida');
  const [municipio, setMunicipio] = useState('');
  const [latitud, setLatitud] = useState<number>(8.75);
  const [longitud, setLongitud] = useState<number>(-70.91);
  const [hectareas, setHectareas] = useState('5');
  const [toneladas, setToneladas] = useState('40');
  const [precio, setPrecio] = useState('0.75');
  const [etapa, setEtapa] = useState<
    'PREPARACION' | 'SIEMBRA' | 'CRECIMIENTO' | 'FLORACION' | 'COSECHA_LISTA'
  >('SIEMBRA');
  const [fechaCosecha, setFechaCosecha] = useState('2027-02-15');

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

  function handleUsarMiGps(paraRegistro = false) {
    if (!navigator.geolocation) {
      showToast('Tu navegador no soporta geolocalización GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lon = Number(pos.coords.longitude.toFixed(5));
        setUserPos([lat, lon]);
        setFlyTarget([lat, lon]);
        if (paraRegistro) {
          setLatitud(lat);
          setLongitud(lon);
        }
        showToast(`GPS actualizado: ${lat}, ${lon}`);
      },
      () => {
        showToast(
          'No se pudo obtener el GPS del dispositivo. Puedes hacer clic directamente en el mapa.'
        );
      }
    );
  }

  // Recalcular distancias y orden del recomendador en tiempo real cuando cambia userPos
  const siembrasOrdenadas = useMemo(() => {
    return siembras
      .map((s) => {
        const distanciaKm = userPos
          ? calcularDistanciaKm(userPos[0], userPos[1], s.latitud, s.longitud)
          : s.distanciaKm;
        const puntaje = calcularPuntajeRecomendacion({
          distanciaKm,
          promedioEstrellas: s.agricultorEstrellas,
          planSuscripcion: s.agricultorPlan,
          estadoSuscripcion: s.agricultorEstadoSuscripcion,
        });
        return { ...s, distanciaKm, puntajeRecomendacion: puntaje };
      })
      .filter((s) =>
        filtroColor === 'TODOS' ? true : s.semaforo.color === filtroColor
      )
      .sort((a, b) => b.puntajeRecomendacion - a.puntajeRecomendacion);
  }, [siembras, userPos, filtroColor]);

  function handleRegistrarSiembra(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await registrarSiembraGpsAction({
        rubroId,
        nombreParcela,
        estado,
        municipio,
        latitud,
        longitud,
        hectareas: Number(hectareas),
        toneladasEstimadas: Number(toneladas),
        precioEstimadoUsdKg: Number(precio),
        etapaActual: etapa,
        fechaEstimadaCosecha: fechaCosecha,
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      setShowRegisterModal(false);
      showToast('¡Parcela GPS registrada! Actualizando semáforo territorial...');
      window.location.reload();
    });
  }

  function handleInteresRapido(s: SiembraEnriquecida) {
    startTransition(async () => {
      const res = await registrarInteresAction({
        agricultorId: s.agricultorId,
        siembraId: s.id,
        mensajeInicial: `Interesado en lote ${s.rubroNombre} (${s.toneladasEstimadas} Tn) en ${s.estado}.`,
      });
      if (res.error) {
        showToast(res.error);
      } else {
        showToast(`¡Interés registrado en ${s.nombreParcela}!`);
      }
    });
  }

  const canRegister =
    currentUser?.role === 'AGRICULTOR' || currentUser?.role === 'SUPER_ADMIN';

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-40 max-w-sm bg-emerald-900 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2.5 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 text-lime-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Cabecera y controles GPS */}
      <div className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-emerald-950 flex items-center gap-2">
            <MapPin className="w-6 h-6 text-emerald-700 shrink-0" />
            Mapa GPS de Siembras y Recomendador Inteligente
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pines coloreados con el semáforo de 4 estados. Haz clic en el mapa para fijar coordenadas o usa tu GPS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => handleUsarMiGps(false)}
            className="px-3.5 py-2.5 rounded-xl text-xs font-bold border border-[#DCECE1] bg-[#F6FAF7] text-emerald-900 hover:bg-emerald-50 flex items-center gap-1.5 cursor-pointer"
          >
            <LocateFixed className="w-4 h-4 text-emerald-700" />
            Usar mi GPS actual
          </button>

          {canRegister && (
            <button
              onClick={() => setShowRegisterModal(true)}
              className="btn-lighting px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              Registrar Parcela GPS
            </button>
          )}
        </div>
      </div>

      {/* Aviso de restricción GPS para Plan Gratuito */}
      {!isPaidUser && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-950">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              <strong>Plan Gratuito (Vista Territorial):</strong> Las coordenadas exactas de fincas/haciendas, el cálculo Haversine exacto y el contacto directo (&quot;Me Interesa&quot;) están bloqueados. Mejora a <strong>Plan PRO</strong> o <strong>Empresarial</strong> para ver pines exactos y contactar directamente.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              openUpgrade(
                'Desbloquea pines GPS exactos de fincas/haciendas y contacto directo con Plan PRO o Empresarial.'
              )
            }
            className="btn-lighting-amber px-4 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
          >
            Mejorar Plan
          </button>
        </div>
      )}

      {/* Filtros rápidos de color */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'TODOS', label: 'Todos los estados' },
            { key: 'ROJO', label: '🔴 Rojo (Escasez)' },
            { key: 'AMARILLO', label: '🟡 Amarillo (Alerta)' },
            { key: 'VERDE', label: '🟢 Verde (Óptimo)' },
            { key: 'NARANJA', label: '🟠 Naranja (Sobreoferta)' },
          ] as const
        ).map((f) => (
          <button
            key={f.key}
            onClick={() => setFiltroColor(f.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              filtroColor === f.key
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-700 border-[#DCECE1] hover:bg-emerald-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Mapa Aislado (z-10, isolation: isolate) + Lista Recomendada */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white border border-[#DCECE1] rounded-2xl p-2 shadow-sm">
          <div className="leaflet-container-isolated h-[460px] md:h-[560px] w-full rounded-xl overflow-hidden">
            <MapContainer
              center={[8.5, -67.5]}
              zoom={6}
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom
            >
              <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FlyToPoint center={flyTarget} />
              <MapClickHandler
                onSelect={(lat, lon) => {
                  setLatitud(lat);
                  setLongitud(lon);
                  if (canRegister) {
                    showToast(
                      `Coordenadas capturadas (${lat}, ${lon}). Pulsa "Registrar Parcela GPS" para guardar.`
                    );
                  } else {
                    setUserPos([lat, lon]);
                    showToast(
                      `Ubicación de referencia fijada (${lat}, ${lon}). Distancias recalculadas.`
                    );
                  }
                }}
              />

              {/* Marcador de ubicación del usuario */}
              {userPos && (
                <CircleMarker
                  center={userPos}
                  radius={9}
                  pathOptions={{
                    color: '#1D4ED8',
                    fillColor: '#3B82F6',
                    fillOpacity: 0.9,
                    weight: 3,
                  }}
                >
                  <Popup>
                    <strong>Tu ubicación GPS de referencia</strong>
                    <br />
                    {userPos[0]}, {userPos[1]}
                  </Popup>
                </CircleMarker>
              )}

              {/* Pines coloreados según el semáforo de 4 colores (exactos solo en Plan PRO/Empresarial) */}
              {isPaidUser &&
                siembrasOrdenadas.map((s) => (
                <CircleMarker
                  key={s.id}
                  center={[s.latitud, s.longitud]}
                  radius={12}
                  pathOptions={{
                    color: '#FFFFFF',
                    weight: 2.5,
                    fillColor: s.semaforo.hexColor,
                    fillOpacity: 0.92,
                  }}
                >
                  <Popup>
                    <div className="space-y-1 min-w-[200px]">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-emerald-950 text-sm">
                          {s.rubroNombre}
                        </strong>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${s.semaforo.badgeClass}`}
                        >
                          {s.semaforo.color}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 m-0">
                        {s.nombreParcela}
                      </p>
                      <p className="text-xs text-slate-600 m-0">
                        {s.agricultorNombre} • ⭐ {s.agricultorEstrellas.toFixed(1)}
                      </p>
                      <p className="text-xs text-slate-700 m-0">
                        {s.toneladasEstimadas} Tn • {s.hectareas} ha • $
                        {s.precioEstimadoUsdKg}/kg
                      </p>
                      <p className="text-[11px] text-slate-500 m-0">
                        {s.estado}, {s.municipio}
                        {s.distanciaKm !== null ? ` • a ${s.distanciaKm} km` : ''}
                      </p>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          </div>
        </div>

        {/* Motor de Recomendación Inteligente (GPS + Estrellas + PRO) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-white border border-[#DCECE1] rounded-2xl p-4 shadow-sm">
            <h2 className="font-bold text-sm text-emerald-950 flex items-center gap-2">
              <Sprout className="w-4 h-4 text-emerald-700" />
              Recomendados (Cercanía GPS + Mejor Calificación)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ordenados por fórmula Haversine, estrellas verificadas y sello PRO.
            </p>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {siembrasOrdenadas.map((s) => {
              const isPro =
                s.agricultorEstadoSuscripcion !== 'VENCIDA' &&
                (s.agricultorPlan === 'PRO_MENSUAL' ||
                  s.agricultorPlan === 'EMPRESARIAL');
              return (
                <div
                  key={s.id}
                  onClick={() => setFlyTarget([s.latitud, s.longitud])}
                  className="bg-white border border-[#DCECE1] hover:border-emerald-400 rounded-2xl p-4 shadow-xs transition-all cursor-pointer space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={s.agricultorAvatar || '/images/avatar-farmer-1.svg'}
                        alt={s.agricultorNombre}
                        className="w-10 h-10 shrink-0 rounded-full object-cover border border-emerald-200"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-sm text-emerald-950 truncate">
                            {s.rubroNombre}
                          </p>
                          {isPro && (
                            <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-600 truncate">
                          {s.agricultorNombre}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold border ${s.semaforo.badgeClass}`}
                    >
                      {s.semaforo.color}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      {s.agricultorEstrellas.toFixed(1)}
                    </span>
                    {s.distanciaKm !== null && (
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        a {s.distanciaKm} km
                      </span>
                    )}
                    <span>
                      {s.estado} • {s.toneladasEstimadas} Tn • $
                      {s.precioEstimadoUsdKg}/kg
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DCECE1]">
                    <span className="text-[11px] font-medium text-slate-500 truncate">
                      {etiquetaEtapa(s.etapaActual)} • Cosecha:{' '}
                      {s.fechaEstimadaCosecha}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {s.agricultorTelefono && (
                        <span
                          title={s.agricultorTelefono}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"
                        >
                          <Phone className="w-3 h-3" />
                        </span>
                      )}
                      {currentUser &&
                        (currentUser.role === 'COMERCIANTE' ||
                          currentUser.role === 'SUPER_ADMIN') && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isPaidUser) {
                                openUpgrade(
                                  'El botón "Me Interesa" y el contacto directo requieren Plan PRO o Empresarial.'
                                );
                                return;
                              }
                              handleInteresRapido(s);
                            }}
                            disabled={isPending}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                              isPaidUser
                                ? 'btn-lighting'
                                : 'bg-amber-50 text-amber-900 border border-amber-300'
                            }`}
                          >
                            {isPaidUser ? (
                              <HeartHandshake className="w-3.5 h-3.5" />
                            ) : (
                              <Lock className="w-3 h-3" />
                            )}
                            {isPaidUser ? 'Me interesa' : 'PRO'}
                          </button>
                        )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* MODAL REGISTRAR PARCELA GPS (z-50 Zero-Overlap) */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRegistrarSiembra}
            className="bg-white border border-[#DCECE1] rounded-2xl w-full max-w-lg max-h-[90dvh] overflow-y-auto p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-emerald-950">
                Registrar Nueva Siembra GPS
              </h3>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rubro Agrícola
                </label>
                <select
                  value={rubroId}
                  onChange={(e) => setRubroId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                >
                  {rubros.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nombre}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre de la Parcela
                </label>
                <input
                  required
                  value={nombreParcela}
                  onChange={(e) => setNombreParcela(e.target.value)}
                  placeholder="Ej: Lote La Cumbre Norte"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Estado
                </label>
                <select
                  value={estado}
                  onChange={(e) => setEstado(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                >
                  {ESTADOS_VENEZUELA.map((est) => (
                    <option key={est} value={est}>
                      {est}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Municipio
                </label>
                <input
                  required
                  value={municipio}
                  onChange={(e) => setMunicipio(e.target.value)}
                  placeholder="Ej: Rangel"
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Latitud GPS
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={latitud}
                  onChange={(e) => setLatitud(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Longitud GPS
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={longitud}
                  onChange={(e) => setLongitud(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleUsarMiGps(true)}
              className="w-full py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LocateFixed className="w-4 h-4" />
              Capturar coordenadas con mi GPS actual
            </button>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hectáreas
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={hectareas}
                  onChange={(e) => setHectareas(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Toneladas Est.
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={toneladas}
                  onChange={(e) => setToneladas(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Precio $/kg
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Etapa Actual
                </label>
                <select
                  value={etapa}
                  onChange={(e) =>
                    setEtapa(
                      e.target.value as
                        | 'PREPARACION'
                        | 'SIEMBRA'
                        | 'CRECIMIENTO'
                        | 'FLORACION'
                        | 'COSECHA_LISTA'
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                >
                  {ETAPAS_CULTIVO.map((et) => (
                    <option key={et.value} value={et.value}>
                      {et.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fecha Estimada Cosecha
                </label>
                <input
                  type="date"
                  required
                  value={fechaCosecha}
                  onChange={(e) => setFechaCosecha(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold border border-[#DCECE1] text-slate-600 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="btn-lighting px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
              >
                {isPending ? 'Guardando...' : 'Guardar Siembra GPS'}
              </button>
            </div>
          </form>
        </div>
      )}
      <UpgradePlanModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        currentPlan={currentUser?.planSuscripcion}
        reason={upgradeReason}
      />
    </div>
  );
}
