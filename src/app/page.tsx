import AgroFeed from '@/components/AgroFeed';
import LoginClient from '@/components/LoginClient';
import { getCurrentUser, isGoogleAuthConfigured } from '@/lib/auth';
import { getSemaforoData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getCurrentUser();

  // Mostrar primero la portada con Login si el usuario aún no ha iniciado sesión
  if (!user) {
    return <LoginClient googleEnabled={isGoogleAuthConfigured} />;
  }

  const data = await getSemaforoData(user);

  const misSiembras =
    user.role === 'SUPER_ADMIN'
      ? data.siembrasEnriquecidas
      : data.siembrasEnriquecidas.filter((s) => s.agricultorId === user.id);

  return (
    <AgroFeed
      initialPosts={data.publicacionesEnriquecidas}
      resumenRubros={data.resumenRubros}
      misSiembras={misSiembras}
      currentUser={{
        id: user.id,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatarUrl,
        planSuscripcion: user.planSuscripcion,
        estadoSuscripcion: user.estadoSuscripcion,
      }}
    />
  );
}
