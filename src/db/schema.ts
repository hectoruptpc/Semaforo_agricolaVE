import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  password: text('password'),
  avatarUrl: text('avatar_url'),
  role: text('role', { enum: ['AGRICULTOR', 'COMERCIANTE', 'SUPER_ADMIN'] })
    .default('AGRICULTOR')
    .notNull(),
  telefono: text('telefono'),
  estado: text('estado'),
  municipio: text('municipio'),
  latitud: real('latitud'),
  longitud: real('longitud'),
  // Control de Monetización y Suscripción Mensual (Agricultores)
  planSuscripcion: text('plan_suscripcion', {
    enum: ['GRATUITO', 'PRO_MENSUAL', 'EMPRESARIAL'],
  })
    .default('GRATUITO')
    .notNull(),
  estadoSuscripcion: text('estado_suscripcion', {
    enum: ['ACTIVA', 'POR_VENCER', 'VENCIDA'],
  })
    .default('ACTIVA')
    .notNull(),
  fechaVencimientoSuscripcion: text('fecha_vencimiento_suscripcion'), // YYYY-MM-DD
  montoMensualUsd: real('monto_mensual_usd').default(0).notNull(),
  // Reputación calculada
  promedioEstrellas: real('promedio_estrellas').default(5.0).notNull(),
  totalResenas: integer('total_resenas').default(0).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const rubros = sqliteTable('rubros', {
  id: text('id').primaryKey(),
  nombre: text('nombre').notNull(),
  categoria: text('categoria').notNull(),
  cicloDias: integer('ciclo_dias').notNull(),
  demandaReferenciaTn: real('demanda_referencia_tn').notNull(),
});

export const siembrasGps = sqliteTable('siembras_gps', {
  id: text('id').primaryKey(),
  agricultorId: text('agricultor_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  rubroId: text('rubro_id')
    .notNull()
    .references(() => rubros.id, { onDelete: 'cascade' }),
  nombreParcela: text('nombre_parcela').notNull(),
  estado: text('estado').notNull(),
  municipio: text('municipio').notNull(),
  latitud: real('latitud').notNull(),
  longitud: real('longitud').notNull(),
  hectareas: real('hectareas').notNull(),
  toneladasEstimadas: real('toneladas_estimadas').notNull(),
  precioEstimadoUsdKg: real('precio_estimado_usd_kg').notNull(),
  etapaActual: text('etapa_actual', {
    enum: ['PREPARACION', 'SIEMBRA', 'CRECIMIENTO', 'FLORACION', 'COSECHA_LISTA'],
  }).notNull(),
  fechaSiembra: text('fecha_siembra'),
  diasCosecha: integer('dias_cosecha'),
  fechaEstimadaCosecha: text('fecha_estimada_cosecha').notNull(),
  colorManual: text('color_manual', {
    enum: ['VERDE', 'AMARILLO', 'ROJO', 'NARANJA'],
  }),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const publicaciones = sqliteTable('publicaciones', {
  id: text('id').primaryKey(),
  autorId: text('autor_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  siembraId: text('siembra_id').references(() => siembrasGps.id, {
    onDelete: 'set null',
  }),
  titulo: text('titulo').notNull(),
  contenido: text('contenido').notNull(),
  mediaUrl: text('media_url'), // URL en Cloudflare R2 o local (foto o video)
  mediaTipo: text('media_tipo', { enum: ['IMAGEN', 'VIDEO', 'NINGUNO'] })
    .default('NINGUNO')
    .notNull(),
  etapaCultivo: text('etapa_cultivo').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const comentarios = sqliteTable('comentarios', {
  id: text('id').primaryKey(),
  publicacionId: text('publicacion_id')
    .notNull()
    .references(() => publicaciones.id, { onDelete: 'cascade' }),
  autorId: text('autor_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  texto: text('texto').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const calificaciones = sqliteTable('calificaciones', {
  id: text('id').primaryKey(),
  agricultorId: text('agricultor_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  comercianteId: text('comerciante_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  estrellas: integer('estrellas').notNull(), // 1 a 5
  comentario: text('comentario'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const interesesComerciales = sqliteTable('intereses_comerciales', {
  id: text('id').primaryKey(),
  comercianteId: text('comerciante_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  agricultorId: text('agricultor_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  siembraId: text('siembra_id').references(() => siembrasGps.id, {
    onDelete: 'cascade',
  }),
  estadoInteres: text('estado_interes', {
    enum: ['INTERESADO', 'EN_CONTACTO', 'CERRADO'],
  })
    .default('INTERESADO')
    .notNull(),
  mensajeInicial: text('mensaje_inicial'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export type User = typeof users.$inferSelect;
export type Rubro = typeof rubros.$inferSelect;
export type SiembraGps = typeof siembrasGps.$inferSelect;
export type Publicacion = typeof publicaciones.$inferSelect;
export type Comentario = typeof comentarios.$inferSelect;
export type Calificacion = typeof calificaciones.$inferSelect;
export type InteresComercial = typeof interesesComerciales.$inferSelect;
