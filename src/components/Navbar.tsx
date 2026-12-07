'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  Sprout,
  Newspaper,
  MapPin,
  TrafficCone,
  ShieldCheck,
  UserCircle,
  LogIn,
  LogOut,
  Crown,
} from 'lucide-react';

export interface NavUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  planSuscripcion: string;
  estadoSuscripcion: string;
}

export default function Navbar({ user }: { user: NavUser | null }) {
  const pathname = usePathname();

  const navItems = [
    { href: '/', label: 'Feed Social', icon: Newspaper },
    { href: '/mapa', label: 'Mapa GPS', icon: MapPin },
    { href: '/semaforo', label: 'Semáforo 4D', icon: TrafficCone },
    ...(user?.role === 'SUPER_ADMIN'
      ? [{ href: '/admin', label: 'Superadmin', icon: ShieldCheck }]
      : []),
  ];

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <>
      {/* Barra de Navegación Superior (z-30, altura fija h-16) */}
      <header className="fixed top-0 left-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#DCECE1] shadow-xs">
        <div className="max-w-6xl mx-auto h-full px-4 flex items-center justify-between gap-3">
          {/* Logo protegido con shrink-0 y truncate */}
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 md:w-11 md:h-11 shrink-0 rounded-xl bg-gradient-to-br from-emerald-600 to-lime-600 text-white flex items-center justify-center shadow-sm">
              <Sprout className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm md:text-base text-emerald-950 truncate leading-tight">
                Semáforo Agrícola VE
              </p>
              <p className="text-[11px] text-emerald-700 font-medium truncate leading-tight">
                Red Agroalimentaria • GPS 4 Colores
              </p>
            </div>
          </Link>

          {/* Navegación Desktop */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'text-slate-600 hover:bg-emerald-50/60 hover:text-emerald-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Zona de usuario */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <>
                <Link
                  href="/perfil"
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-[#DCECE1] bg-[#F6FAF7] hover:bg-emerald-50 transition-colors max-w-[190px]"
                >
                  <img
                    src={user.avatarUrl || '/images/avatar-farmer-1.svg'}
                    alt={user.name}
                    className="w-8 h-8 shrink-0 rounded-full object-cover border border-emerald-200"
                  />
                  <div className="hidden sm:block min-w-0">
                    <p className="text-xs font-bold text-emerald-950 truncate">
                      {user.name}
                    </p>
                    <p className="text-[10px] font-semibold text-emerald-700 flex items-center gap-1 truncate">
                      {user.role === 'SUPER_ADMIN'
                        ? 'SUPERADMIN'
                        : user.role === 'COMERCIANTE'
                          ? 'Comerciante'
                          : 'Agricultor'}
                      {(user.planSuscripcion === 'PRO_MENSUAL' ||
                        user.planSuscripcion === 'EMPRESARIAL') &&
                        user.role === 'AGRICULTOR' && (
                          <Crown className="w-3 h-3 text-amber-500 shrink-0" />
                        )}
                    </p>
                  </div>
                </Link>
                <button
                  onClick={() => signOut({ callbackUrl: '/login' })}
                  title="Cerrar sesión"
                  className="p-2 rounded-xl border border-[#DCECE1] text-slate-600 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="btn-lighting px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Ingresar</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Barra Inferior Móvil (z-30, altura fija h-16) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 backdrop-blur-md border-t border-[#DCECE1] px-2 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-semibold min-w-0 ${
                active ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-emerald-700' : ''}`} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
        <Link
          href={user ? '/perfil' : '/login'}
          className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-semibold min-w-0 ${
            isActive('/perfil') || isActive('/login')
              ? 'text-emerald-700'
              : 'text-slate-500'
          }`}
        >
          <UserCircle className="w-5 h-5 shrink-0" />
          <span className="truncate">{user ? 'Perfil' : 'Entrar'}</span>
        </Link>
      </nav>
    </>
  );
}
