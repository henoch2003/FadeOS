import { NextResponse } from 'next/server';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getServerSession } from '@/lib/auth';
import { verifySuperAdmin } from '@/lib/superadmin';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 4 * 1024 * 1024; // 4MB para Cloudflare R2
const MAX_INLINE_BYTES = 900 * 1024; // 900KB respaldo si falta configurar R2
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
    const buffer = Buffer.from(await file.arrayBuffer());

    const {
      R2_ACCOUNT_ID,
      R2_ACCESS_KEY_ID,
      R2_SECRET_ACCESS_KEY,
      R2_BUCKET_NAME,
      R2_PUBLIC_URL,
    } = process.env;

    if (R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME && R2_PUBLIC_URL) {
      const s3 = new S3Client({
        region: 'auto',
        endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: R2_ACCESS_KEY_ID,
          secretAccessKey: R2_SECRET_ACCESS_KEY,
        },
      });

      const key = `fadeos/${folder}/${Date.now()}-${safeName}`;

      await s3.send(
        new PutObjectCommand({
          Bucket: R2_BUCKET_NAME,
          Key: key,
          Body: buffer,
          ContentType: file.type,
        })
      );

      const baseUrl = R2_PUBLIC_URL.replace(/\/+$/, '');
      return NextResponse.json({ ok: true, url: `${baseUrl}/${key}`, storage: 'cloudflare-r2' });
    }

    if (file.size > MAX_INLINE_BYTES) {
      return NextResponse.json(
        {
          error: 'Configura las variables de Cloudflare R2 para imágenes mayores a 900 KB, o sube una imagen más liviana.',
        },
        { status: 413 }
      );
    }

    const dataUrl = `data:${file.type};base64,${buffer.toString('base64')}`;
    return NextResponse.json({ ok: true, url: dataUrl, storage: 'inline' });
  } catch (err) {
    console.error('[api/upload]', err);
    return NextResponse.json({ error: 'No se pudo subir la imagen.' }, { status: 500 });
  }
}
