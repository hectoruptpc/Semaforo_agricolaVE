# 🌱 Semáforo Agrícola Social VE

**Plataforma AgroTech de Transformación Digital — Innova Venezuela 2026**

Red social agrícola y comercial con **Semáforo Territorial de 4 Colores** (`VERDE`, `AMARILLO`, `ROJO`, `MORADO`), geolocalización GPS con cálculo Haversine, reputación verificada (1 a 5 estrellas) y **Panel Superadmin con CRUD 100% y control de suscripciones mensuales**.

## Características Principales

- **Semáforo Territorial de 4 Colores:**
  - 🟢 **VERDE (85% – 125%):** Abastecimiento óptimo.
  - 🟡 **AMARILLO (55% – 84%):** Alerta preventiva de demanda en alza.
  - 🔴 **ROJO (< 55%):** Desabastecimiento crítico (prioridad de carga).
  - 🟣 **MORADO (> 125%):** Sobreoferta crítica (frenar siembra inmediata y movilizar excedentes).
- **Feed Social Agrícola (`/`):** Publicaciones con fotos/videos (Cloudflare R2 o almacenamiento local), comentarios en tiempo real, calificaciones 1–5 ⭐ y botón *"Me Interesa"* para comerciantes.
- **Mapa GPS y Recomendador Inteligente (`/mapa`):** Leaflet + OpenStreetMap con pines de 4 colores, detección de GPS del dispositivo (`navigator.geolocation`), registro de parcelas GPS y ranking por cercanía (Haversine) + estrellas + prioridad PRO.
- **Tablero 4 Colores (`/semaforo`):** Indicadores de cobertura oferta vs demanda por rubro y recomendaciones logísticas entre zonas en Morado y Rojo.
- **Panel Superadmin (`/admin`):** Control de suscripciones mensuales (renovar +30 días, cambiar plan, suspender/activar), CRUD completo de Usuarios, Rubros, Siembras GPS y Moderación Total.

## Inicio Rápido en Local (Modo Híbrido)

El proyecto funciona inmediatamente en local usando `libSQL` (`file:./local.db`) con datos iniciales de Venezuela y subida local de archivos si no se configuran credenciales externas:

```bash
npm install
npm run dev
```

Abre `http://localhost:3000`. En `/login` dispones de botones **Demo 1 Clic** para probar como **Agricultor PRO**, **Comerciante** o **Superadmin**, además de las credenciales institucionales:

- **Superadmin:** `CIENCIA_TECNOLOGIA` / `CYT_01012023`

## Despliegue en Producción (Vercel + Turso + Cloudflare R2)

1. Configura las variables de entorno en Vercel usando `.env.example` como referencia:
   - `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`
   - `AUTH_SECRET`, `AUTH_URL`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`
   - `SUPER_ADMIN_USER`, `SUPER_ADMIN_PASS`
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`
2. Empuja el esquema a Turso:
   ```bash
   npx drizzle-kit push
   ```
3. Despliega en Vercel desde tu repositorio Git.
