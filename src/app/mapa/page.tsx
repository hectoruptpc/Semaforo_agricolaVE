import { redirect } from 'next/navigation';
import MapaWrapper from '@/components/MapaWrapper';
import { getCurrentUser } from '@/lib/auth';
import { getSemaforoData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function MapaPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  const data = await getSemaforoData(user);

  return (
    <MapaWrapper
      siembras={data.siembrasEnriquecidas}
      rubros={data.rubros}
      currentUser={
        user
          ? {
              id: user.id,
              name: user.name,
              role: user.role,
              planSuscripcion: user.planSuscripcion,
              estadoSuscripcion: user.estadoSuscripcion,
              latitud: user.latitud,
              longitud: user.longitud,
            }
          : null
      }
    />
  );
}
