import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getSemaforoData } from '@/lib/queries';
import { TrafficCone, ArrowRight, MapPin, Sprout, Truck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function SemaforoPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  const { resumenRubros } = await getSemaforoData(user);

  const rubrosConSiembra = resumenRubros.filter((r) => r.totalParcelas > 0);
  const rubrosSinSiembra = resumenRubros.filter((r) => r.totalParcelas === 0);
  const rojos = rubrosConSiembra.filter((r) => r.semaforo.color === 'ROJO');
  const naranjas = rubrosConSiembra.filter((r) => r.semaforo.color === 'NARANJA');

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#DCECE1] rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <TrafficCone className="w-3.5 h-3.5" />
              Inteligencia Agroalimentaria de 4 Estados
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-emerald-950 mt-2">
              Semáforo Territorial de 4 Colores
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Separa con precisión matemática el <strong>Desabastecimiento Crítico (Rojo)</strong> de la{' '}
              <strong>Sobreoferta Crítica (Naranja)</strong> para evitar pérdidas en finca y escasez en mercados.
            </p>
          </div>
          <Link
            href="/mapa"
            className="btn-lighting px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 shrink-0"
          >
            <MapPin className="w-4 h-4" />
            Explorar Parcelas en Mapa
          </Link>
        </div>

        {/* Leyenda de los 4 colores */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <p className="text-xs font-extrabold text-emerald-900">
              🟢 VERDE (85% – 125%)
            </p>
            <p className="text-xs text-emerald-800 mt-1">
              Abastecimiento Óptimo. Oferta y demanda equilibradas con precio estable.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
            <p className="text-xs font-extrabold text-amber-900">
              🟡 AMARILLO (55% – 84%)
            </p>
            <p className="text-xs text-amber-800 mt-1">
              Alerta Preventiva. Inventario bajando; ideal para siembra escalonada.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200">
            <p className="text-xs font-extrabold text-red-900">
              🔴 ROJO (&lt; 55%)
            </p>
            <p className="text-xs text-red-800 mt-1">
              Desabastecimiento Crítico. Máxima prioridad para envío de carga.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200">
            <p className="text-xs font-extrabold text-orange-900">
              🟠 NARANJA (&gt; 125%)
            </p>
            <p className="text-xs text-orange-800 mt-1">
              Sobreoferta Crítica. Frenar nuevas siembras y activar traslado de excedentes.
            </p>
          </div>
        </div>
      </section>

      {/* Alertas Logísticas de Cruce (Naranja -> Rojo) */}
      {(naranjas.length > 0 || rojos.length > 0) && (
        <section className="bg-gradient-to-r from-orange-50 via-white to-red-50 border border-[#DCECE1] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3">
            <Truck className="w-5 h-5 text-emerald-700" />
            Recomendaciones Logísticas Inmediatas
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white/90 border border-orange-200 rounded-xl p-4">
              <p className="text-xs font-extrabold text-orange-800 uppercase">
                🟠 Excedentes para Movilizar ({naranjas.length})
              </p>
              {naranjas.length === 0 ? (
                <p className="text-xs text-slate-500 mt-1">
                  No hay rubros en saturación actualmente.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {naranjas.map((m) => (
                    <li key={m.rubroId} className="flex items-center justify-between">
                      <span>
                        <strong>{m.nombre}</strong> ({m.estadosPresentes.join(', ')})
                      </span>
                      <span className="font-bold text-orange-700">
                        +{Number((m.ofertaTotalTn - m.demandaReferenciaTn).toFixed(1))} Tn
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white/90 border border-red-200 rounded-xl p-4">
              <p className="text-xs font-extrabold text-red-800 uppercase">
                🔴 Prioridad de Abastecimiento ({rojos.length})
              </p>
              {rojos.length === 0 ? (
                <p className="text-xs text-slate-500 mt-1">
                  No hay rubros en escasez crítica actualmente.
                </p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {rojos.map((r) => (
                    <li key={r.rubroId} className="flex items-center justify-between">
                      <span>
                        <strong>{r.nombre}</strong> ({r.estadosPresentes.join(', ') || 'Nacional'})
                      </span>
                      <span className="font-bold text-red-700">
                        Déficit {Number((r.demandaReferenciaTn - r.ofertaTotalTn).toFixed(1))} Tn
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Tarjetas por Rubro con Producción Activa */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-emerald-950">
          Rubros con Siembras GPS Activas ({rubrosConSiembra.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rubrosConSiembra.map((r) => {
          const barWidth = Math.min(100, Math.max(8, r.semaforo.ratioPorcentaje));
          return (
            <div
              key={r.rubroId}
              className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-emerald-700 uppercase">
                      {r.categoria} • Ciclo {r.cicloDias}d
                    </span>
                    <h2 className="text-lg font-extrabold text-emerald-950 flex items-center gap-1.5">
                      <Sprout className="w-4 h-4 text-emerald-700 shrink-0" />
                      {r.nombre}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold border ${r.semaforo.badgeClass}`}
                  >
                    {r.semaforo.color}
                  </span>
                </div>

                {/* Barra de cobertura */}
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-600">Cobertura vs Demanda</span>
                    <span className="text-slate-900">
                      {r.semaforo.ratioPorcentaje}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${barWidth}%`,
                        backgroundColor: r.semaforo.hexColor,
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center bg-[#F6FAF7] border border-[#DCECE1] rounded-xl p-2.5">
                  <div>
                    <p className="text-[10px] text-slate-500 font-semibold">Oferta</p>
                    <p className="text-xs font-extrabold text-emerald-950">
                      {r.ofertaTotalTn} Tn
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 font-semibold">Demanda</p>
                    <p className="text-xs font-extrabold text-slate-800">
                      {r.demandaReferenciaTn} Tn
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 font-semibold">Precio Prom.</p>
                    <p className="text-xs font-extrabold text-amber-800">
                      ${r.precioPromedioUsdKg}/kg
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong>{r.semaforo.etiqueta}:</strong> {r.semaforo.accionRecomendada}
                </p>
              </div>

              <div className="pt-3 border-t border-[#DCECE1] flex items-center justify-between text-xs">
                <span className="text-slate-500 truncate">
                  {r.totalParcelas} parcela(s) •{' '}
                  {r.estadosPresentes.join(', ') || 'Sin registro'}
                </span>
                <Link
                  href="/mapa"
                  className="text-emerald-700 font-bold inline-flex items-center gap-1 hover:underline shrink-0"
                >
                  Mapa <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
        </div>
      </section>

      {/* Catálogo Oficial INIA disponible para registro */}
      {rubrosSinSiembra.length > 0 && (
        <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-3">
          <div>
            <h2 className="text-base font-extrabold text-emerald-950">
              Catálogo Oficial INIA Venezuela — Otros Rubros Disponibles ({rubrosSinSiembra.length})
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Rubros oficiales del Instituto Nacional de Investigaciones Agrícolas (INIA) listos para registrar parcelas GPS.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {rubrosSinSiembra.map((r) => (
              <div
                key={r.rubroId}
                className="p-3 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-950 truncate">
                    {r.nombre}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {r.categoria} • {r.cicloDias}d
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#DCECE1] text-slate-600">
                  Ref {r.demandaReferenciaTn} Tn
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
