import { NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { getServerSession } from '@/lib/auth';
import { verifySuperAdmin } from '@/lib/superadmin';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 4 * 1024 * 1024; // 4MB para Vercel Blob
const MAX_INLINE_BYTES = 900 * 1024; // 900KB si aún no activaron Vercel Blob
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function POST(req: Request) {
  const session = getServerSession();
  const isSuper = req.headers.get('x-superadmin-key') ? verifySuperAdmin(req).ok : false;

  if (!session && !isSuper) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Adjunta una imagen válida.' }, { status: 400 });
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json({ error: 'Solo se permiten archivos de imagen (JPG, PNG, WEBP).' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'La imagen supera el límite de 4 MB.' }, { status: 400 });
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60) || 'img.jpg';
    const folder = session ? session.tenantId : 'platform';

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`fadeos/${folder}/${Date.now()}-${safeName}`, file, {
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
