export type ColorSemaforo4 = 'VERDE' | 'AMARILLO' | 'ROJO' | 'NARANJA';

export interface ResultadoSemaforo4 {
  color: ColorSemaforo4;
  etiqueta: string;
  etiquetaCorta: string;
  descripcion: string;
  accionRecomendada: string;
  badgeClass: string;
  dotClass: string;
  hexColor: string;
  ratioPorcentaje: number;
  esManual?: boolean;
}

export function obtenerResultadoPorColor(
  color: ColorSemaforo4,
  ratioPorcentaje = 100,
  esManual = false
): ResultadoSemaforo4 {
  if (color === 'ROJO') {
    return {
      color: 'ROJO',
      etiqueta: 'Desabastecimiento Crítico',
      etiquetaCorta: 'Escasez Crítica',
      descripcion:
        'Escasez alta en la zona. Prioridad para abastecimiento y venta inmediata.',
      accionRecomendada:
        'Priorizar envío de carga desde estados en Naranja o Verde. Alta oportunidad de venta.',
      badgeClass: 'bg-red-100 text-red-800 border-red-300',
      dotClass: 'bg-red-500',
      hexColor: '#DC2626',
      ratioPorcentaje,
      esManual,
    };
  }
  if (color === 'AMARILLO') {
    return {
      color: 'AMARILLO',
      etiqueta: 'Alerta Preventiva de Demanda',
      etiquetaCorta: 'Demanda en Alza',
      descripcion:
        'Inventario en descenso. Buen momento para programar siembra escalonada.',
      accionRecomendada:
        'Planificar siembras escalonadas y reservar cosechas próximas.',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
      dotClass: 'bg-amber-500',
      hexColor: '#D97706',
      ratioPorcentaje,
      esManual,
    };
  }
  if (color === 'VERDE') {
    return {
      color: 'VERDE',
      etiqueta: 'Abastecimiento Óptimo',
      etiquetaCorta: 'Equilibrio Óptimo',
      descripcion:
        'Equilibrio saludable entre oferta local y demanda comercial.',
      accionRecomendada:
        'Mantener ritmo de siembra y acuerdos comerciales estables.',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      dotClass: 'bg-emerald-500',
      hexColor: '#16A34A',
      ratioPorcentaje,
      esManual,
    };
  }
  return {
    color: 'NARANJA',
    etiqueta: 'Sobreoferta Crítica',
    etiquetaCorta: 'Sobreoferta',
    descripcion:
      'Saturación de cosecha local. Pausar nuevas siembras y movilizar excedentes.',
    accionRecomendada:
      'Frenar nuevas siembras inmediatas y activar traslado hacia zonas en Rojo o agroindustria.',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-300',
    dotClass: 'bg-orange-500',
    hexColor: '#EA580C',
    ratioPorcentaje,
    esManual,
  };
}

export function evaluarSemaforo4Colores(
  ofertaTn: number,
  demandaRefTn: number
): ResultadoSemaforo4 {
  const ratio = demandaRefTn > 0 ? (ofertaTn / demandaRefTn) * 100 : 100;
  const ratioPorcentaje = Number(ratio.toFixed(1));

  if (ratio < 55) return obtenerResultadoPorColor('ROJO', ratioPorcentaje);
  if (ratio >= 55 && ratio < 85)
    return obtenerResultadoPorColor('AMARILLO', ratioPorcentaje);
  if (ratio >= 85 && ratio <= 125)
    return obtenerResultadoPorColor('VERDE', ratioPorcentaje);
  return obtenerResultadoPorColor('NARANJA', ratioPorcentaje);
}

/** Fórmula de Haversine para calcular distancia en KM entre Comerciante y Parcela GPS */
export function calcularDistanciaKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export function calcularPuntajeRecomendacion(params: {
  distanciaKm: number | null;
  promedioEstrellas: number;
  planSuscripcion: string;
  estadoSuscripcion: string;
}): number {
  const distanciaScore =
    params.distanciaKm === null
      ? 25
      : Math.max(0, 50 - Math.min(params.distanciaKm, 500) * 0.1);
  const estrellasScore = (params.promedioEstrellas / 5) * 35;
  const proBonus =
    params.estadoSuscripcion !== 'VENCIDA' &&
    (params.planSuscripcion === 'PRO_MENSUAL' ||
      params.planSuscripcion === 'EMPRESARIAL')
      ? 15
      : 0;
  return Number((distanciaScore + estrellasScore + proBonus).toFixed(1));
}

export const ESTADOS_VENEZUELA = [
  'Amazonas',
  'Anzoátegui',
  'Apure',
  'Aragua',
  'Barinas',
  'Bolívar',
  'Carabobo',
  'Cojedes',
  'Delta Amacuro',
  'Distrito Capital',
  'Falcón',
  'Guárico',
  'La Guaira',
  'Lara',
  'Mérida',
  'Miranda',
  'Monagas',
  'Nueva Esparta',
  'Portuguesa',
  'Sucre',
  'Táchira',
  'Trujillo',
  'Yaracuy',
  'Zulia',
] as const;

export const MUNICIPIOS_POR_ESTADO: Record<string, string[]> = {
  Amazonas: ['Atures', 'Atabapo', 'Autana', 'Manapiare', 'Río Negro'],
  Anzoátegui: ['Simón Bolívar', 'Anaco', 'Freites', 'Guanipa', 'Simón Rodríguez', 'Sotillo'],
  Apure: ['San Fernando', 'Achaguas', 'Biruaca', 'Muñoz', 'Páez', 'Rómulo Gallegos'],
  Aragua: ['Girardot', 'Zamora', 'José Félix Ribas', 'Sucre', 'Tovar', 'Libertador', 'San Casimiro'],
  Barinas: ['Barinas', 'Alberto Arvelo Torrealba', 'Antonio José de Sucre', 'Bolívar', 'Obispos', 'Pedraza'],
  Bolívar: ['Angostura del Orinoco', 'Caroní', 'Piar', 'Cedeño', 'Gran Sabana', 'Roscio'],
  Carabobo: ['Valencia', 'Bejuma', 'Guacara', 'Libertador', 'Miranda', 'Montalbán', 'Puerto Cabello'],
  Cojedes: ['Ezequiel Zamora', 'Anzoátegui', 'Girardot', 'Lima Blanco', 'Pao de San Juan Bautista', 'Tinaco'],
  'Delta Amacuro': ['Tucupita', 'Antonio Díaz', 'Casacoima', 'Pedernales'],
  'Distrito Capital': ['Libertador'],
  Falcón: ['Miranda', 'Carirubana', 'Colina', 'Dabajuro', 'Federación', 'Petit', 'Silva', 'Zamora'],
  Guárico: ['Juan Germán Roscio', 'Calabozo (Francisco de Miranda)', 'Infante', 'Monagas', 'Ribas', 'Zaraza'],
  'La Guaira': ['Vargas'],
  Lara: ['Iribarren', 'Jiménez (Quíbor)', 'Andrés Eloy Blanco', 'Crespo', 'Morán', 'Palavecino', 'Torres'],
  Mérida: ['Libertador', 'Rangel (Mucuchíes)', 'Cardenal Quintero', 'Miranda', 'Pueblo Llano', 'Rivas Dávila', 'Tovar'],
  Miranda: ['Guaicaipuro', 'Acevedo', 'Brión', 'Lander', 'Páez', 'Plaza', 'Sucre', 'Zamora'],
  Monagas: ['Maturín', 'Acosta', 'Caripe', 'Cedeño', 'Ezequiel Zamora', 'Piar', 'Punceres'],
  'Nueva Esparta': ['Arismendi', 'Antolín del Campo', 'Díaz', 'Gómez', 'Maneiro', 'Mariño', 'Marcano'],
  Portuguesa: ['Páez (Acarigua)', 'Araure', 'Esteller', 'Guanare', 'Ospino', 'San Genaro de Boconoíto', 'Turén'],
  Sucre: ['Sucre', 'Andrés Eloy Blanco', 'Bermúdez', 'Montes', 'Ribero', 'Valdez'],
  Táchira: ['San Cristóbal', 'Cárdenas', 'Jáuregui (La Grita)', 'Junín', 'Lobatera', 'Uribante', 'Vargas'],
  Trujillo: ['Trujillo', 'Boconó', 'Carache', 'Escuque', 'Urdaneta', 'Valera'],
  Yaracuy: ['San Felipe', 'Bruzual', 'Nirgua', 'Peña', 'Sucre', 'Urachiche'],
  Zulia: ['Maracaibo', 'Colón', 'Francisco Javier Pulgar', 'Machiques de Perijá', 'Mara', 'Sucre', 'Valmore Rodríguez'],
};

const CENTROIDES_ESTADOS_VE: Array<{
  estado: string;
  municipio: string;
  lat: number;
  lon: number;
}> = [
  { estado: 'Amazonas', municipio: 'Atures', lat: 5.6639, lon: -67.6236 },
  { estado: 'Anzoátegui', municipio: 'Simón Bolívar', lat: 10.1362, lon: -64.6862 },
  { estado: 'Apure', municipio: 'San Fernando', lat: 7.8878, lon: -67.4724 },
  { estado: 'Aragua', municipio: 'Zamora', lat: 10.0386, lon: -67.4894 },
  { estado: 'Barinas', municipio: 'Barinas', lat: 8.6226, lon: -70.2075 },
  { estado: 'Bolívar', municipio: 'Angostura del Orinoco', lat: 8.1292, lon: -63.5409 },
  { estado: 'Carabobo', municipio: 'Valencia', lat: 10.162, lon: -68.0077 },
  { estado: 'Cojedes', municipio: 'Ezequiel Zamora', lat: 9.6612, lon: -68.5827 },
  { estado: 'Delta Amacuro', municipio: 'Tucupita', lat: 9.0581, lon: -62.05 },
  { estado: 'Distrito Capital', municipio: 'Libertador', lat: 10.4806, lon: -66.9036 },
  { estado: 'Falcón', municipio: 'Miranda', lat: 11.4045, lon: -69.6734 },
  { estado: 'Guárico', municipio: 'Calabozo (Francisco de Miranda)', lat: 8.9242, lon: -67.4293 },
  { estado: 'La Guaira', municipio: 'Vargas', lat: 10.599, lon: -66.9332 },
  { estado: 'Lara', municipio: 'Jiménez (Quíbor)', lat: 9.9286, lon: -69.6203 },
  { estado: 'Mérida', municipio: 'Rangel (Mucuchíes)', lat: 8.7489, lon: -70.9189 },
  { estado: 'Miranda', municipio: 'Guaicaipuro', lat: 10.3445, lon: -67.0432 },
  { estado: 'Monagas', municipio: 'Maturín', lat: 9.7457, lon: -63.1832 },
  { estado: 'Nueva Esparta', municipio: 'Arismendi', lat: 11.0333, lon: -63.8628 },
  { estado: 'Portuguesa', municipio: 'Páez (Acarigua)', lat: 9.5545, lon: -69.1956 },
  { estado: 'Sucre', municipio: 'Sucre', lat: 10.4539, lon: -64.1825 },
  { estado: 'Táchira', municipio: 'Jáuregui (La Grita)', lat: 8.1369, lon: -71.9817 },
  { estado: 'Trujillo', municipio: 'Boconó', lat: 9.2539, lon: -70.2511 },
  { estado: 'Yaracuy', municipio: 'San Felipe', lat: 10.3399, lon: -68.7425 },
  { estado: 'Zulia', municipio: 'Colón', lat: 8.9994, lon: -71.9136 },
];

/** Resuelve el estado y municipio venezolano más cercano a unas coordenadas GPS (fallback instantáneo sin internet) */
export function detectarEstadoCercanoVE(lat: number, lon: number): {
  estado: string;
  municipio: string;
} {
  let mejor = CENTROIDES_ESTADOS_VE[0];
  let minDist = Infinity;
  for (const c of CENTROIDES_ESTADOS_VE) {
    const d = calcularDistanciaKm(lat, lon, c.lat, c.lon);
    if (d < minDist) {
      minDist = d;
      mejor = c;
    }
  }
  return { estado: mejor.estado, municipio: mejor.municipio };
}

/** Normaliza un nombre de estado devuelto por OpenStreetMap Nominatim al catálogo oficial de Venezuela */
export function normalizarEstadoVE(raw?: string | null): string | null {
  if (!raw) return null;
  const clean = raw
    .toLowerCase()
    .replace(/^estado\s+/i, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  for (const est of ESTADOS_VENEZUELA) {
    const normEst = est
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    if (clean.includes(normEst) || normEst.includes(clean)) {
      return est;
    }
  }
  if (clean.includes('caracas') || clean.includes('capital')) {
    return 'Distrito Capital';
  }
  if (clean.includes('vargas')) {
    return 'La Guaira';
  }
  return null;
}

export const CATEGORIAS_INIA = [
  'Cereales',
  'Leguminosas',
  'Raíces y Tubérculos',
  'Hortalizas',
  'Musáceas',
  'Frutales',
  'Café',
  'Cacao',
  'Oleaginosas e Industriales',
] as const;

export const ETAPAS_CULTIVO = [
  { value: 'PREPARACION', label: 'Preparación de Tierra' },
  { value: 'SIEMBRA', label: 'Siembra' },
  { value: 'CRECIMIENTO', label: 'Crecimiento Vegetativo' },
  { value: 'FLORACION', label: 'Floración / Cuajado' },
  { value: 'COSECHA_LISTA', label: 'Cosecha Lista' },
] as const;

export function etiquetaEtapa(etapa: string): string {
  return ETAPAS_CULTIVO.find((e) => e.value === etapa)?.label || etapa;
}

/** Suma días a una fecha YYYY-MM-DD y devuelve YYYY-MM-DD */
export function sumarDiasFecha(fechaBase: string, dias: number): string {
  const parts = fechaBase.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    const d = new Date();
    d.setDate(d.getDate() + dias);
    return d.toISOString().slice(0, 10);
  }
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  date.setUTCDate(date.getUTCDate() + Math.max(1, Math.round(dias)));
  return date.toISOString().slice(0, 10);
}
