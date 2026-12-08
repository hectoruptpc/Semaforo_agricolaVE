import { NextResponse } from 'next/server';
import { db, ensureDbReady } from '@/db';
import { cuentasBancarias } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET() {
  await ensureDbReady();
  const cuentas = await db
    .select()
    .from(cuentasBancarias)
    .where(eq(cuentasBancarias.activa, true));
  return NextResponse.json({ cuentas });
}
