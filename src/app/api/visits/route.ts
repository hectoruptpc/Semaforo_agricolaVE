import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db, ensureDbReady } from '@/db';
import { visitasUsuarios } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    await ensureDbReady();
    const user = await getCurrentUser();
    const body = await req.json().catch(() => ({}));
    const rutaVisitada = String(body.ruta || '/').slice(0, 200);

    const forwarded = req.headers.get('x-forwarded-for') || '';
    const realIp =
      forwarded.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      'local';
    const ipHash = crypto
      .createHash('sha256')
      .update(`${realIp}-${process.env.AUTH_SECRET || 've'}`)
      .digest('hex')
      .slice(0, 16);

    const userAgent = (req.headers.get('user-agent') || 'Desconocido').slice(
      0,
      180
    );

    const id = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    await db.insert(visitasUsuarios).values({
      id,
      usuarioId: user?.id || null,
      rol: user
        ? (user.role as 'AGRICULTOR' | 'COMERCIANTE' | 'SUPER_ADMIN')
        : 'VISITANTE',
      planActual: user
        ? (user.planSuscripcion as 'GRATUITO' | 'PRO_MENSUAL' | 'EMPRESARIAL')
        : 'NINGUNO',
      rutaVisitada,
      estadoGps: user?.estado || null,
      municipioGps: user?.municipio || null,
      ipHash,
      userAgent,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Error registrando visita:', err);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
