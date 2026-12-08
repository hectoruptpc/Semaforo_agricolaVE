'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  LocateFixed,
  Crown,
  Star,
  CheckCircle2,
  Save,
  HeartHandshake,
  Sprout,
  MapPin,
  Calendar,
  Clock,
  Scale,
  PlusCircle,
  Loader2,
  Trash2,
  Sparkles,
  Tractor,
  SlidersHorizontal,
  Lock,
} from 'lucide-react';
import UpgradePlanModal from './UpgradePlanModal';
import { tieneSuscripcionActiva } from '@/lib/permissions';
import type { User } from '@/db/schema';
import type { RubroSemaforoResumen, SiembraEnriquecida } from '@/lib/queries';
import {
  ESTADOS_VENEZUELA,
  MUNICIPIOS_POR_ESTADO,
  ETAPAS_CULTIVO,
  etiquetaEtapa,
  evaluarSemaforo4Colores,
  obtenerResultadoPorColor,
  detectarEstadoCercanoVE,
  normalizarEstadoVE,
  sumarDiasFecha,
  type ColorSemaforo4,
} from '@/lib/agro-logic';
import {
  actualizarPerfilAction,
  registrarSiembraGpsAction,
  actualizarColorSiembraAction,
  eliminarMiSiembraAction,
} from '@/app/actions/social';

interface InteresDetalle {
  id: string;
  estadoInteres: string;
  mensajeInicial: string | null;
  contraparteNombre: string;
  contraparteTelefono: string | null;
  parcelaNombre: string | null;
}

type PerfilTab = 'siembras' | 'finca' | 'intereses';

export default function PerfilClient({
  user,
  intereses,
  misSiembras,
  resumenRubros,
}: {
  user: User;
  intereses: InteresDetalle[];
  misSiembras: SiembraEnriquecida[];
  resumenRubros: RubroSemaforoResumen[];
}) {
  const isFarmerOrAdmin =
    user.role === 'AGRICULTOR' || user.role === 'SUPER_ADMIN';

  const [tab, setTab] = useState<PerfilTab>(
    isFarmerOrAdmin ? 'siembras' : 'finca'
  );

  // Datos de Finca / Perfil
  const [name, setName] = useState(user.name);
  const [role, setRole] = useState<'AGRICULTOR' | 'COMERCIANTE'>(
    user.role === 'COMERCIANTE' ? 'COMERCIANTE' : 'AGRICULTOR'
  );
  const [telefono, setTelefono] = useState(user.telefono || '');
  const [estado, setEstado] = useState(user.estado || 'Mérida');
  const [municipio, setMunicipio] = useState(
    user.municipio || MUNICIPIOS_POR_ESTADO[user.estado || 'Mérida']?.[0] || ''
  );
  const [latitud, setLatitud] = useState<string>(
    user.latitud !== null ? String(user.latitud) : '8.7489'
  );
  const [longitud, setLongitud] = useState<string>(
    user.longitud !== null ? String(user.longitud) : '-70.9189'
  );
  const [locating, setLocating] = useState(false);

  // Formulario Nueva Siembra y Tiempo de Cosecha
  const todayStr = new Date().toISOString().slice(0, 10);
  const defaultRubro = resumenRubros[0];
  const [rubroId, setRubroId] = useState(defaultRubro?.rubroId || '');
  const [nombreParcela, setNombreParcela] = useState('');
  const [hectareas, setHectareas] = useState('4');
  const [toneladas, setToneladas] = useState('35');
  const [precio, setPrecio] = useState('0.80');
  const [etapa, setEtapa] = useState<
    'PREPARACION' | 'SIEMBRA' | 'CRECIMIENTO' | 'FLORACION' | 'COSECHA_LISTA'
  >('SIEMBRA');
  const [fechaSiembra, setFechaSiembra] = useState(todayStr);
  const [diasCosecha, setDiasCosecha] = useState<number>(
    defaultRubro?.cicloDias || 90
  );
  const [colorElegido, setColorElegido] = useState<'AUTO' | ColorSemaforo4>('AUTO');

  const [toast, setToast] = useState<string | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isPaidUser = tieneSuscripcionActiva(user);
  const openUpgrade = (reason: string) => {
    setUpgradeReason(reason);
    setUpgradeOpen(true);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4500);
  };

  // Municipios dinámicos del estado seleccionado
  const municipiosDelEstado = useMemo(() => {
    const base = MUNICIPIOS_POR_ESTADO[estado] || [];
    if (municipio && !base.includes(municipio)) {
      return [municipio, ...base];
    }
    return base;
  }, [estado, municipio]);

  // Fecha estimada de cosecha calculada automáticamente según fecha de siembra + tiempo de cosecha (días)
  const fechaEstimadaCosecha = useMemo(
    () => sumarDiasFecha(fechaSiembra, diasCosecha),
    [fechaSiembra, diasCosecha]
  );

  // Vista previa en tiempo real del Semáforo de 4 Colores (Verde, Amarillo, Rojo, Naranja)
  const rubroSeleccionado = useMemo(
    () => resumenRubros.find((r) => r.rubroId === rubroId) || null,
    [resumenRubros, rubroId]
  );

  const semaforoPreview = useMemo(() => {
    const ofertaProyectada =
      (rubroSeleccionado?.ofertaTotalTn || 0) + (Number(toneladas) || 0);
    const demandaRef = rubroSeleccionado?.demandaReferenciaTn || 100;
    const calculado = evaluarSemaforo4Colores(ofertaProyectada, demandaRef);
    if (colorElegido === 'AUTO') {
      return { calculado, efectivo: calculado };
    }
    return {
      calculado,
      efectivo: obtenerResultadoPorColor(
        colorElegido,
        calculado.ratioPorcentaje,
        true
      ),
    };
  }, [rubroSeleccionado, toneladas, colorElegido]);

  // KPIs de la finca
  const totalHectareas = useMemo(
    () =>
      Number(
        misSiembras.reduce((acc, s) => acc + s.hectareas, 0).toFixed(1)
      ),
    [misSiembras]
  );
  const totalToneladas = useMemo(
    () =>
      Number(
        misSiembras
          .reduce((acc, s) => acc + s.toneladasEstimadas, 0)
          .toFixed(1)
      ),
    [misSiembras]
  );

  // Geocodificación inversa automática (OpenStreetMap Nominatim + fallback Venezuela)
  async function resolverUbicacionDesdeCoordenadas(lat: number, lon: number) {
    setLocating(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&accept-language=es`,
        { headers: { Accept: 'application/json' } }
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data?.address || {};
        const estadoDetectado = normalizarEstadoVE(
          addr.state || addr.region || addr.state_district
        );
        const municipioDetectado =
          addr.county ||
          addr.municipality ||
          addr.city ||
          addr.town ||
          addr.village ||
          '';

        if (estadoDetectado) {
          setEstado(estadoDetectado);
          setMunicipio(
            municipioDetectado
              ? String(municipioDetectado).replace(/^Municipio\s+/i, '')
              : MUNICIPIOS_POR_ESTADO[estadoDetectado]?.[0] || ''
          );
          showToast(
            `Ubicación detectada: ${estadoDetectado}, ${municipioDetectado || MUNICIPIOS_POR_ESTADO[estadoDetectado]?.[0] || 'Centro'}.`
          );
          return;
        }
      }
      throw new Error('Fallback local');
    } catch {
      const cercano = detectarEstadoCercanoVE(lat, lon);
      setEstado(cercano.estado);
      setMunicipio(cercano.municipio);
      showToast(
        `Ubicación estimada en Venezuela: ${cercano.estado}, ${cercano.municipio}.`
      );
    } finally {
      setLocating(false);
    }
  }

  function detectarMiUbicacionGps() {
    if (!navigator.geolocation) {
      showToast('Tu navegador no soporta geolocalización GPS.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lon = Number(pos.coords.longitude.toFixed(5));
        setLatitud(String(lat));
        setLongitud(String(lon));
        await resolverUbicacionDesdeCoordenadas(lat, lon);
      },
      () => {
        setLocating(false);
        showToast(
          'Permiso de GPS denegado. Puedes cambiar el Estado o las coordenadas y pulsar "Actualizar por GPS".'
        );
      }
    );
  }

  function handleEstadoChange(nuevoEstado: string) {
    setEstado(nuevoEstado);
    const lista = MUNICIPIOS_POR_ESTADO[nuevoEstado] || [];
    setMunicipio(lista[0] || '');
  }

  function handleRubroChange(nuevoRubroId: string) {
    setRubroId(nuevoRubroId);
    const r = resumenRubros.find((x) => x.rubroId === nuevoRubroId);
    if (r) {
      setDiasCosecha(r.cicloDias);
    }
  }

  function handleSavePerfil(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await actualizarPerfilAction({
        name,
        role: user.role === 'SUPER_ADMIN' ? undefined : role,
        telefono,
        estado,
        municipio,
        latitud: latitud ? Number(latitud) : null,
        longitud: longitud ? Number(longitud) : null,
      });
      if (res.error) {
        showToast(res.error);
      } else {
        showToast('¡Datos de finca y ubicación GPS actualizados!');
      }
    });
  }

  function handleRegistrarSiembra(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await registrarSiembraGpsAction({
        rubroId,
        nombreParcela,
        estado,
        municipio: municipio || 'Centro',
        latitud: Number(latitud) || 8.7489,
        longitud: Number(longitud) || -70.9189,
        hectareas: Number(hectareas),
        toneladasEstimadas: Number(toneladas),
        precioEstimadoUsdKg: Number(precio),
        etapaActual: etapa,
        fechaSiembra,
        diasCosecha,
        fechaEstimadaCosecha,
        colorManual: colorElegido === 'AUTO' ? null : colorElegido,
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      setNombreParcela('');
      setColorElegido('AUTO');
      showToast(
        '¡Siembra registrada con su tiempo de cosecha y color de semáforo!'
      );
      window.location.reload();
    });
  }

  function handleCambiarColorParcela(
    siembraId: string,
    nuevoColor: ColorSemaforo4 | null
  ) {
    startTransition(async () => {
      const res = await actualizarColorSiembraAction({
        siembraId,
        colorManual: nuevoColor,
      });
      if (res.error) {
        showToast(res.error);
      } else {
        showToast(
          nuevoColor
            ? `Semáforo de parcela fijado en ${nuevoColor}.`
            : 'Semáforo de parcela devuelto a cálculo automático.'
        );
        window.location.reload();
      }
    });
  }

  function handleEliminarParcela(siembraId: string, nombre: string) {
    if (!confirm(`¿Eliminar la siembra "${nombre}"?`)) return;
    startTransition(async () => {
      const res = await eliminarMiSiembraAction(siembraId);
      if (res.error) showToast(res.error);
      else window.location.reload();
    });
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-40 max-w-sm bg-emerald-900 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 text-lime-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* BANNER PERSONALIZADO DEL AGRICULTOR / USUARIO */}
      <section className="rounded-3xl overflow-hidden border border-[#DCECE1] bg-white shadow-sm">
        <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-lime-700 p-6 text-white">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={user.avatarUrl || '/images/avatar-farmer-1.svg'}
                alt={user.name}
                className="w-16 h-16 md:w-20 md:h-20 shrink-0 rounded-2xl object-cover border-2 border-white/80 bg-white shadow-md"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white backdrop-blur-xs">
                    <Tractor className="w-3.5 h-3.5" />
                    {user.role === 'AGRICULTOR'
                      ? 'Productor Agrícola'
                      : user.role === 'COMERCIANTE'
                        ? 'Comerciante Verificado'
                        : 'Superadmin CYT'}
                  </span>
                  {(user.planSuscripcion === 'PRO_MENSUAL' ||
                    user.planSuscripcion === 'EMPRESARIAL') && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-amber-950">
                      <Crown className="w-3 h-3" />
                      {user.planSuscripcion}
                    </span>
                  )}
                </div>
                <h1 className="text-xl md:text-2xl font-extrabold truncate mt-1.5">
                  {name}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-100 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {estado}, {municipio || 'Sin municipio'}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                    <Star className="w-3.5 h-3.5 fill-amber-300" />
                    {user.promedioEstrellas.toFixed(1)} ({user.totalResenas} reseñas)
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start md:self-center shrink-0">
              <button
                type="button"
                onClick={() =>
                  openUpgrade(
                    isPaidUser
                      ? 'Renueva o cambia tu plan mediante transferencia bancaria.'
                      : 'Desbloquea GPS exacto, contacto directo, comentarios, fotos/videos y correos de respuesta.'
                  )
                }
                className="btn-lighting-amber px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                <span>Mejorar Plan</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isPaidUser) {
                    openUpgrade(
                      'Suministrar coordenadas GPS exactas de tu finca o hacienda requiere Plan PRO o Empresarial.'
                    );
                    return;
                  }
                  detectarMiUbicacionGps();
                }}
                disabled={locating}
                className="px-4 py-2.5 rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : !isPaidUser ? (
                  <Lock className="w-4 h-4 text-amber-600" />
                ) : (
                  <LocateFixed className="w-4 h-4 text-emerald-700" />
                )}
                <span>
                  {locating
                    ? 'Detectando ubicación...'
                    : !isPaidUser
                      ? 'GPS Exacto (PRO)'
                      : 'Detectar mi Ubicación GPS'}
                </span>
              </button>
            </div>
          </div>

          {/* KPIs Productivos del Agricultor */}
          {isFarmerOrAdmin && (
            <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-white/20">
              <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3">
                <p className="text-[11px] text-emerald-100 font-medium">
                  Siembras Activas
                </p>
                <p className="text-xl font-extrabold mt-0.5">
                  {misSiembras.length}
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3">
                <p className="text-[11px] text-emerald-100 font-medium">
                  Superficie Total
                </p>
                <p className="text-xl font-extrabold mt-0.5">
                  {totalHectareas} <span className="text-xs font-semibold">ha</span>
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3">
                <p className="text-[11px] text-emerald-100 font-medium">
                  Producción Est.
                </p>
                <p className="text-xl font-extrabold mt-0.5">
                  {totalToneladas} <span className="text-xs font-semibold">Tn</span>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Pestañas del Perfil */}
        <div className="px-4 py-3 bg-[#F6FAF7] border-t border-[#DCECE1] flex flex-wrap gap-2">
          {isFarmerOrAdmin && (
            <button
              onClick={() => setTab('siembras')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                tab === 'siembras'
                  ? 'btn-lighting'
                  : 'bg-white text-slate-700 border border-[#DCECE1] hover:bg-emerald-50'
              }`}
            >
              <Sprout className="w-4 h-4" />
              Mis Siembras, Cosecha y Semáforo ({misSiembras.length})
            </button>
          )}
          <button
            onClick={() => setTab('finca')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              tab === 'finca'
                ? 'btn-lighting'
                : 'bg-white text-slate-700 border border-[#DCECE1] hover:bg-emerald-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Mi Finca y Ubicación Automática
          </button>
          <button
            onClick={() => setTab('intereses')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              tab === 'intereses'
                ? 'btn-lighting'
                : 'bg-white text-slate-700 border border-[#DCECE1] hover:bg-emerald-50'
            }`}
          >
            <HeartHandshake className="w-4 h-4" />
            Intereses Comerciales ({intereses.length})
          </button>
        </div>
      </section>

      {/* PESTAÑA 1: MIS SIEMBRAS, TIEMPO DE COSECHA Y CONTROL DE COLORES */}
      {tab === 'siembras' && isFarmerOrAdmin && (
        <div className="space-y-6">
          {/* Formulario Registrar Siembra + Tiempo de Cosecha + Selector de Color */}
          <form
            onSubmit={handleRegistrarSiembra}
            className="bg-white border border-[#DCECE1] rounded-2xl p-6 shadow-sm space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-extrabold text-base text-emerald-950 flex items-center gap-2">
                  <PlusCircle className="w-5 h-5 text-emerald-700" />
                  Registrar Siembra y Tiempo de Cosecha
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Usa la ubicación de tu finca ({estado}, {municipio || 'Centro'}), calcula la fecha de cosecha según ciclo INIA y determina o elige el color del semáforo.
                </p>
              </div>
              <button
                type="button"
                onClick={detectarMiUbicacionGps}
                className="text-xs font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                Actualizar GPS
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rubro Oficial INIA
                </label>
                <select
                  value={rubroId}
                  onChange={(e) => handleRubroChange(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm font-medium"
                >
                  {resumenRubros.map((r) => (
                    <option key={r.rubroId} value={r.rubroId}>
                      {r.nombre} ({r.categoria} • {r.cicloDias}d)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre de la Parcela / Lote
                </label>
                <input
                  required
                  value={nombreParcela}
                  onChange={(e) => setNombreParcela(e.target.value)}
                  placeholder="Ej: Lote San José — Tablón 2"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Etapa Actual del Cultivo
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
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                >
                  {ETAPAS_CULTIVO.map((et) => (
                    <option key={et.value} value={et.value}>
                      {et.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Fecha de Siembra + Tiempo de Cosecha -> Fecha Estimada automática */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fecha de Siembra
                </label>
                <input
                  type="date"
                  required
                  value={fechaSiembra}
                  onChange={(e) => setFechaSiembra(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tiempo de Cosecha (días)
                </label>
                <input
                  type="number"
                  min={15}
                  max={730}
                  required
                  value={diasCosecha}
                  onChange={(e) => setDiasCosecha(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fecha Estimada de Cosecha (Automática)
                </label>
                <div className="px-3 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-bold text-emerald-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{fechaEstimadaCosecha}</span>
                </div>
              </div>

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
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Toneladas Estimadas
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={toneladas}
                  onChange={(e) => setToneladas(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Precio Estimado (USD/kg)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={precio}
                  onChange={(e) => setPrecio(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
            </div>

            {/* Panel Interactivo: Determinación Automática + Selección Directa del Color */}
            <div className="p-4 rounded-2xl bg-[#F6FAF7] border border-[#DCECE1] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="text-xs font-extrabold text-emerald-950">
                    Color del Semáforo para esta Siembra
                  </span>
                </div>
                <span
                  className={`self-start sm:self-auto px-3 py-1 rounded-full text-xs font-bold border ${semaforoPreview.efectivo.badgeClass}`}
                >
                  {semaforoPreview.efectivo.color} —{' '}
                  {semaforoPreview.efectivo.etiquetaCorta}{' '}
                  {colorElegido === 'AUTO'
                    ? `(Auto ${semaforoPreview.calculado.ratioPorcentaje}%)`
                    : '(Elegido por ti)'}
                </span>
              </div>

              <p className="text-xs text-slate-600">
                Cálculo automático según tu cosecha y la demanda INIA:{' '}
                <strong>{semaforoPreview.calculado.color}</strong> (
                {semaforoPreview.calculado.ratioPorcentaje}%). Puedes dejarlo en{' '}
                <strong>Automático</strong> o asignar tú mismo el color según la realidad en campo:
              </p>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    {
                      key: 'AUTO',
                      label: `🤖 Automático (${semaforoPreview.calculado.color})`,
                      activeCls: 'bg-emerald-800 text-white border-emerald-800',
                    },
                    {
                      key: 'VERDE',
                      label: '🟢 Verde (Óptimo)',
                      activeCls: 'bg-emerald-600 text-white border-emerald-600',
                    },
                    {
                      key: 'AMARILLO',
                      label: '🟡 Amarillo (Alerta)',
                      activeCls: 'bg-amber-500 text-white border-amber-500',
                    },
                    {
                      key: 'ROJO',
                      label: '🔴 Rojo (Escasez)',
                      activeCls: 'bg-red-600 text-white border-red-600',
                    },
                    {
                      key: 'NARANJA',
                      label: '🟠 Naranja (Sobreoferta)',
                      activeCls: 'bg-orange-600 text-white border-orange-600',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setColorElegido(opt.key)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      colorElegido === opt.key
                        ? opt.activeCls
                        : 'bg-white text-slate-700 border-[#DCECE1] hover:bg-emerald-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-500">
                📍 Se registrará en <strong>{estado}</strong>,{' '}
                <strong>{municipio || 'Centro'}</strong> ({latitud}, {longitud})
              </span>
              <button
                type="submit"
                disabled={isPending}
                className="btn-lighting px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <Sprout className="w-4 h-4" />
                {isPending ? 'Registrando...' : 'Guardar Siembra y Semáforo'}
              </button>
            </div>
          </form>

          {/* Listado de Parcelas del Agricultor con cambio rápido de color */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-base text-emerald-950">
                Mis Parcelas y Semáforo en Vivo ({misSiembras.length})
              </h2>
              <Link
                href="/mapa"
                className="text-xs font-bold text-emerald-700 hover:underline"
              >
                Ver en Mapa GPS →
              </Link>
            </div>

            {misSiembras.length === 0 ? (
              <div className="bg-white border border-[#DCECE1] rounded-2xl p-8 text-center text-sm text-slate-500">
                Aún no has registrado siembras. Usa el formulario superior para registrar tu primera parcela y su tiempo de cosecha.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {misSiembras.map((s) => (
                  <div
                    key={s.id}
                    className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase text-emerald-700">
                          {s.rubroCategoria}
                        </span>
                        <h3 className="font-extrabold text-base text-emerald-950 truncate">
                          {s.rubroNombre} — {s.nombreParcela}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          {s.estado}, {s.municipio}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold border ${s.semaforo.badgeClass}`}
                      >
                        {s.semaforo.color}
                        {s.colorManual ? ' ★' : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-[#F6FAF7] border border-[#DCECE1] rounded-xl p-2.5 text-center text-xs">
                      <div>
                        <p className="text-[10px] text-slate-500 font-semibold">
                          Superficie
                        </p>
                        <p className="font-bold text-emerald-950">{s.hectareas} ha</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 font-semibold">
                          Producción
                        </p>
                        <p className="font-bold text-emerald-950">
                          {s.toneladasEstimadas} Tn
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500 font-semibold">
                          Precio Est.
                        </p>
                        <p className="font-bold text-amber-800">
                          ${s.precioEstimadoUsdKg}/kg
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Scale className="w-3.5 h-3.5 text-emerald-700" />
                        {etiquetaEtapa(s.etapaActual)}
                      </span>
                      {s.diasCosecha && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          Ciclo: {s.diasCosecha} días
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                        <Calendar className="w-3.5 h-3.5" />
                        Cosecha: {s.fechaEstimadaCosecha}
                      </span>
                    </div>

                    {/* Cambio rápido de color del semáforo por el agricultor */}
                    <div className="pt-3 border-t border-[#DCECE1] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10px] font-bold text-slate-500 mr-1">
                          Color:
                        </span>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleCambiarColorParcela(s.id, null)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                            !s.colorManual
                              ? 'bg-emerald-800 text-white border-emerald-800'
                              : 'bg-white text-slate-600 border-[#DCECE1]'
                          }`}
                        >
                          Auto
                        </button>
                        {(
                          [
                            { c: 'VERDE' as const, dot: '🟢' },
                            { c: 'AMARILLO' as const, dot: '🟡' },
                            { c: 'ROJO' as const, dot: '🔴' },
                            { c: 'NARANJA' as const, dot: '🟠' },
                          ] as const
                        ).map((item) => (
                          <button
                            key={item.c}
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              handleCambiarColorParcela(s.id, item.c)
                            }
                            title={`Fijar en ${item.c}`}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                              s.colorManual === item.c
                                ? 'ring-2 ring-slate-800 bg-slate-100 border-slate-400'
                                : 'bg-white border-[#DCECE1] hover:bg-slate-50'
                            }`}
                          >
                            {item.dot}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          handleEliminarParcela(s.id, s.nombreParcela)
                        }
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Eliminar parcela"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PESTAÑA 2: MI FINCA Y UBICACIÓN AUTOMÁTICA */}
      {tab === 'finca' && (
        <form
          onSubmit={handleSavePerfil}
          className="bg-white border border-[#DCECE1] rounded-2xl p-6 shadow-sm space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-extrabold text-base text-emerald-950">
                Identidad de tu Finca y Ubicación GPS Automática
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Al detectar tu GPS o actualizar tus coordenadas, el Estado y Municipio se completan automáticamente.
              </p>
            </div>
            <button
              type="button"
              onClick={detectarMiUbicacionGps}
              disabled={locating}
              className="px-4 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              Autocompletar con mi GPS
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nombre de la Finca / Productor
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
              />
            </div>

            {user.role !== 'SUPER_ADMIN' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Perfil en la Red
                </label>
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as 'AGRICULTOR' | 'COMERCIANTE')
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                >
                  <option value="AGRICULTOR">🌱 Agricultor</option>
                  <option value="COMERCIANTE">🏪 Comerciante</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Teléfono / WhatsApp de Contacto
              </label>
              <input
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="+58 414-000-0000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estado (Autocompletado por GPS)
              </label>
              <select
                value={estado}
                onChange={(e) => handleEstadoChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm font-medium"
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
                Municipio (Dinámico según Estado / GPS)
              </label>
              <select
                value={municipio}
                onChange={(e) => setMunicipio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm font-medium"
              >
                {municipiosDelEstado.map((mun) => (
                  <option key={mun} value={mun}>
                    {mun}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Latitud GPS
                </label>
                <input
                  type="number"
                  step="any"
                  value={latitud}
                  onChange={(e) => setLatitud(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Longitud GPS
                </label>
                <input
                  type="number"
                  step="any"
                  value={longitud}
                  onChange={(e) => setLongitud(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DCECE1]">
            <button
              type="button"
              disabled={locating || !latitud || !longitud}
              onClick={() =>
                resolverUbicacionDesdeCoordenadas(
                  Number(latitud),
                  Number(longitud)
                )
              }
              className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              Resolver Estado y Municipio desde estas coordenadas
            </button>

            <button
              type="submit"
              disabled={isPending}
              className="btn-lighting px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {isPending ? 'Guardando...' : 'Guardar Perfil de Finca'}
            </button>
          </div>
        </form>
      )}

      {/* PESTAÑA 3: INTERESES COMERCIALES */}
      {tab === 'intereses' && (
        <div className="bg-white border border-[#DCECE1] rounded-2xl p-6 shadow-sm space-y-3">
          <h2 className="font-extrabold text-base text-emerald-950 flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-emerald-700" />
            Intereses Comerciales ({intereses.length})
          </h2>
          {intereses.length === 0 ? (
            <p className="text-xs text-slate-500">
              Aún no tienes contactos comerciales registrados.
            </p>
          ) : (
            <div className="space-y-2.5">
              {intereses.map((i) => (
                <div
                  key={i.id}
                  className="p-4 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-bold text-emerald-950">
                      {i.contraparteNombre}
                      {i.parcelaNombre ? ` — ${i.parcelaNombre}` : ''}
                    </p>
                    {i.mensajeInicial && (
                      <p className="text-xs text-slate-600 mt-0.5">
                        &ldquo;{i.mensajeInicial}&rdquo;
                      </p>
                    )}
                    {i.contraparteTelefono && (
                      <p className="text-xs font-semibold text-emerald-700 mt-1">
                        Tel: {i.contraparteTelefono}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 self-start sm:self-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    {i.estadoInteres}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <UpgradePlanModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        currentPlan={user.planSuscripcion}
        reason={upgradeReason}
      />
    </div>
  );
}
