import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createR2PresignedUpload, isR2Configured } from '@/lib/storage';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const body = await req.json();
  const fileName = String(body.fileName || 'archivo');
  const contentType = String(body.contentType || 'application/octet-stream');

  if (!isR2Configured()) {
    return NextResponse.json({ mode: 'local' });
  }

  try {
    const presigned = await createR2PresignedUpload({ fileName, contentType });
    return NextResponse.json({
      mode: 'r2',
      ...presigned,
    });
  } catch (err) {
    console.error('Error generando URL prefirmada R2:', err);
    return NextResponse.json(
      { error: 'Error al generar URL de subida R2' },
      { status: 500 }
    );
  }
}
