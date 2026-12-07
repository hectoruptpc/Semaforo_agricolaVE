'use client';

import { useState, useTransition } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  Sprout,
  AlertCircle,
  MapPin,
  Tractor,
  Store,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ESTADOS_VENEZUELA, MUNICIPIOS_POR_ESTADO } from '@/lib/agro-logic';
import { registrarUsuarioDemoAction } from '@/app/actions/social';

export default function LoginClient({
  googleEnabled,
}: {
  googleEnabled: boolean;
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Campos de Registro
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'AGRICULTOR' | 'COMERCIANTE'>('AGRICULTOR');
  const [regEstado, setRegEstado] = useState<string>('Mérida');
  const [regMunicipio, setRegMunicipio] = useState<string>(
    MUNICIPIOS_POR_ESTADO['Mérida'][0]
  );
  const [regTelefono, setRegTelefono] = useState('');

  async function handleCredentialsLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    startTransition(async () => {
      const res = await signIn('credentials', {
        identifier,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError(
          'Usuario o contraseña incorrectos. Verifica tus datos o usa un acceso rápido.'
        );
        return;
      }
      router.push('/');
      router.refresh();
    });
  }

  function handleGoogleClick() {
    setError(null);
    setInfo(null);
    if (!googleEnabled) {
      setInfo(
        'Para activar Google OAuth en este servidor, agrega AUTH_GOOGLE_ID y AUTH_GOOGLE_SECRET en .env.local. Mientras tanto puedes ingresar con usuario y contraseña o Demo 1 Clic.'
      );
      return;
    }
    signIn('google', { callbackUrl: '/' });
  }

  function handleDemoLogin(demoUserId: string, destination = '/') {
    setError(null);
    setInfo(null);
    startTransition(async () => {
      const res = await signIn('credentials', {
        demoUserId,
        redirect: false,
      });
      if (res?.error) {
        setError('No se pudo iniciar la sesión demo.');
        return;
      }
      router.push(destination);
      router.refresh();
    });
  }

  function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await registrarUsuarioDemoAction({
        name: regName,
        email: regEmail,
        password: regPassword,
        role: regRole,
        estado: regEstado,
        municipio: regMunicipio,
        telefono: regTelefono,
      });
      if (res.error) {
        setError(res.error);
        return;
      }
      if (res.id) {
        await signIn('credentials', {
          demoUserId: res.id,
          redirect: false,
        });
        setShowRegisterModal(false);
        router.push('/');
        router.refresh();
      }
    });
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* MITAD IZQUIERDA: PORTADA VISUAL DE LA PLATAFORMA */}
      <section className="relative min-h-[300px] lg:min-h-screen flex flex-col justify-between p-8 md:p-12 overflow-hidden bg-emerald-950 text-white">
        <img
          src="/images/portada-agro.svg"
          alt="Campo agrícola venezolano"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/90 via-emerald-950/55 to-emerald-950/40" />

        {/* Cabecera superior izquierda */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 shrink-0 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
            <Sprout className="w-6 h-6 text-lime-300" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold tracking-wide uppercase text-lime-300 truncate">
              Innova Venezuela 2026
            </p>
            <p className="text-xs text-emerald-100 truncate">
              Plataforma AgroTech • Catálogo Oficial INIA
            </p>
          </div>
        </div>

        {/* Contenido central de la portada */}
        <div className="relative z-10 my-auto py-8 max-w-lg space-y-5">
          <h1 className="text-3xl md:text-5xl font-extrabold leading-tight tracking-tight">
            Semáforo Agrícola Social VE
          </h1>
          <p className="text-sm md:text-base text-emerald-100/95 leading-relaxed">
            La red agroalimentaria que conecta en tiempo real a{' '}
            <strong className="text-white">Agricultores</strong> y{' '}
            <strong className="text-white">Comerciantes</strong> mediante
            geolocalización GPS, diario visual de cosechas y el semáforo
            territorial de 4 colores.
          </p>

          {/* Tarjeta translúcida del Semáforo de 4 Colores */}
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-lime-200 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              Semáforo Territorial de 4 Estados
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              <div className="flex items-center gap-2 bg-emerald-950/40 px-3 py-2 rounded-xl border border-emerald-400/25">
                <span>🟢</span>
                <span>Verde • Óptimo</span>
              </div>
              <div className="flex items-center gap-2 bg-emerald-950/40 px-3 py-2 rounded-xl border border-amber-400/25">
                <span>🟡</span>
                <span>Amarillo • Alerta</span>
              </div>
              <div className="flex items-center gap-2 bg-emerald-950/40 px-3 py-2 rounded-xl border border-red-400/25">
                <span>🔴</span>
                <span>Rojo • Escasez</span>
              </div>
              <div className="flex items-center gap-2 bg-emerald-950/40 px-3 py-2 rounded-xl border border-orange-400/25">
                <span>🟠</span>
                <span>Naranja • Sobreoferta</span>
              </div>
            </div>
          </div>
        </div>

        {/* Pie izquierdo */}
        <div className="relative z-10 text-xs text-emerald-200/80 flex flex-wrap items-center justify-between gap-2">
          <span>35 Rubros Oficiales INIA Venezuela</span>
          <span>GPS Haversine • Reputación 1–5 ⭐</span>
        </div>
      </section>

      {/* MITAD DERECHA: LOGIN LIMPIO ESTILO PORTADA */}
      <section className="flex flex-col justify-center items-center px-6 py-10 md:px-12 bg-white">
        <div className="w-full max-w-[410px] space-y-6">
          {/* Logo centrado + título */}
          <div className="text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-emerald-600 to-lime-600 text-white flex items-center justify-center shadow-md">
              <Sprout className="w-8 h-8" />
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900">
              Iniciar sesión en Semáforo Agrícola VE
            </h2>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
              {info}
            </div>
          )}

          {/* Formulario Usuario y Contraseña */}
          <form onSubmit={handleCredentialsLogin} className="space-y-3.5">
            <div>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Usuario o correo electrónico"
                className="w-full px-4 py-3.5 rounded-2xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 transition-all"
              />
            </div>

            <div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña"
                className="w-full px-4 py-3.5 rounded-2xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="btn-lighting w-full py-3.5 rounded-full text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {isPending ? 'Ingresando...' : 'Iniciar sesión'}
            </button>
          </form>

          {/* Separador */}
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-x-0 border-t border-slate-200" />
            <span className="relative bg-white px-3 text-xs font-medium text-slate-400">
              o continúa con
            </span>
          </div>

          {/* Botón Google OAuth */}
          <button
            type="button"
            onClick={handleGoogleClick}
            className="w-full py-3 px-4 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 flex items-center justify-center gap-3 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>Iniciar sesión con Google</span>
          </button>

          {/* Botón Crear cuenta nueva (estilo pill outline igual a la referencia) */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setShowRegisterModal(true);
              }}
              className="w-full py-3 px-4 rounded-full border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-sm font-bold transition-colors cursor-pointer"
            >
              Crear cuenta nueva
            </button>
          </div>

          {/* Accesos rápidos discretos para pruebas/evento */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-[11px] text-center font-semibold text-slate-400 uppercase tracking-wider">
              Acceso rápido demo (Innova 2026)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDemoLogin('agr-merida-1', '/')}
                className="py-2 px-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] hover:bg-emerald-50 text-[11px] font-bold text-emerald-900 flex flex-col items-center gap-1 cursor-pointer"
              >
                <Tractor className="w-4 h-4 text-emerald-700" />
                <span>Agricultor</span>
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDemoLogin('com-caracas-1', '/')}
                className="py-2 px-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] hover:bg-blue-50 text-[11px] font-bold text-slate-800 flex flex-col items-center gap-1 cursor-pointer"
              >
                <Store className="w-4 h-4 text-blue-700" />
                <span>Comerciante</span>
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDemoLogin('admin-cyt', '/admin')}
                className="py-2 px-2 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] hover:bg-amber-50 text-[11px] font-bold text-slate-800 flex flex-col items-center gap-1 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-amber-700" />
                <span>Superadmin</span>
              </button>
            </div>
          </div>

          <p className="text-center text-xs font-semibold text-slate-400 pt-2">
            🌱 Semáforo Agrícola Social VE • Innova Venezuela 2026
          </p>
        </div>
      </section>

      {/* MODAL CREAR CUENTA NUEVA (z-50 Zero-Overlap) */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRegister}
            className="bg-white border border-[#DCECE1] rounded-3xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-lg text-emerald-950">
                  Crear cuenta nueva
                </h3>
                <p className="text-xs text-slate-500">
                  Únete como Agricultor o Comerciante en segundos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRegRole('AGRICULTOR')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                  regRole === 'AGRICULTOR'
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                🌱 Agricultor
              </button>
              <button
                type="button"
                onClick={() => setRegRole('COMERCIANTE')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                  regRole === 'COMERCIANTE'
                    ? 'bg-blue-50 border-blue-600 text-blue-900'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                🏪 Comerciante
              </button>
            </div>

            <div className="space-y-3">
              <input
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Nombre completo o Finca / Comercio"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="Correo electrónico"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="password"
                required
                minLength={4}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Contraseña (mín. 4 caracteres)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={regEstado}
                  onChange={(e) => {
                    const est = e.target.value;
                    setRegEstado(est);
                    setRegMunicipio(MUNICIPIOS_POR_ESTADO[est]?.[0] || '');
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {ESTADOS_VENEZUELA.map((est) => (
                    <option key={est} value={est}>
                      {est}
                    </option>
                  ))}
                </select>
                <select
                  value={regMunicipio}
                  onChange={(e) => setRegMunicipio(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {(MUNICIPIOS_POR_ESTADO[regEstado] || []).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <input
                value={regTelefono}
                onChange={(e) => setRegTelefono(e.target.value)}
                placeholder="Teléfono WhatsApp (opcional)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="btn-lighting w-full py-3 rounded-full text-sm font-bold cursor-pointer"
            >
              {isPending ? 'Creando cuenta...' : 'Registrarme y Entrar'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
