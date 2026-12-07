import { ensureDbReady } from './index';

async function main() {
  await ensureDbReady();
  console.log('✅ Base de datos inicializada y sembrada con datos de Venezuela.');
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Error al inicializar la base de datos:', err);
  process.exit(1);
});
