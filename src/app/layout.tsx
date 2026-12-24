import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BarberFlow — SaaS Profesional para Barberías',
  description: 'Sistema de gestión multi-barbería con reservas, catálogo de cortes, tienda online, redes sociales, facturación PDF y Agente de IA conectado a n8n.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="dark">
      <body className="min-h-screen bg-[#0B0B0D] text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
