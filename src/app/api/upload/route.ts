import { NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 4 * 1024 * 1024; // 4MB para Vercel Blob
const MAX_INLINE_BYTES = 900 * 1024; // 900KB si aún no activaron Vercel Blob

export async function POST(req: Request) {
  const session = getServerSession();
  if (!session) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Adjunta una imagen válida.' }, { status: 400 });
    }
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Solo se permiten archivos de imagen (JPG, PNG, WEBP).' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'La imagen supera el límite de 4 MB.' }, { status: 400 });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60) || 'img.jpg';

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`fadeos/${session.tenantId}/${Date.now()}-${safeName}`, file, {
        access: 'public',
      });
      return NextResponse.json({ ok: true, url: blob.url, storage: 'vercel-blob' });
    }

    if (file.size > MAX_INLINE_BYTES) {
      return NextResponse.json(
        {
          error:
            'Activa Vercel Blob (BLOB_READ_WRITE_TOKEN) para imágenes mayores a 900 KB, o sube una imagen más liviana.',
        },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const dataUrl = `data:${file.type};base64,${buffer.toString('base64')}`;
    return NextResponse.json({ ok: true, url: dataUrl, storage: 'inline' });
  } catch (err) {
    console.error('[api/upload]', err);
    return NextResponse.json({ error: 'No se pudo subir la imagen.' }, { status: 500 });
  }
}
