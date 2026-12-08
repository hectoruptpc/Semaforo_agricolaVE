'use client';

import { useState, useTransition } from 'react';
import {
  ShieldCheck,
  CreditCard,
  Users,
  Sprout,
  MessageSquareWarning,
  Search,
  RefreshCw,
  PauseCircle,
  PlayCircle,
  Pencil,
  Trash2,
  Plus,
  X,
  CheckCircle2,
  Star,
  Receipt,
  Landmark,
  Activity,
} from 'lucide-react';
import type {
  User,
  Rubro,
  SiembraGps,
  Publicacion,
  Comentario,
  Calificacion,
  VisitaUsuario,
  CuentaBancaria,
  PagoTransferencia,
} from '@/db/schema';
import {
  AdminPagosTab,
  AdminCuentasBancariasTab,
  AdminVisitasTab,
} from './AdminExtrasTabs';
import {
  ESTADOS_VENEZUELA,
  ETAPAS_CULTIVO,
  CATEGORIAS_INIA,
} from '@/lib/agro-logic';
import {
  renovarSuscripcionAction,
  cambiarPlanSuscripcionAction,
  suspenderActivarSuscripcionAction,
  adminCrearUsuarioAction,
  adminActualizarUsuarioAction,
  adminEliminarUsuarioAction,
  adminCrearRubroAction,
  adminActualizarRubroAction,
  adminEliminarRubroAction,
  adminCrearSiembraAction,
  adminActualizarSiembraAction,
  adminEliminarSiembraAction,
  adminActualizarPublicacionAction,
  adminEliminarPublicacionAction,
  adminEliminarComentarioAction,
  adminEliminarCalificacionAction,
} from '@/app/actions/admin';

type TabKey =
  | 'suscripciones'
  | 'pagos'
  | 'bancos'
  | 'visitas'
  | 'usuarios'
  | 'agro'
  | 'moderacion';

export default function AdminDashboard({
  data,
}: {
  data: {
    users: User[];
    rubros: Rubro[];
    siembras: SiembraGps[];
    publicaciones: Publicacion[];
    comentarios: Comentario[];
    calificaciones: Calificacion[];
    visitas: VisitaUsuario[];
    cuentasBancarias: CuentaBancaria[];
    pagos: PagoTransferencia[];
  };
}) {
  const [tab, setTab] = useState<TabKey>('suscripciones');
  const [searchSub, setSearchSub] = useState('');
  const [filterSub, setFilterSub] = useState<string>('TODOS');
  const [toast, setToast] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Modales CRUD (z-50)
  const [editSubUser, setEditSubUser] = useState<User | null>(null);
  const [userModal, setUserModal] = useState<{
    mode: 'create' | 'edit';
    user?: User;
  } | null>(null);
  const [rubroModal, setRubroModal] = useState<{
    mode: 'create' | 'edit';
    rubro?: Rubro;
  } | null>(null);
  const [siembraModal, setSiembraModal] = useState<{
    mode: 'create' | 'edit';
    siembra?: SiembraGps;
  } | null>(null);
  const [editPubModal, setEditPubModal] = useState<Publicacion | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const refresh = () => window.location.reload();

  const userMap = new Map(data.users.map((u) => [u.id, u]));
  const rubroMap = new Map(data.rubros.map((r) => [r.id, r]));
  const agricultores = data.users.filter((u) => u.role === 'AGRICULTOR');
  const usuariosSuscripcion = data.users.filter((u) => u.role !== 'SUPER_ADMIN');

  const agricultoresFiltrados = usuariosSuscripcion.filter((u) => {
    const q = searchSub.trim().toLowerCase();
    const matchText =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.estado || '').toLowerCase().includes(q);
    if (!matchText) return false;
    if (filterSub === 'GRATUITO') return u.planSuscripcion === 'GRATUITO';
    if (filterSub !== 'TODOS') return u.estadoSuscripcion === filterSub;
    return true;
  });

  const mrrTotal = data.users
    .filter((u) => u.role !== 'SUPER_ADMIN' && u.estadoSuscripcion !== 'VENCIDA')
    .reduce((acc, u) => acc + u.montoMensualUsd, 0);
  const pagosPendientesCount = data.pagos.filter(
    (p) => p.estado === 'PENDIENTE_VERIFICACION'
  ).length;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-40 max-w-sm bg-emerald-900 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 text-lime-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header Superadmin */}
      <section className="bg-white border border-[#DCECE1] rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-800 bg-purple-50 border border-purple-200 px-3 py-1 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" />
              Panel Institucional Superadmin — CRUD 100%
            </span>
            <h1 className="text-2xl font-extrabold text-emerald-950 mt-2">
              Control Maestro de Suscripciones y Plataforma
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Gestión integral de suscripciones mensuales, usuarios, rubros del semáforo de 4 colores, parcelas GPS y moderación.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
              <p className="text-[10px] font-bold text-emerald-800 uppercase">MRR Activo</p>
              <p className="text-lg font-extrabold text-emerald-950">
                ${mrrTotal.toFixed(2)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F6FAF7] border border-[#DCECE1] text-center">
              <p className="text-[10px] font-bold text-slate-600 uppercase">Usuarios</p>
              <p className="text-lg font-extrabold text-slate-900">
                {data.users.length}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F6FAF7] border border-[#DCECE1] text-center">
              <p className="text-[10px] font-bold text-slate-600 uppercase">Parcelas GPS</p>
              <p className="text-lg font-extrabold text-slate-900">
                {data.siembras.length}
              </p>
            </div>
          </div>
        </div>

        {/* Pestañas */}
        <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-[#DCECE1]">
          {(
            [
              {
                key: 'suscripciones',
                label: '1. Suscripciones',
                icon: CreditCard,
              },
              {
                key: 'pagos',
                label: `2. Pagos por Verificar${pagosPendientesCount > 0 ? ` (${pagosPendientesCount})` : ''}`,
                icon: Receipt,
              },
              {
                key: 'bancos',
                label: '3. Cuentas Bancarias',
                icon: Landmark,
              },
              {
                key: 'visitas',
                label: '4. Visitas / Tráfico',
                icon: Activity,
              },
              { key: 'usuarios', label: '5. Usuarios', icon: Users },
              { key: 'agro', label: '6. Siembras y Rubros', icon: Sprout },
              {
                key: 'moderacion',
                label: '7. Moderación',
                icon: MessageSquareWarning,
              },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'btn-lighting'
                    : 'bg-[#F6FAF7] text-slate-700 border border-[#DCECE1] hover:bg-emerald-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* PESTAÑA 1: CONTROL DE SUSCRIPCIONES MENSUALES */}
      {tab === 'suscripciones' && (
        <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchSub}
                onChange={(e) => setSearchSub(e.target.value)}
                placeholder="Buscar agricultor, correo o estado..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['TODOS', 'ACTIVA', 'POR_VENCER', 'VENCIDA', 'GRATUITO'].map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterSub(st)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    filterSub === st
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-[#F6FAF7] text-slate-600 border-[#DCECE1]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DCECE1] text-slate-500 uppercase text-[11px]">
                  <th className="py-3 px-2">Agricultor</th>
                  <th className="py-3 px-2">Plan</th>
                  <th className="py-3 px-2">Estado</th>
                  <th className="py-3 px-2">Vencimiento</th>
                  <th className="py-3 px-2">Monto/Mes</th>
                  <th className="py-3 px-2 text-right">Acciones (1 Clic)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCECE1]">
                {agricultoresFiltrados.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F6FAF7]/70">
                    <td className="py-3 px-2">
                      <p className="font-bold text-emerald-950">{u.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {u.email} • {u.estado || 'VE'}
                      </p>
                    </td>
                    <td className="py-3 px-2 font-bold text-slate-800">
                      {u.planSuscripcion}
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          u.estadoSuscripcion === 'ACTIVA'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : u.estadoSuscripcion === 'POR_VENCER'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-red-100 text-red-800 border-red-300'
                        }`}
                      >
                        {u.estadoSuscripcion}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-600">
                      {u.fechaVencimientoSuscripcion || '—'}
                    </td>
                    <td className="py-3 px-2 font-bold text-emerald-900">
                      ${u.montoMensualUsd.toFixed(2)}
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        <button
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await renovarSuscripcionAction(u.id);
                              showToast('Suscripción renovada por 30 días.');
                              refresh();
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          +30d
                        </button>
                        <button
                          onClick={() => setEditSubUser(u)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 font-bold cursor-pointer"
                        >
                          Plan
                        </button>
                        <button
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              const next =
                                u.estadoSuscripcion === 'VENCIDA'
                                  ? 'ACTIVA'
                                  : 'VENCIDA';
                              await suspenderActivarSuscripcionAction(u.id, next);
                              showToast(`Estado actualizado a ${next}.`);
                              refresh();
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 border cursor-pointer ${
                            u.estadoSuscripcion === 'VENCIDA'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                          }`}
                        >
                          {u.estadoSuscripcion === 'VENCIDA' ? (
                            <>
                              <PlayCircle className="w-3 h-3" /> Activar
                            </>
                          ) : (
                            <>
                              <PauseCircle className="w-3 h-3" /> Suspender
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* PESTAÑA 2: CRUD USUARIOS */}
      {tab === 'usuarios' && (
        <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-sm text-emerald-950">
              Directorio Total de Usuarios ({data.users.length})
            </h2>
            <button
              onClick={() => setUserModal({ mode: 'create' })}
              className="btn-lighting px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Nuevo Usuario
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DCECE1] text-slate-500 uppercase text-[11px]">
                  <th className="py-3 px-2">Nombre / Correo</th>
                  <th className="py-3 px-2">Rol</th>
                  <th className="py-3 px-2">Ubicación</th>
                  <th className="py-3 px-2">Estrellas</th>
                  <th className="py-3 px-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCECE1]">
                {data.users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F6FAF7]/70">
                    <td className="py-3 px-2">
                      <p className="font-bold text-emerald-950">{u.name}</p>
                      <p className="text-[11px] text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 px-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-600">
                      {u.estado || '—'}, {u.municipio || '—'}
                    </td>
                    <td className="py-3 px-2 font-bold text-amber-600">
                      ★ {u.promedioEstrellas.toFixed(1)} ({u.totalResenas})
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setUserModal({ mode: 'edit', user: u })}
                          className="p-1.5 rounded-lg border border-[#DCECE1] text-slate-700 hover:bg-emerald-50 cursor-pointer"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {u.role !== 'SUPER_ADMIN' && (
                          <button
                            disabled={isPending}
                            onClick={() => {
                              if (!confirm(`¿Eliminar cuenta de ${u.name}?`)) return;
                              startTransition(async () => {
                                const res = await adminEliminarUsuarioAction(u.id);
                                if (res.error) showToast(res.error);
                                else {
                                  showToast('Usuario eliminado.');
                                  refresh();
                                }
                              });
                            }}
                            className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* PESTAÑA 3: CRUD RUBROS Y SIEMBRAS GPS */}
      {tab === 'agro' && (
        <div className="space-y-6">
          {/* Rubros y Parámetros del Semáforo */}
          <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-sm text-emerald-950">
                  Catálogo de Rubros & Demanda de Referencia (Semáforo 4 Colores)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Al ajustar la Demanda de Referencia (Tn), el semáforo de 4 colores se recalcula automáticamente.
                </p>
              </div>
              <button
                onClick={() => setRubroModal({ mode: 'create' })}
                className="btn-lighting px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" /> Nuevo Rubro
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DCECE1] text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 px-2">Rubro</th>
                    <th className="py-2.5 px-2">Categoría</th>
                    <th className="py-2.5 px-2">Ciclo (días)</th>
                    <th className="py-2.5 px-2">Demanda Ref. (Tn)</th>
                    <th className="py-2.5 px-2 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCECE1]">
                  {data.rubros.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 px-2 font-bold text-emerald-950">
                        {r.nombre}
                      </td>
                      <td className="py-2.5 px-2 text-slate-600">{r.categoria}</td>
                      <td className="py-2.5 px-2 text-slate-600">{r.cicloDias} d</td>
                      <td className="py-2.5 px-2 font-bold text-emerald-800">
                        {r.demandaReferenciaTn} Tn
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() => setRubroModal({ mode: 'edit', rubro: r })}
                            className="p-1.5 rounded-lg border border-[#DCECE1] hover:bg-emerald-50 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (!confirm(`¿Eliminar rubro ${r.nombre}?`)) return;
                              startTransition(async () => {
                                await adminEliminarRubroAction(r.id);
                                showToast('Rubro eliminado.');
                                refresh();
                              });
                            }}
                            className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Siembras GPS */}
          <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold text-sm text-emerald-950">
                Registros de Siembras GPS ({data.siembras.length})
              </h2>
              <button
                onClick={() => setSiembraModal({ mode: 'create' })}
                className="btn-lighting px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Nueva Siembra GPS
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DCECE1] text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 px-2">Parcela / Rubro</th>
                    <th className="py-2.5 px-2">Agricultor</th>
                    <th className="py-2.5 px-2">Ubicación / GPS</th>
                    <th className="py-2.5 px-2">Producción</th>
                    <th className="py-2.5 px-2 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCECE1]">
                  {data.siembras.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 px-2">
                        <p className="font-bold text-emerald-950">
                          {s.nombreParcela}
                        </p>
                        <p className="text-[11px] text-emerald-700">
                          {rubroMap.get(s.rubroId)?.nombre || s.rubroId} • {s.etapaActual}
                        </p>
                      </td>
                      <td className="py-2.5 px-2 text-slate-700">
                        {userMap.get(s.agricultorId)?.name || s.agricultorId}
                      </td>
                      <td className="py-2.5 px-2 text-slate-600">
                        {s.estado} ({s.latitud}, {s.longitud})
                      </td>
                      <td className="py-2.5 px-2 font-semibold text-slate-800">
                        {s.toneladasEstimadas} Tn • {s.hectareas} ha • ${s.precioEstimadoUsdKg}/kg
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={() =>
                              setSiembraModal({ mode: 'edit', siembra: s })
                            }
                            className="p-1.5 rounded-lg border border-[#DCECE1] hover:bg-emerald-50 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (!confirm(`¿Eliminar parcela ${s.nombreParcela}?`)) return;
                              startTransition(async () => {
                                await adminEliminarSiembraAction(s.id);
                                showToast('Siembra GPS eliminada.');
                                refresh();
                              });
                            }}
                            className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* PESTAÑA 4: MODERACIÓN TOTAL */}
      {tab === 'moderacion' && (
        <div className="space-y-6">
          <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-3">
            <h2 className="font-bold text-sm text-emerald-950">
              Publicaciones del Feed ({data.publicaciones.length})
            </h2>
            <div className="space-y-2.5">
              {data.publicaciones.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-emerald-950 truncate">
                      {p.titulo}
                    </p>
                    <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                      {p.contenido}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Autor: {userMap.get(p.autorId)?.name || p.autorId}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => setEditPubModal(p)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#DCECE1] bg-white text-xs font-bold hover:bg-emerald-50 cursor-pointer"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => {
                        if (!confirm('¿Eliminar esta publicación?')) return;
                        startTransition(async () => {
                          await adminEliminarPublicacionAction(p.id);
                          showToast('Publicación eliminada.');
                          refresh();
                        });
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-3">
              <h2 className="font-bold text-sm text-emerald-950">
                Comentarios ({data.comentarios.length})
              </h2>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {data.comentarios.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-emerald-950">
                        {userMap.get(c.autorId)?.name || c.autorId}
                      </p>
                      <p className="text-slate-700 mt-0.5">{c.texto}</p>
                    </div>
                    <button
                      onClick={() =>
                        startTransition(async () => {
                          await adminEliminarComentarioAction(c.id);
                          showToast('Comentario eliminado.');
                          refresh();
                        })
                      }
                      className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-3">
              <h2 className="font-bold text-sm text-emerald-950">
                Calificaciones ({data.calificaciones.length})
              </h2>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {data.calificaciones.map((cal) => (
                  <div
                    key={cal.id}
                    className="p-3 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-emerald-950 flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {cal.estrellas}/5 →{' '}
                        {userMap.get(cal.agricultorId)?.name || cal.agricultorId}
                      </p>
                      {cal.comentario && (
                        <p className="text-slate-600 mt-0.5">{cal.comentario}</p>
                      )}
                    </div>
                    <button
                      onClick={() =>
                        startTransition(async () => {
                          await adminEliminarCalificacionAction(cal.id);
                          showToast('Calificación eliminada y promedio recalculado.');
                          refresh();
                        })
                      }
                      className="p-1.5 rounded-lg text-red-700 hover:bg-red-50 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* PESTAÑA PAGOS POR VERIFICAR */}
      {tab === 'pagos' && (
        <AdminPagosTab
          pagos={data.pagos}
          users={data.users}
          cuentas={data.cuentasBancarias}
          onToast={showToast}
          onRefresh={refresh}
        />
      )}

      {/* PESTAÑA CUENTAS BANCARIAS RECEPTORAS */}
      {tab === 'bancos' && (
        <AdminCuentasBancariasTab
          cuentas={data.cuentasBancarias}
          onToast={showToast}
          onRefresh={refresh}
        />
      )}

      {/* PESTAÑA REGISTRO DE VISITAS Y TRÁFICO */}
      {tab === 'visitas' && (
        <AdminVisitasTab visitas={data.visitas} users={data.users} />
      )}

      {/* MODAL CAMBIAR PLAN SUSCRIPCIÓN (z-50) */}
      {editSubUser && (
        <SubscriptionModal
          user={editSubUser}
          onClose={() => setEditSubUser(null)}
          onSaved={() => {
            setEditSubUser(null);
            refresh();
          }}
        />
      )}

      {/* MODAL CREAR/EDITAR USUARIO (z-50) */}
      {userModal && (
        <UserCrudModal
          mode={userModal.mode}
          user={userModal.user}
          onClose={() => setUserModal(null)}
          onSaved={() => {
            setUserModal(null);
            refresh();
          }}
        />
      )}

      {/* MODAL CREAR/EDITAR RUBRO (z-50) */}
      {rubroModal && (
        <RubroCrudModal
          mode={rubroModal.mode}
          rubro={rubroModal.rubro}
          onClose={() => setRubroModal(null)}
          onSaved={() => {
            setRubroModal(null);
            refresh();
          }}
        />
      )}

      {/* MODAL CREAR/EDITAR SIEMBRA GPS (z-50) */}
      {siembraModal && (
        <SiembraCrudModal
          mode={siembraModal.mode}
          siembra={siembraModal.siembra}
          agricultores={agricultores.length > 0 ? agricultores : data.users}
          rubros={data.rubros}
          onClose={() => setSiembraModal(null)}
          onSaved={() => {
            setSiembraModal(null);
            refresh();
          }}
        />
      )}

      {/* MODAL EDITAR PUBLICACIÓN (z-50) */}
      {editPubModal && (
        <PubEditModal
          pub={editPubModal}
          onClose={() => setEditPubModal(null)}
          onSaved={() => {
            setEditPubModal(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}

/* ---------- SUB-MODALES ZERO-OVERLAP (z-50) ---------- */

function SubscriptionModal({
  user,
  onClose,
  onSaved,
}: {
  user: User;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [plan, setPlan] = useState<'GRATUITO' | 'PRO_MENSUAL' | 'EMPRESARIAL'>(
    user.planSuscripcion
  );
  const [estado, setEstado] = useState<'ACTIVA' | 'POR_VENCER' | 'VENCIDA'>(
    user.estadoSuscripcion
  );
  const [monto, setMonto] = useState(String(user.montoMensualUsd));
  const [fecha, setFecha] = useState(user.fechaVencimientoSuscripcion || '');
  const [isPending, startTransition] = useTransition();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            await cambiarPlanSuscripcionAction({
              userId: user.id,
              planSuscripcion: plan,
              estadoSuscripcion: estado,
              montoMensualUsd: Number(monto),
              fechaVencimientoSuscripcion: fecha || null,
            });
            onSaved();
          });
        }}
        className="bg-white border border-[#DCECE1] rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-emerald-950 truncate">
            Plan — {user.name}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Plan de Suscripción
            </label>
            <select
              value={plan}
              onChange={(e) => {
                const v = e.target.value as 'GRATUITO' | 'PRO_MENSUAL' | 'EMPRESARIAL';
                setPlan(v);
                if (v === 'GRATUITO') setMonto('0');
                if (v === 'PRO_MENSUAL') setMonto('19.99');
                if (v === 'EMPRESARIAL') setMonto('49.00');
              }}
              className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
            >
              <option value="GRATUITO">GRATUITO ($0/mes)</option>
              <option value="PRO_MENSUAL">PRO_MENSUAL ($19.99/mes)</option>
              <option value="EMPRESARIAL">EMPRESARIAL ($49/mes)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Estado
            </label>
            <select
              value={estado}
              onChange={(e) =>
                setEstado(e.target.value as 'ACTIVA' | 'POR_VENCER' | 'VENCIDA')
              }
              className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
            >
              <option value="ACTIVA">ACTIVA</option>
              <option value="POR_VENCER">POR_VENCER</option>
              <option value="VENCIDA">VENCIDA</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Monto Mensual (USD)
              </label>
              <input
                type="number"
                step="0.01"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fecha Vencimiento
              </label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#DCECE1] text-sm cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="btn-lighting px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            Guardar Plan
          </button>
        </div>
      </form>
    </div>
  );
}

function UserCrudModal({
  mode,
  user,
  onClose,
  onSaved,
}: {
  mode: 'create' | 'edit';
  user?: User;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [role, setRole] = useState<'AGRICULTOR' | 'COMERCIANTE' | 'SUPER_ADMIN'>(
    user?.role || 'AGRICULTOR'
  );
  const [telefono, setTelefono] = useState(user?.telefono || '');
  const [estado, setEstado] = useState(user?.estado || 'Mérida');
  const [municipio, setMunicipio] = useState(user?.municipio || '');
  const [isPending, startTransition] = useTransition();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            if (mode === 'create') {
              await adminCrearUsuarioAction({
                name,
                email,
                role,
                telefono,
                estado,
                municipio,
              });
            } else if (user) {
              await adminActualizarUsuarioAction({
                id: user.id,
                name,
                email,
                role,
                telefono,
                estado,
                municipio,
                latitud: user.latitud,
                longitud: user.longitud,
              });
            }
            onSaved();
          });
        }}
        className="bg-white border border-[#DCECE1] rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-emerald-950">
            {mode === 'create' ? 'Crear Usuario' : 'Editar Usuario'}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="space-y-3">
          <input
            required
            placeholder="Nombre completo o finca"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          />
          <input
            type="email"
            required
            placeholder="Correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          />
          <select
            value={role}
            onChange={(e) =>
              setRole(e.target.value as 'AGRICULTOR' | 'COMERCIANTE' | 'SUPER_ADMIN')
            }
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          >
            <option value="AGRICULTOR">AGRICULTOR</option>
            <option value="COMERCIANTE">COMERCIANTE</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
          </select>
          <input
            placeholder="Teléfono"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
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
            <input
              placeholder="Municipio"
              value={municipio}
              onChange={(e) => setMunicipio(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#DCECE1] text-sm cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="btn-lighting px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            Guardar
          </button>
        </div>
      </form>
    </div>
  );
}

function RubroCrudModal({
  mode,
  rubro,
  onClose,
  onSaved,
}: {
  mode: 'create' | 'edit';
  rubro?: Rubro;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [nombre, setNombre] = useState(rubro?.nombre || '');
  const [categoria, setCategoria] = useState(rubro?.categoria || 'Hortalizas');
  const [cicloDias, setCicloDias] = useState(String(rubro?.cicloDias || 90));
  const [demanda, setDemanda] = useState(String(rubro?.demandaReferenciaTn || 100));
  const [isPending, startTransition] = useTransition();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            if (mode === 'create') {
              await adminCrearRubroAction({
                nombre,
                categoria,
                cicloDias: Number(cicloDias),
                demandaReferenciaTn: Number(demanda),
              });
            } else if (rubro) {
              await adminActualizarRubroAction({
                id: rubro.id,
                nombre,
                categoria,
                cicloDias: Number(cicloDias),
                demandaReferenciaTn: Number(demanda),
              });
            }
            onSaved();
          });
        }}
        className="bg-white border border-[#DCECE1] rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-emerald-950">
            {mode === 'create' ? 'Nuevo Rubro' : 'Editar Rubro'}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        <div className="space-y-3">
          <input
            required
            placeholder="Nombre del rubro (ej. Café Arábigo)"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          />
          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          >
            {CATEGORIAS_INIA.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ciclo (Días)
              </label>
              <input
                type="number"
                required
                value={cicloDias}
                onChange={(e) => setCicloDias(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Demanda Ref. (Tn)
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={demanda}
                onChange={(e) => setDemanda(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#DCECE1] text-sm cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="btn-lighting px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            Guardar Rubro
          </button>
        </div>
      </form>
    </div>
  );
}

function SiembraCrudModal({
  mode,
  siembra,
  agricultores,
  rubros,
  onClose,
  onSaved,
}: {
  mode: 'create' | 'edit';
  siembra?: SiembraGps;
  agricultores: User[];
  rubros: Rubro[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [agricultorId, setAgricultorId] = useState(
    siembra?.agricultorId || agricultores[0]?.id || ''
  );
  const [rubroId, setRubroId] = useState(siembra?.rubroId || rubros[0]?.id || '');
  const [nombreParcela, setNombreParcela] = useState(siembra?.nombreParcela || '');
  const [estado, setEstado] = useState(siembra?.estado || 'Mérida');
  const [municipio, setMunicipio] = useState(siembra?.municipio || '');
  const [latitud, setLatitud] = useState(String(siembra?.latitud ?? 8.75));
  const [longitud, setLongitud] = useState(String(siembra?.longitud ?? -70.91));
  const [hectareas, setHectareas] = useState(String(siembra?.hectareas ?? 10));
  const [toneladas, setToneladas] = useState(
    String(siembra?.toneladasEstimadas ?? 50)
  );
  const [precio, setPrecio] = useState(
    String(siembra?.precioEstimadoUsdKg ?? 0.7)
  );
  const [etapa, setEtapa] = useState<
    'PREPARACION' | 'SIEMBRA' | 'CRECIMIENTO' | 'FLORACION' | 'COSECHA_LISTA'
  >(siembra?.etapaActual || 'CRECIMIENTO');
  const [fecha, setFecha] = useState(
    siembra?.fechaEstimadaCosecha || '2027-02-01'
  );
  const [isPending, startTransition] = useTransition();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const payload = {
              agricultorId,
              rubroId,
              nombreParcela,
              estado,
              municipio,
              latitud: Number(latitud),
              longitud: Number(longitud),
              hectareas: Number(hectareas),
              toneladasEstimadas: Number(toneladas),
              precioEstimadoUsdKg: Number(precio),
              etapaActual: etapa,
              fechaEstimadaCosecha: fecha,
            };
            if (mode === 'create') {
              await adminCrearSiembraAction(payload);
            } else if (siembra) {
              await adminActualizarSiembraAction({ id: siembra.id, ...payload });
            }
            onSaved();
          });
        }}
        className="bg-white border border-[#DCECE1] rounded-2xl w-full max-w-lg max-h-[90dvh] overflow-y-auto p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-emerald-950">
            {mode === 'create' ? 'Nueva Siembra GPS' : 'Editar Siembra GPS'}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <select
            value={agricultorId}
            onChange={(e) => setAgricultorId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          >
            {agricultores.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <select
            value={rubroId}
            onChange={(e) => setRubroId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          >
            {rubros.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nombre}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Nombre Parcela"
            value={nombreParcela}
            onChange={(e) => setNombreParcela(e.target.value)}
            className="sm:col-span-2 w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          />
          <select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          >
            {ESTADOS_VENEZUELA.map((est) => (
              <option key={est} value={est}>
                {est}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Municipio"
            value={municipio}
            onChange={(e) => setMunicipio(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          />
          <input
            type="number"
            step="any"
            required
            placeholder="Latitud"
            value={latitud}
            onChange={(e) => setLatitud(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          />
          <input
            type="number"
            step="any"
            required
            placeholder="Longitud"
            value={longitud}
            onChange={(e) => setLongitud(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          />
          <input
            type="number"
            step="0.1"
            required
            placeholder="Hectáreas"
            value={hectareas}
            onChange={(e) => setHectareas(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          />
          <input
            type="number"
            step="0.1"
            required
            placeholder="Toneladas"
            value={toneladas}
            onChange={(e) => setToneladas(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          />
          <input
            type="number"
            step="0.01"
            required
            placeholder="Precio $/kg"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          />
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
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          >
            {ETAPAS_CULTIVO.map((et) => (
              <option key={et.value} value={et.value}>
                {et.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            required
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="sm:col-span-2 w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#DCECE1] text-sm cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="btn-lighting px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            Guardar Siembra
          </button>
        </div>
      </form>
    </div>
  );
}

function PubEditModal({
  pub,
  onClose,
  onSaved,
}: {
  pub: Publicacion;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [titulo, setTitulo] = useState(pub.titulo);
  const [contenido, setContenido] = useState(pub.contenido);
  const [etapaCultivo, setEtapaCultivo] = useState(pub.etapaCultivo);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            await adminActualizarPublicacionAction({
              id: pub.id,
              titulo,
              contenido,
              etapaCultivo,
            });
            onSaved();
          });
        }}
        className="bg-white border border-[#DCECE1] rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-emerald-950">
            Moderar / Editar Publicación
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        <div className="space-y-3">
          <input
            required
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          />
          <textarea
            rows={4}
            required
            value={contenido}
            onChange={(e) => setContenido(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          />
          <select
            value={etapaCultivo}
            onChange={(e) => setEtapaCultivo(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          >
            {ETAPAS_CULTIVO.map((et) => (
              <option key={et.value} value={et.value}>
                {et.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#DCECE1] text-sm cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="btn-lighting px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            Guardar Cambios
          </button>
        </div>
      </form>
    </div>
  );
}
