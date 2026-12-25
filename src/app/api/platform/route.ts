import { NextResponse } from 'next/server';
import { getPlatformSettings } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET() {
  const platform = await getPlatformSettings();
  return NextResponse.json({
    ok: true,
    siteName: platform.siteName,
    logoUrl: platform.logoUrl,
  });
}
