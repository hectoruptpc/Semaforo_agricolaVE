import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { db, ensureDbReady } from '@/db';
import { interesesComerciales, users, siembrasGps } from '@/db/schema';
import { eq, or } from 'drizzle-orm';
import { getSemaforoData } from '@/lib/queries';
import PerfilClient from '@/components/PerfilClient';

export const dynamic = 'force-dynamic';

export default async function PerfilPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  await ensureDbReady();
  const [misIntereses, allUsers, allSiembras, semaforoData] = await Promise.all([
    db
      .select()
      .from(interesesComerciales)
      .where(
        or(
          eq(interesesComerciales.comercianteId, user.id),
          eq(interesesComerciales.agricultorId, user.id)
        )
      ),
    db.select().from(users),
    db.select().from(siembrasGps),
    getSemaforoData(user),
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const siembraMap = new Map(allSiembras.map((s) => [s.id, s]));

  const interesesDetalle = misIntereses.map((i) => {
    const contraparteId =
      i.comercianteId === user.id ? i.agricultorId : i.comercianteId;
    const contraparte = userMap.get(contraparteId);
    const parcela = i.siembraId ? siembraMap.get(i.siembraId) : null;
    return {
      id: i.id,
      estadoInteres: i.estadoInteres,
      mensajeInicial: i.mensajeInicial,
      contraparteNombre: contraparte?.name || 'Usuario',
      contraparteTelefono: contraparte?.telefono || null,
      parcelaNombre: parcela?.nombreParcela || null,
    };
  });

  const misSiembras = semaforoData.siembrasEnriquecidas.filter(
    (s) => s.agricultorId === user.id
  );

  return (
    <PerfilClient
      user={user}
      intereses={interesesDetalle}
      misSiembras={misSiembras}
      resumenRubros={semaforoData.resumenRubros}
    />
  );
}
