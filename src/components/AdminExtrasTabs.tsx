'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  Landmark,
  Receipt,
  Activity,
  CheckCircle2,
  XCircle,
  Plus,
  Pencil,
  Trash2,
  X,
  ExternalLink,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import type {
  User,
  CuentaBancaria,
  PagoTransferencia,
  VisitaUsuario,
} from '@/db/schema';
import {
  adminCrearCuentaBancariaAction,
  adminActualizarCuentaBancariaAction,
  adminToggleCuentaBancariaAction,
  adminEliminarCuentaBancariaAction,
  adminAprobarPagoAction,
  adminRechazarPagoAction,
} from '@/app/actions/admin';

export function AdminPagosTab({
  pagos,
  users,
  cuentas,
  onToast,
  onRefresh,
}: {
  pagos: PagoTransferencia[];
  users: User[];
  cuentas: CuentaBancaria[];
  onToast: (msg: string) => void;
  onRefresh: () => void;
}) {
  const [filterEstado, setFilterEstado] = useState<string>('PENDIENTE_VERIFICACION');
  const [isPending, startTransition] = useTransition();

  const userMap = new Map(users.map((u) => [u.id, u]));
  const cuentaMap = new Map(cuentas.map((c) => [c.id, c]));

  const filtered = pagos.filter((p) =>
    filterEstado === 'TODOS' ? true : p.estado === filterEstado
  );

  return (
    <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-sm text-emerald-950 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-700" />
            Bandeja de Pagos por Transferencia Bancaria ({pagos.length})
          </h2>
          <p className="text-[11px] text-slate-500">
            Valida la referencia bancaria y activa el Plan PRO o Empresarial por 30 días en 1 clic.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['PENDIENTE_VERIFICACION', 'APROBADO', 'RECHAZADO', 'TODOS'].map(
            (st) => (
              <button
                key={st}
                onClick={() => setFilterEstado(st)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  filterEstado === st
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-[#F6FAF7] text-slate-600 border-[#DCECE1]'
                }`}
              >
                {st === 'PENDIENTE_VERIFICACION' ? 'Pendientes' : st}
              </button>
            )
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500 bg-[#F6FAF7] rounded-xl border border-[#DCECE1]">
          No hay reportes de pago en esta categoría.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DCECE1] text-slate-500 uppercase text-[11px]">
                <th className="py-3 px-2">Usuario / Plan</th>
                <th className="py-3 px-2">Transferencia</th>
                <th className="py-3 px-2">Cuenta Destino</th>
                <th className="py-3 px-2">Estado</th>
                <th className="py-3 px-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCECE1]">
              {filtered.map((p) => {
                const usr = userMap.get(p.usuarioId);
                const cta = cuentaMap.get(p.cuentaBancariaId);
                return (
                  <tr key={p.id} className="hover:bg-[#F6FAF7]/70">
                    <td className="py-3 px-2">
                      <p className="font-bold text-emerald-950">
                        {usr?.name || p.usuarioId}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Solicita:{' '}
                        <strong className="text-emerald-800">
                          {p.planSolicitado}
                        </strong>{' '}
                        • ${p.montoTransferido.toFixed(2)}
                      </p>
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-mono font-bold text-slate-900">
                        Ref: {p.numeroReferencia}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Emisor: {p.bancoEmisor} • {p.fechaTransferencia}
                      </p>
                      {p.comprobanteUrl && (
                        <a
                          href={p.comprobanteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline mt-0.5"
                        >
                          Ver comprobante <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </td>
                    <td className="py-3 px-2 text-slate-600">
                      <p className="font-semibold text-slate-800">
                        {cta?.banco || 'Cuenta'}
                      </p>
                      <p className="text-[11px] font-mono">
                        {cta?.numeroCuenta || '—'}
                      </p>
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          p.estado === 'APROBADO'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : p.estado === 'PENDIENTE_VERIFICACION'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-red-100 text-red-800 border-red-300'
                        }`}
                      >
                        {p.estado}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex justify-end gap-1.5 flex-wrap">
                        {p.estado === 'PENDIENTE_VERIFICACION' && (
                          <>
                            <button
                              disabled={isPending}
                              onClick={() =>
                                startTransition(async () => {
                                  const res = await adminAprobarPagoAction(p.id);
                                  if (res.error) onToast(res.error);
                                  else {
                                    onToast(
                                      `¡Plan activado por 30 días (hasta ${res.fechaVencimiento})!`
                                    );
                                    onRefresh();
                                  }
                                })
                              }
                              className="btn-lighting px-3 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Aprobar y Activar Plan
                            </button>
                            <button
                              disabled={isPending}
                              onClick={() =>
                                startTransition(async () => {
                                  await adminRechazarPagoAction(p.id);
                                  onToast('Pago marcado como rechazado.');
                                  onRefresh();
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Rechazar
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function AdminCuentasBancariasTab({
  cuentas,
  onToast,
  onRefresh,
}: {
  cuentas: CuentaBancaria[];
  onToast: (msg: string) => void;
  onRefresh: () => void;
}) {
  const [modal, setModal] = useState<{
    mode: 'create' | 'edit';
    cuenta?: CuentaBancaria;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <section className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-sm text-emerald-950 flex items-center gap-2">
            <Landmark className="w-4 h-4 text-emerald-700" />
            Cuentas Bancarias Receptoras ({cuentas.length})
          </h2>
          <p className="text-[11px] text-slate-500">
            Solo las cuentas activas se muestran a los usuarios al mejorar a Plan PRO o Empresarial.
          </p>
        </div>
        <button
          onClick={() => setModal({ mode: 'create' })}
          className="btn-lighting px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" /> Nueva Cuenta
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cuentas.map((c) => (
          <div
            key={c.id}
            className={`p-4 rounded-2xl border space-y-2 ${
              c.activa
                ? 'bg-[#F6FAF7] border-[#DCECE1]'
                : 'bg-slate-50 border-slate-200 opacity-75'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-extrabold text-sm text-emerald-950">
                  {c.banco}
                </p>
                <p className="text-xs text-slate-600">
                  {c.titular} • {c.rifCedula}
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  c.activa
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-slate-200 text-slate-600 border-slate-300'
                }`}
              >
                {c.activa ? 'ACTIVA' : 'INACTIVA'}
              </span>
            </div>

            <p className="font-mono text-xs font-bold bg-white px-3 py-2 rounded-xl border border-[#DCECE1]">
              {c.numeroCuenta} ({c.tipoCuenta})
            </p>

            <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
              {c.pagoMovilTelefono && (
                <span>Pago Móvil: {c.pagoMovilTelefono}</span>
              )}
              <span>Moneda: {c.moneda}</span>
              {c.tasaReferencial && <span>Ref: {c.tasaReferencial}</span>}
            </div>

            <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#DCECE1]">
              <button
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await adminToggleCuentaBancariaAction(c.id, !c.activa);
                    onToast(
                      c.activa ? 'Cuenta desactivada.' : 'Cuenta activada.'
                    );
                    onRefresh();
                  })
                }
                className="px-2.5 py-1.5 rounded-lg border border-[#DCECE1] bg-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {c.activa ? (
                  <>
                    <ToggleRight className="w-4 h-4 text-emerald-700" /> Desactivar
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-4 h-4 text-slate-500" /> Activar
                  </>
                )}
              </button>
              <button
                onClick={() => setModal({ mode: 'edit', cuenta: c })}
                className="p-1.5 rounded-lg border border-[#DCECE1] bg-white hover:bg-emerald-50 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                disabled={isPending}
                onClick={() => {
                  if (!confirm(`¿Eliminar cuenta ${c.banco}?`)) return;
                  startTransition(async () => {
                    await adminEliminarCuentaBancariaAction(c.id);
                    onToast('Cuenta bancaria eliminada.');
                    onRefresh();
                  });
                }}
                className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <CuentaBancariaModal
          mode={modal.mode}
          cuenta={modal.cuenta}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            onRefresh();
          }}
        />
      )}
    </section>
  );
}

function CuentaBancariaModal({
  mode,
  cuenta,
  onClose,
  onSaved,
}: {
  mode: 'create' | 'edit';
  cuenta?: CuentaBancaria;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [banco, setBanco] = useState(cuenta?.banco || '');
  const [tipoCuenta, setTipoCuenta] = useState(
    cuenta?.tipoCuenta || 'Corriente / Pago Móvil'
  );
  const [numeroCuenta, setNumeroCuenta] = useState(cuenta?.numeroCuenta || '');
  const [titular, setTitular] = useState(cuenta?.titular || '');
  const [rifCedula, setRifCedula] = useState(cuenta?.rifCedula || '');
  const [pagoMovil, setPagoMovil] = useState(cuenta?.pagoMovilTelefono || '');
  const [moneda, setMoneda] = useState(cuenta?.moneda || 'VES (Tasa BCV) / USD');
  const [tasa, setTasa] = useState(
    cuenta?.tasaReferencial || 'Tasa oficial BCV del día'
  );
  const [isPending, startTransition] = useTransition();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            if (mode === 'create') {
              await adminCrearCuentaBancariaAction({
                banco,
                tipoCuenta,
                numeroCuenta,
                titular,
                rifCedula,
                pagoMovilTelefono: pagoMovil,
                moneda,
                tasaReferencial: tasa,
              });
            } else if (cuenta) {
              await adminActualizarCuentaBancariaAction({
                id: cuenta.id,
                banco,
                tipoCuenta,
                numeroCuenta,
                titular,
                rifCedula,
                pagoMovilTelefono: pagoMovil,
                moneda,
                tasaReferencial: tasa,
                activa: cuenta.activa,
              });
            }
            onSaved();
          });
        }}
        className="bg-white border border-[#DCECE1] rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-6 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-emerald-950">
            {mode === 'create'
              ? 'Nueva Cuenta Bancaria'
              : 'Editar Cuenta Bancaria'}
          </h3>
          <button type="button" onClick={onClose} className="cursor-pointer">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <input
          required
          placeholder="Banco (ej. Banco de Venezuela, Banesco)"
          value={banco}
          onChange={(e) => setBanco(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
        />
        <input
          required
          placeholder="Tipo de cuenta (Corriente, Ahorro, Pago Móvil)"
          value={tipoCuenta}
          onChange={(e) => setTipoCuenta(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
        />
        <input
          required
          placeholder="Número de cuenta (20 dígitos)"
          value={numeroCuenta}
          onChange={(e) => setNumeroCuenta(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm font-mono"
        />
        <input
          required
          placeholder="Titular"
          value={titular}
          onChange={(e) => setTitular(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            required
            placeholder="RIF / Cédula"
            value={rifCedula}
            onChange={(e) => setRifCedula(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          />
          <input
            placeholder="Teléfono Pago Móvil"
            value={pagoMovil}
            onChange={(e) => setPagoMovil(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            required
            placeholder="Moneda"
            value={moneda}
            onChange={(e) => setMoneda(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          />
          <input
            placeholder="Tasa referencial"
            value={tasa}
            onChange={(e) => setTasa(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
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
            Guardar Cuenta
          </button>
        </div>
      </form>
    </div>
  );
}

export function AdminVisitasTab({
  visitas,
  users,
}: {
  visitas: VisitaUsuario[];
  users: User[];
}) {
  const [filterRol, setFilterRol] = useState('TODOS');
  const [filterPlan, setFilterPlan] = useState('TODOS');
  const [filterFecha, setFilterFecha] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const userMap = new Map(users.map((u) => [u.id, u]));
  const hoyStr = new Date().toISOString().slice(0, 10);

  const stats = useMemo(() => {
    const visitasHoy = visitas.filter((v) => {
      const d = v.fechaVisita
        ? new Date(v.fechaVisita).toISOString().slice(0, 10)
        : '';
      return d === hoyStr;
    }).length;

    const registradosUnicos = new Set(
      visitas.filter((v) => v.usuarioId).map((v) => v.usuarioId)
    ).size;
    const anonimosUnicos = new Set(
      visitas.filter((v) => !v.usuarioId).map((v) => v.ipHash || v.id)
    ).size;

    const rutaCounts = new Map<string, number>();
    for (const v of visitas) {
      rutaCounts.set(v.rutaVisitada, (rutaCounts.get(v.rutaVisitada) || 0) + 1);
    }
    const topRutas = Array.from(rutaCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return { visitasHoy, registradosUnicos, anonimosUnicos, topRutas };
  }, [visitas, hoyStr]);

  const filtered = useMemo(() => {
    return visitas.filter((v) => {
      if (filterRol !== 'TODOS' && v.rol !== filterRol) return false;
      if (filterPlan !== 'TODOS' && v.planActual !== filterPlan) return false;
      if (filterFecha) {
        const d = v.fechaVisita
          ? new Date(v.fechaVisita).toISOString().slice(0, 10)
          : '';
        if (d !== filterFecha) return false;
      }
      return true;
    });
  }, [visitas, filterRol, filterPlan, filterFecha]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <section className="space-y-4">
      {/* KPIs de Tráfico */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#DCECE1] rounded-2xl p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase">
            Visitas Hoy
          </p>
          <p className="text-2xl font-extrabold text-emerald-950 mt-1">
            {stats.visitasHoy}
          </p>
        </div>
        <div className="bg-white border border-[#DCECE1] rounded-2xl p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase">
            Usuarios Registrados Únicos
          </p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            {stats.registradosUnicos}
          </p>
        </div>
        <div className="bg-white border border-[#DCECE1] rounded-2xl p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase">
            Visitantes Anónimos Únicos
          </p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">
            {stats.anonimosUnicos}
          </p>
        </div>
        <div className="bg-white border border-[#DCECE1] rounded-2xl p-4 shadow-xs">
          <p className="text-[11px] font-bold text-slate-500 uppercase">
            Páginas Más Vistas
          </p>
          <div className="mt-1 space-y-0.5 text-xs">
            {stats.topRutas.length === 0 ? (
              <span className="text-slate-400">Sin datos</span>
            ) : (
              stats.topRutas.map(([ruta, c]) => (
                <div key={ruta} className="flex justify-between font-semibold">
                  <span className="text-emerald-950 truncate">{ruta}</span>
                  <span className="text-emerald-700">{c}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Tabla Paginada con Filtros */}
      <div className="bg-white border border-[#DCECE1] rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-sm text-emerald-950 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-700" />
            Registro de Visitas y Sesiones ({filtered.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={filterFecha}
              onChange={(e) => {
                setFilterFecha(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[#DCECE1] bg-[#F6FAF7]"
            />
            <select
              value={filterRol}
              onChange={(e) => {
                setFilterRol(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[#DCECE1] bg-[#F6FAF7]"
            >
              <option value="TODOS">Todos los roles</option>
              <option value="VISITANTE">VISITANTE</option>
              <option value="AGRICULTOR">AGRICULTOR</option>
              <option value="COMERCIANTE">COMERCIANTE</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </select>
            <select
              value={filterPlan}
              onChange={(e) => {
                setFilterPlan(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[#DCECE1] bg-[#F6FAF7]"
            >
              <option value="TODOS">Todos los planes</option>
              <option value="NINGUNO">NINGUNO</option>
              <option value="GRATUITO">GRATUITO</option>
              <option value="PRO_MENSUAL">PRO_MENSUAL</option>
              <option value="EMPRESARIAL">EMPRESARIAL</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DCECE1] text-slate-500 uppercase text-[11px]">
                <th className="py-2.5 px-2">Fecha / Hora</th>
                <th className="py-2.5 px-2">Usuario / Sesión</th>
                <th className="py-2.5 px-2">Rol / Plan</th>
                <th className="py-2.5 px-2">Ruta</th>
                <th className="py-2.5 px-2">Ubicación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCECE1]">
              {paginated.map((v) => {
                const usr = v.usuarioId ? userMap.get(v.usuarioId) : null;
                return (
                  <tr key={v.id} className="hover:bg-[#F6FAF7]/70">
                    <td className="py-2.5 px-2 text-slate-600 whitespace-nowrap">
                      {v.fechaVisita
                        ? new Date(v.fechaVisita).toLocaleString('es-VE')
                        : '—'}
                    </td>
                    <td className="py-2.5 px-2">
                      <p className="font-bold text-emerald-950">
                        {usr ? usr.name : 'Visitante Anónimo'}
                      </p>
                      <p className="text-[10px] font-mono text-slate-400">
                        IP Hash: {v.ipHash || '—'}
                      </p>
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 mr-1">
                        {v.rol}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-600">
                        {v.planActual}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 font-mono font-semibold text-emerald-800">
                      {v.rutaVisitada}
                    </td>
                    <td className="py-2.5 px-2 text-slate-600">
                      {v.estadoGps
                        ? `${v.estadoGps}${v.municipioGps ? `, ${v.municipioGps}` : ''}`
                        : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-[#DCECE1] text-xs">
            <span className="text-slate-500">
              Página {page} de {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-[#DCECE1] disabled:opacity-40 cursor-pointer"
              >
                Anterior
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded-lg border border-[#DCECE1] disabled:opacity-40 cursor-pointer"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
