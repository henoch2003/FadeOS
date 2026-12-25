import React from 'react';
import {
  MapPin,
  Phone,
  Mail,
  Globe,
  Tag,
  Star,
  Calendar,
  ShoppingBag,
  Scissors,
  Wifi,
  Gift,
} from 'lucide-react';

export interface SocialIconOption {
  id: string;
  label: string;
  category: 'Redes Sociales' | 'Contacto y Otros';
  placeholderHandle: string;
  placeholderUrl: string;
  color: string;
}

export const SOCIAL_ICON_GALLERY: SocialIconOption[] = [
  { id: 'Instagram', label: 'Instagram', category: 'Redes Sociales', placeholderHandle: '@tubarberia', placeholderUrl: 'https://instagram.com/tubarberia', color: '#E1306C' },
  { id: 'TikTok', label: 'TikTok', category: 'Redes Sociales', placeholderHandle: '@tubarberia', placeholderUrl: 'https://tiktok.com/@tubarberia', color: '#25F4EE' },
  { id: 'WhatsApp', label: 'WhatsApp', category: 'Redes Sociales', placeholderHandle: '+51 999 888 777', placeholderUrl: 'https://wa.me/51999888777', color: '#25D366' },
  { id: 'Facebook', label: 'Facebook', category: 'Redes Sociales', placeholderHandle: '/TuBarberia', placeholderUrl: 'https://facebook.com/TuBarberia', color: '#1877F2' },
  { id: 'YouTube', label: 'YouTube', category: 'Redes Sociales', placeholderHandle: '@TuBarberia', placeholderUrl: 'https://youtube.com/@TuBarberia', color: '#FF0000' },
  { id: 'X', label: 'X / Twitter', category: 'Redes Sociales', placeholderHandle: '@tubarberia', placeholderUrl: 'https://x.com/tubarberia', color: '#E4E4E7' },
  { id: 'Telegram', label: 'Telegram', category: 'Redes Sociales', placeholderHandle: '@tubarberia', placeholderUrl: 'https://t.me/tubarberia', color: '#26A5E4' },
  { id: 'Spotify', label: 'Spotify', category: 'Redes Sociales', placeholderHandle: 'Playlist Barbería', placeholderUrl: 'https://open.spotify.com/', color: '#1DB954' },
  { id: 'Google Maps', label: 'Ubicación / Maps', category: 'Contacto y Otros', placeholderHandle: 'Av. Principal 123', placeholderUrl: 'https://maps.google.com/?q=', color: '#F59E0B' },
  { id: 'Teléfono', label: 'Llamar / Teléfono', category: 'Contacto y Otros', placeholderHandle: '+51 999 888 777', placeholderUrl: 'tel:+51999888777', color: '#38BDF8' },
  { id: 'Correo', label: 'Correo / Email', category: 'Contacto y Otros', placeholderHandle: 'hola@tubarberia.pe', placeholderUrl: 'mailto:hola@tubarberia.pe', color: '#A78BFA' },
  { id: 'Web', label: 'Sitio Web', category: 'Contacto y Otros', placeholderHandle: 'tubarberia.pe', placeholderUrl: 'https://tubarberia.pe', color: '#EAB308' },
  { id: 'Promociones', label: 'Promociones', category: 'Contacto y Otros', placeholderHandle: '20% OFF hoy', placeholderUrl: 'https://', color: '#F97316' },
  { id: 'Reseñas', label: 'Reseñas Google', category: 'Contacto y Otros', placeholderHandle: 'Califícanos ★ 5.0', placeholderUrl: 'https://g.page/r/', color: '#FACC15' },
  { id: 'Gift Card', label: 'Gift Card / VIP', category: 'Contacto y Otros', placeholderHandle: 'Tarjeta Regalo', placeholderUrl: 'https://', color: '#EC4899' },
  { id: 'Wi-Fi', label: 'Wi-Fi Local', category: 'Contacto y Otros', placeholderHandle: 'Red clientes', placeholderUrl: 'https://', color: '#2DD4BF' },
];

export function renderSocialBrandIcon(platform: string, className = 'h-5 w-5'): React.ReactNode {
  const p = String(platform || '').toLowerCase();

  if (p.includes('insta')) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    );
  }
  if (p.includes('tik')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298 0 .593.057.87.17V9.4a6.33 6.33 0 0 0-.87-.06A6.34 6.34 0 0 0 3.15 15.68a6.34 6.34 0 0 0 10.86 4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-.19-.04h1z" />
      </svg>
    );
  }
  if (p.includes('whats')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm5.82 14.01c-.24.69-1.42 1.31-1.95 1.39-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.91-1.26-4.8-4.21-4.95-4.4-.15-.19-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36h.56c.18 0 .42-.07.66.5.24.58.82 2.01.9 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.14.15-.3.31-.13.6.17.29.76 1.25 1.63 2.03 1.12 1 2.06 1.31 2.35 1.46.29.14.46.12.63-.07.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.15.27.1 1.7.8 1.99.95.29.14.48.22.56.34.07.12.07.7-.17 1.38z" />
      </svg>
    );
  }
  if (p.includes('face')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.87.25-1.46 1.5-1.46h1.6V5c-.28-.04-1.23-.12-2.34-.12-2.31 0-3.9 1.41-3.9 4v2.12H7.7v3h2.66v8h3.14z" />
      </svg>
    );
  }
  if (p.includes('you')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.01 3.01 0 0 0 .5 6.2C0 8.08 0 12 0 12s0 3.92.5 5.8a3.01 3.01 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.01 3.01 0 0 0 2.12-2.14c.5-1.88.5-5.8.5-5.8s0-3.92-.5-5.8zM9.6 15.6V8.4l6.27 3.6-6.27 3.6z" />
      </svg>
    );
  }
  if (p === 'x' || p.includes('twit')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (p.includes('tele')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M21.9 4.2 18.6 19.8c-.25 1.1-.9 1.37-1.82.85l-5.04-3.71-2.43 2.34c-.27.27-.5.5-1.02.5l.36-5.14 9.36-8.46c.4-.36-.09-.56-.63-.2L5.81 13.26 1 11.76c-1.05-.33-1.07-1.05.22-1.56l18.88-7.28c.88-.32 1.65.21 1.8 1.28z" />
      </svg>
    );
  }
  if (p.includes('spot')) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.42a.62.62 0 0 1-.86.2c-2.35-1.44-5.32-1.76-8.81-.96a.62.62 0 1 1-.28-1.21c3.82-.87 7.1-.5 9.75 1.12.29.18.38.56.2.85zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.7-1.66-6.81-2.14-10-1.17a.78.78 0 0 1-.45-1.49c3.64-1.1 8.17-.57 11.26 1.33.36.22.48.7.26 1.07zm.11-2.83C14.68 8.95 9.35 8.77 6.27 9.7a.93.93 0 1 1-.54-1.78c3.54-1.07 9.43-.86 13.15 1.35a.93.93 0 0 1-.97 1.6z" />
      </svg>
    );
  }
  if (p.includes('map') || p.includes('ubic')) return <MapPin className={className} />;
  if (p.includes('tel') || p.includes('llam')) return <Phone className={className} />;
  if (p.includes('corr') || p.includes('mail')) return <Mail className={className} />;
  if (p.includes('promo') || p.includes('desc')) return <Tag className={className} />;
  if (p.includes('rese') || p.includes('star')) return <Star className={className} />;
  if (p.includes('gift') || p.includes('regal')) return <Gift className={className} />;
  if (p.includes('wi')) return <Wifi className={className} />;
  if (p.includes('cit') || p.includes('res')) return <Calendar className={className} />;
  if (p.includes('tien') || p.includes('shop')) return <ShoppingBag className={className} />;
  if (p.includes('cort') || p.includes('barb')) return <Scissors className={className} />;
  return <Globe className={className} />;
}
