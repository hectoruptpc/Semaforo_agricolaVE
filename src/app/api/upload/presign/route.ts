import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createR2PresignedUpload, isR2Configured } from '@/lib/storage';
import { tieneSuscripcionActiva } from '@/lib/permissions';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const body = await req.json();
  const fileName = String(body.fileName || 'archivo');
  const contentType = String(body.contentType || 'application/octet-stream');
  const purpose = String(body.purpose || 'media');

  // Usuarios gratuitos solo pueden subir comprobantes de transferencia, no fotos/videos de cultivo
  if (purpose !== 'comprobante' && !tieneSuscripcionActiva(user)) {
    return NextResponse.json(
      {
        error:
          'La subida de imágenes y videos está bloqueada en el Plan Gratuito. Mejora a Plan PRO o Empresarial.',
      },
      { status: 403 }
    );
  }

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
