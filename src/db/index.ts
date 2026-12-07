import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';
import {
  SEED_USERS,
  SEED_RUBROS,
  SEED_SIEMBRAS,
  SEED_PUBLICACIONES,
  SEED_COMENTARIOS,
  SEED_CALIFICACIONES,
  SEED_INTERESES,
} from './seed-data';
import { count, eq } from 'drizzle-orm';

const url = process.env.TURSO_DATABASE_URL || 'file:./local.db';
const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

const client = createClient({
  url,
  authToken,
});

export const db = drizzle(client, { schema });

let initializedPromise: Promise<void> | null = null;

async function bootstrapDatabase() {
  // Ensure tables exist automatically for zero-friction local & demo startups
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT,
      avatar_url TEXT,
      role TEXT NOT NULL DEFAULT 'AGRICULTOR',
      telefono TEXT,
      estado TEXT,
      municipio TEXT,
      latitud REAL,
      longitud REAL,
      plan_suscripcion TEXT NOT NULL DEFAULT 'GRATUITO',
      estado_suscripcion TEXT NOT NULL DEFAULT 'ACTIVA',
      fecha_vencimiento_suscripcion TEXT,
      monto_mensual_usd REAL NOT NULL DEFAULT 0,
      promedio_estrellas REAL NOT NULL DEFAULT 5.0,
      total_resenas INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER
    );`,
    `CREATE TABLE IF NOT EXISTS rubros (
      id TEXT PRIMARY KEY NOT NULL,
      nombre TEXT NOT NULL,
      categoria TEXT NOT NULL,
      ciclo_dias INTEGER NOT NULL,
      demanda_referencia_tn REAL NOT NULL
    );`,
    `CREATE TABLE IF NOT EXISTS siembras_gps (
      id TEXT PRIMARY KEY NOT NULL,
      agricultor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rubro_id TEXT NOT NULL REFERENCES rubros(id) ON DELETE CASCADE,
      nombre_parcela TEXT NOT NULL,
      estado TEXT NOT NULL,
      municipio TEXT NOT NULL,
      latitud REAL NOT NULL,
      longitud REAL NOT NULL,
      hectareas REAL NOT NULL,
      toneladas_estimadas REAL NOT NULL,
      precio_estimado_usd_kg REAL NOT NULL,
      etapa_actual TEXT NOT NULL,
      fecha_siembra TEXT,
      dias_cosecha INTEGER,
      fecha_estimada_cosecha TEXT NOT NULL,
      color_manual TEXT,
      created_at INTEGER
    );`,
    `CREATE TABLE IF NOT EXISTS publicaciones (
      id TEXT PRIMARY KEY NOT NULL,
      autor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      siembra_id TEXT REFERENCES siembras_gps(id) ON DELETE SET NULL,
      titulo TEXT NOT NULL,
      contenido TEXT NOT NULL,
      media_url TEXT,
      media_tipo TEXT NOT NULL DEFAULT 'NINGUNO',
      etapa_cultivo TEXT NOT NULL,
      created_at INTEGER
    );`,
    `CREATE TABLE IF NOT EXISTS comentarios (
      id TEXT PRIMARY KEY NOT NULL,
      publicacion_id TEXT NOT NULL REFERENCES publicaciones(id) ON DELETE CASCADE,
      autor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      texto TEXT NOT NULL,
      created_at INTEGER
    );`,
    `CREATE TABLE IF NOT EXISTS calificaciones (
      id TEXT PRIMARY KEY NOT NULL,
      agricultor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      comerciante_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      estrellas INTEGER NOT NULL,
      comentario TEXT,
      created_at INTEGER
    );`,
    `CREATE TABLE IF NOT EXISTS intereses_comerciales (
      id TEXT PRIMARY KEY NOT NULL,
      comerciante_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      agricultor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      siembra_id TEXT REFERENCES siembras_gps(id) ON DELETE CASCADE,
      estado_interes TEXT NOT NULL DEFAULT 'INTERESADO',
      mensaje_inicial TEXT,
      created_at INTEGER
    );`,
  ];

  for (const sql of statements) {
    await client.execute(sql);
  }

  // Migración segura para bases de datos existentes
  const migrations = [
    `ALTER TABLE users ADD COLUMN password TEXT;`,
    `ALTER TABLE siembras_gps ADD COLUMN fecha_siembra TEXT;`,
    `ALTER TABLE siembras_gps ADD COLUMN dias_cosecha INTEGER;`,
    `ALTER TABLE siembras_gps ADD COLUMN color_manual TEXT;`,
  ];
  for (const alter of migrations) {
    try {
      await client.execute(alter);
    } catch {
      // Columna ya existente
    }
  }

  // Seed initial Venezuelan agricultural data if DB is empty
  const [{ value: userCount }] = await db.select({ value: count() }).from(schema.users);
  if (userCount === 0) {
    await db.insert(schema.users).values(SEED_USERS).onConflictDoNothing();
    await db.insert(schema.rubros).values(SEED_RUBROS).onConflictDoNothing();
    await db.insert(schema.siembrasGps).values(SEED_SIEMBRAS).onConflictDoNothing();
    await db.insert(schema.publicaciones).values(SEED_PUBLICACIONES).onConflictDoNothing();
    await db.insert(schema.comentarios).values(SEED_COMENTARIOS).onConflictDoNothing();
    await db.insert(schema.calificaciones).values(SEED_CALIFICACIONES).onConflictDoNothing();
    await db.insert(schema.interesesComerciales).values(SEED_INTERESES).onConflictDoNothing();
  } else {
    // Sincronizar catálogo oficial INIA si se añadieron nuevos rubros
    const [{ value: rubroCount }] = await db
      .select({ value: count() })
      .from(schema.rubros);
    if (rubroCount < SEED_RUBROS.length) {
      for (const r of SEED_RUBROS) {
        await db
          .insert(schema.rubros)
          .values(r)
          .onConflictDoUpdate({
            target: schema.rubros.id,
            set: { nombre: r.nombre, categoria: r.categoria },
          });
      }
      // Actualizar títulos de publicaciones semilla a nombres oficiales INIA
      for (const p of SEED_PUBLICACIONES) {
        await db
          .update(schema.publicaciones)
          .set({ titulo: p.titulo, contenido: p.contenido })
          .where(eq(schema.publicaciones.id, p.id));
      }
    }
  }
}

export async function ensureDbReady() {
  if (!initializedPromise) {
    initializedPromise = bootstrapDatabase().catch((err) => {
      initializedPromise = null;
      throw err;
    });
  }
  return initializedPromise;
}
