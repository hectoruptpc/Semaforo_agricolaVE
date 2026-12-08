import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { getCurrentUser } from '@/lib/auth';
import { tieneSuscripcionActiva } from '@/lib/permissions';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const purpose = String(formData.get('purpose') || 'media');

    if (purpose !== 'comprobante' && !tieneSuscripcionActiva(user)) {
      return NextResponse.json(
        {
          error:
            'La subida de imágenes y videos requiere Plan PRO o Empresarial activo.',
        },
        { status: 403 }
      );
    }

    const file = formData.get('file');
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'Archivo requerido' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const finalName = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`;
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, finalName), buffer);

    const mediaTipo = file.type.startsWith('video/') ? 'VIDEO' : 'IMAGEN';
    return NextResponse.json({
      url: `/uploads/${finalName}`,
      mediaTipo,
    });
  } catch (err) {
    console.error('Error en subida local:', err);
    return NextResponse.json(
      { error: 'No se pudo guardar el archivo' },
      { status: 500 }
    );
  }
}
