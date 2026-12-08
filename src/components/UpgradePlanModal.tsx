'use client';

import { useEffect, useState, useTransition } from 'react';
import {
  X,
  Check,
  Lock,
  Crown,
  Building2,
  Sprout,
  Copy,
  CheckCircle2,
  ArrowLeft,
  Upload,
  Loader2,
  Landmark,
} from 'lucide-react';
import type { CuentaBancaria } from '@/db/schema';
import { reportarPagoTransferenciaAction } from '@/app/actions/social';

export default function UpgradePlanModal({
  open,
  onClose,
  currentPlan,
  reason,
}: {
  open: boolean;
  onClose: () => void;
  currentPlan?: string;
  reason?: string | null;
}) {
  const [step, setStep] = useState<'plans' | 'transfer' | 'success'>('plans');
  const [selectedPlan, setSelectedPlan] = useState<'PRO_MENSUAL' | 'EMPRESARIAL'>(
    'PRO_MENSUAL'
  );
  const [cuentas, setCuentas] = useState<CuentaBancaria[]>([]);
  const [loadingCuentas, setLoadingCuentas] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Formulario reporte de transferencia
  const [cuentaId, setCuentaId] = useState('');
  const [bancoEmisor, setBancoEmisor] = useState('');
  const [referencia, setReferencia] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [monto, setMonto] = useState('19.99');
  const [comprobanteUrl, setComprobanteUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) {
      setStep('plans');
      setError(null);
      return;
    }
    setLoadingCuentas(true);
    fetch('/api/bank-accounts')
      .then((r) => r.json())
      .then((d) => {
        const list: CuentaBancaria[] = d.cuentas || [];
        setCuentas(list);
        if (list.length > 0) setCuentaId(list[0].id);
      })
      .catch(() => {})
      .finally(() => setLoadingCuentas(false));
  }, [open]);

  if (!open) return null;

  function elegirPlan(plan: 'PRO_MENSUAL' | 'EMPRESARIAL') {
    setSelectedPlan(plan);
    setMonto(plan === 'EMPRESARIAL' ? '49.00' : '19.99');
    setError(null);
    setStep('transfer');
  }

  function copiar(texto: string, key: string) {
    navigator.clipboard?.writeText(texto);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleUploadComprobante(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const presignRes = await fetch('/api/upload/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
          purpose: 'comprobante',
        }),
      });
      const presignData = await presignRes.json();

      if (presignData.mode === 'r2' && presignData.uploadUrl) {
        await fetch(presignData.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        });
        setComprobanteUrl(presignData.publicUrl);
      } else {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('purpose', 'comprobante');
        const localRes = await fetch('/api/upload', {
          method: 'POST',
          body: fd,
        });
        const localData = await localRes.json();
        if (localData.url) {
          setComprobanteUrl(localData.url);
        } else {
          setError(localData.error || 'No se pudo subir el comprobante.');
        }
      }
    } catch {
      setError('Error al subir el comprobante.');
    } finally {
      setUploading(false);
    }
  }

  function handleSubmitTransfer(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await reportarPagoTransferenciaAction({
        cuentaBancariaId: cuentaId,
        planSolicitado: selectedPlan,
        bancoEmisor,
        numeroReferencia: referencia,
        fechaTransferencia: fecha,
        montoTransferido: Number(monto),
        comprobanteUrl,
      });
      if (res.error) {
        setError(res.error);
        return;
      }
      setStep('success');
    });
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#F6FAF7] border border-[#DCECE1] rounded-3xl w-full max-w-5xl max-h-[90dvh] overflow-y-auto p-5 md:p-7 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            {step === 'transfer' && (
              <button
                type="button"
                onClick={() => setStep('plans')}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline mb-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Volver a los planes
              </button>
            )}
            <h2 className="text-xl md:text-2xl font-extrabold text-emerald-950">
              {step === 'plans'
                ? 'Mejora tu Plan en Semáforo Agrícola Social VE'
                : step === 'transfer'
                  ? `Pago por Transferencia — ${selectedPlan === 'EMPRESARIAL' ? 'Plan Empresarial ($49.00/mes)' : 'Plan PRO Mensual ($19.99/mes)'}`
                  : '¡Reporte de Transferencia Enviado!'}
            </h2>
            {reason && step === 'plans' && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                {reason}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white border border-[#DCECE1] hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        {/* PASO 1: 3 TARJETAS COMPARATIVAS */}
        {step === 'plans' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            {/* Tarjeta 1: Plan Gratuito */}
            <div className="bg-white border border-[#DCECE1] rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full">
                    <Sprout className="w-3.5 h-3.5" /> Plan Gratuito
                  </span>
                  {currentPlan === 'GRATUITO' && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300">
                      Plan Actual
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-3xl font-extrabold text-emerald-950">
                    $0 <span className="text-xs font-semibold text-slate-500">/mes</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Pequeño productor o conuquero que inicia en la red.
                  </p>
                </div>
                <ul className="space-y-2 text-xs text-slate-700 pt-2 border-t border-[#DCECE1]">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Acceso al Semáforo Territorial de 4 Colores (Estado/Municipio)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Registro básico de siembras (catálogo INIA)</span>
                  </li>
                  <li className="flex items-start gap-2 text-slate-400">
                    <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Sin GPS exacto de finca ni pines detallados</span>
                  </li>
                  <li className="flex items-start gap-2 text-slate-400">
                    <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Sin contacto directo (&quot;Me Interesa&quot;) ni comentarios</span>
                  </li>
                  <li className="flex items-start gap-2 text-slate-400">
                    <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>Sin carga de fotos/videos ni correos de respuesta</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                disabled
                className="w-full py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] text-xs font-bold text-slate-500"
              >
                {currentPlan === 'GRATUITO' ? 'Tu Plan Actual' : 'Plan Básico'}
              </button>
            </div>

            {/* Tarjeta 2: Plan PRO Mensual (Más Popular) */}
            <div className="bg-white border-2 border-emerald-600 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-md relative">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-300">
                    <Crown className="w-3.5 h-3.5 text-amber-600" /> Plan PRO Mensual
                  </span>
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white uppercase">
                    Más Popular
                  </span>
                </div>
                <div>
                  <p className="text-3xl font-extrabold text-emerald-950">
                    $19.99 <span className="text-xs font-semibold text-slate-500">/mes</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Agricultores y comerciantes activos que venden y compran cada semana.
                  </p>
                </div>
                <ul className="space-y-2 text-xs text-slate-800 pt-2 border-t border-[#DCECE1]">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Ubicación GPS exacta</strong> de fincas, haciendas y comercios</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Contacto directo ilimitado</strong> (&quot;Me Interesa&quot;, teléfono y WhatsApp)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Comentarios e interacción</strong> activa en el feed social</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Subida de fotos y videos</strong> de campo en Cloudflare R2</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Correos automáticos de respuesta</strong> + Sello dorado PRO + Bono Haversine (+15 pts)</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => elegirPlan('PRO_MENSUAL')}
                className="btn-lighting w-full py-3 rounded-xl text-xs font-bold cursor-pointer"
              >
                Seleccionar Plan PRO ($19.99/mes)
              </button>
            </div>

            {/* Tarjeta 3: Plan Empresarial */}
            <div className="bg-gradient-to-b from-emerald-950 to-emerald-900 text-white border border-emerald-700 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-md">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200 bg-white/15 px-2.5 py-1 rounded-full">
                    <Building2 className="w-3.5 h-3.5" /> Plan Empresarial
                  </span>
                  {currentPlan === 'EMPRESARIAL' && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-amber-950">
                      Plan Actual
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-3xl font-extrabold">
                    $49.00 <span className="text-xs font-semibold text-emerald-200">/mes</span>
                  </p>
                  <p className="text-xs text-emerald-100/90 mt-1">
                    Agropecuarias, cooperativas, asociaciones y mayoristas de alto volumen.
                  </p>
                </div>
                <ul className="space-y-2 text-xs text-emerald-50 pt-2 border-t border-white/15">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                    <span><strong>Todo lo incluido en el Plan PRO</strong></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                    <span><strong>Máxima prioridad en el Feed (Nivel 3)</strong> por encima de PRO y Gratuito</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                    <span><strong>Sello destacado EMPRESARIAL</strong> verificado</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                    <span>Gestión multi-finca y despachos por gandola a agroindustria</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-lime-400 shrink-0 mt-0.5" />
                    <span>Reportes exportables y soporte prioritario</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => elegirPlan('EMPRESARIAL')}
                className="btn-lighting-amber w-full py-3 rounded-xl text-xs font-bold cursor-pointer"
              >
                Seleccionar Plan Empresarial ($49.00/mes)
              </button>
            </div>
          </div>
        )}

        {/* PASO 2: PAGO EXCLUSIVO POR TRANSFERENCIA BANCARIA */}
        {step === 'transfer' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Cuentas Bancarias Receptoras */}
            <div className="lg:col-span-5 space-y-3">
              <div className="bg-white border border-[#DCECE1] rounded-2xl p-4 space-y-1">
                <h3 className="font-extrabold text-sm text-emerald-950 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-emerald-700" />
                  1. Realiza la transferencia a una cuenta oficial
                </h3>
                <p className="text-xs text-slate-600">
                  Haz clic para seleccionar la cuenta destino y copia los datos en 1 clic.
                </p>
              </div>

              {loadingCuentas ? (
                <div className="bg-white border border-[#DCECE1] rounded-2xl p-6 text-center text-xs text-slate-500">
                  Cargando cuentas bancarias autorizadas...
                </div>
              ) : cuentas.length === 0 ? (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900">
                  No hay cuentas bancarias activas configuradas por el Superadmin.
                </div>
              ) : (
                cuentas.map((c) => {
                  const selected = cuentaId === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setCuentaId(c.id)}
                      className={`bg-white rounded-2xl p-4 border-2 transition-all cursor-pointer space-y-2 ${
                        selected
                          ? 'border-emerald-600 shadow-sm'
                          : 'border-[#DCECE1] hover:border-emerald-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-extrabold text-sm text-emerald-950">
                          {c.banco}
                        </p>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          {c.moneda}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        <strong>Titular:</strong> {c.titular} ({c.tipoCuenta})
                      </p>
                      <div className="flex items-center justify-between bg-[#F6FAF7] px-3 py-2 rounded-xl border border-[#DCECE1] text-xs">
                        <span className="font-mono font-bold text-slate-900 truncate">
                          {c.numeroCuenta}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            copiar(c.numeroCuenta, `${c.id}-cta`);
                          }}
                          className="text-emerald-700 font-bold inline-flex items-center gap-1 ml-2 shrink-0 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          {copiedId === `${c.id}-cta` ? 'Copiado' : 'Copiar'}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                        <span>
                          <strong>RIF/CI:</strong> {c.rifCedula}
                        </span>
                        {c.pagoMovilTelefono && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              copiar(c.pagoMovilTelefono!, `${c.id}-pm`);
                            }}
                            className="text-emerald-700 font-semibold hover:underline cursor-pointer"
                          >
                            Pago Móvil: {c.pagoMovilTelefono}{' '}
                            {copiedId === `${c.id}-pm` ? '(✓)' : ''}
                          </button>
                        )}
                      </div>
                      {c.tasaReferencial && (
                        <p className="text-[11px] text-slate-500">
                          Ref: {c.tasaReferencial}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Formulario de Reporte de Pago */}
            <form
              onSubmit={handleSubmitTransfer}
              className="lg:col-span-7 bg-white border border-[#DCECE1] rounded-2xl p-5 space-y-4"
            >
              <h3 className="font-extrabold text-sm text-emerald-950">
                2. Reporta tu Transferencia Bancaria
              </h3>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cuenta Bancaria Destino
                  </label>
                  <select
                    required
                    value={cuentaId}
                    onChange={(e) => setCuentaId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
                  >
                    {cuentas.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.banco} — {c.numeroCuenta}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Banco Emisor (desde donde transfieres)
                  </label>
                  <input
                    required
                    value={bancoEmisor}
                    onChange={(e) => setBancoEmisor(e.target.value)}
                    placeholder="Ej: Banesco, BDV, Mercantil, Provincial"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Número de Referencia (Obligatorio)
                  </label>
                  <input
                    required
                    value={referencia}
                    onChange={(e) => setReferencia(e.target.value)}
                    placeholder="Ej: 0048291736"
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fecha de Transferencia
                  </label>
                  <input
                    type="date"
                    required
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Monto Transferido (USD equiv.)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={monto}
                    onChange={(e) => setMonto(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7]"
                  />
                </div>
              </div>

              {/* Comprobante opcional */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Comprobante / Captura de Transferencia (Opcional)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] hover:bg-emerald-50 text-xs font-bold text-emerald-800 cursor-pointer">
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    <span>
                      {uploading
                        ? 'Subiendo captura...'
                        : comprobanteUrl
                          ? 'Cambiar comprobante'
                          : 'Subir captura (R2)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleUploadComprobante}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                  {comprobanteUrl && (
                    <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Comprobante adjunto
                    </span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending || uploading || cuentas.length === 0}
                className="btn-lighting w-full py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {isPending
                  ? 'Enviando reporte...'
                  : 'Enviar Reporte de Transferencia'}
              </button>
            </form>
          </div>
        )}

        {/* PASO 3: CONFIRMACIÓN */}
        {step === 'success' && (
          <div className="bg-white border border-[#DCECE1] rounded-2xl p-8 text-center space-y-4 max-w-lg mx-auto">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-extrabold text-emerald-950">
              Pago en estado: PENDIENTE_VERIFICACION
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Registramos tu referencia <strong>{referencia}</strong> para el{' '}
              <strong>
                {selectedPlan === 'EMPRESARIAL'
                  ? 'Plan Empresarial ($49.00/mes)'
                  : 'Plan PRO Mensual ($19.99/mes)'}
              </strong>
              . Apenas el Superadmin verifique la transferencia en banco, tu plan se activará por 30 días y recibirás un correo de confirmación.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-lighting px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer"
            >
              Entendido
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
