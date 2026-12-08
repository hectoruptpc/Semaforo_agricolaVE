'use client';

import dynamic from 'next/dynamic';
import type { SiembraEnriquecida } from '@/lib/queries';
import type { Rubro } from '@/db/schema';

const MapaSiembrasGPS = dynamic(() => import('./MapaSiembrasGPS'), {
  ssr: false,
  loading: () => (
    <div className="bg-white border border-[#DCECE1] rounded-2xl p-12 text-center text-sm text-emerald-800 font-medium">
      Cargando mapa interactivo OpenStreetMap y coordenadas GPS...
    </div>
  ),
});

export default function MapaWrapper({
  siembras,
  rubros,
  currentUser,
}: {
  siembras: SiembraEnriquecida[];
  rubros: Rubro[];
  currentUser: {
    id: string;
    name: string;
    role: string;
    planSuscripcion: string;
    estadoSuscripcion: string;
    latitud: number | null;
    longitud: number | null;
  } | null;
}) {
  return (
    <MapaSiembrasGPS
      siembras={siembras}
      rubros={rubros}
      currentUser={currentUser}
    />
  );
}
