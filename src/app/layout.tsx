import type { Metadata } from 'next';
import './globals.css';
import 'leaflet/dist/leaflet.css';
import Navbar from '@/components/Navbar';
import VisitTracker from '@/components/VisitTracker';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Semáforo Agrícola Social VE — Red Agroalimentaria y GPS',
  description:
    'Plataforma AgroTech de Transformación Digital — Innova Venezuela 2026. Red social agrícola con semáforo territorial de 4 colores, geolocalización GPS y reputación verificada.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html lang="es">
      <body className="min-h-screen bg-[#F6FAF7] text-[#14261C] antialiased">
        <VisitTracker />
        {user ? (
          <>
            <Navbar
              user={{
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                avatarUrl: user.avatarUrl,
                planSuscripcion: user.planSuscripcion,
                estadoSuscripcion: user.estadoSuscripcion,
              }}
            />
            {/* Compensación estricta Zero-Overlap para Navbar (h-16) y BottomTabBar móvil (h-16) */}
            <main className="pt-20 pb-24 md:pb-10 max-w-6xl mx-auto px-4">
              {children}
            </main>
          </>
        ) : (
          <main className="min-h-screen w-full">{children}</main>
        )}
      </body>
    </html>
  );
}
