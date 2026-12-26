'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, Share, PlusSquare, MoreVertical, X, CheckCircle2, ExternalLink } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __fadeosDeferredPrompt?: BeforeInstallPromptEvent | null;
  }
}

export default function InstallAppButton({
  appName = 'FadeOS',
  logoUrl = '',
  accentColor = '#EAB308',
  variant = 'button',
  className = '',
}: {
  appName?: string;
  logoUrl?: string;
  accentColor?: string;
  variant?: 'button' | 'sidebar' | 'pill';
  className?: string;
}) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
    if (standalone) {
      setInstalled(true);
      return;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(ua));
    setIsInAppBrowser(/fban|fbav|instagram|whatsapp|tiktok|line|wv/.test(ua));

    // Pick up early beforeinstallprompt captured in layout.tsx before this component mounted
    if (window.__fadeosDeferredPrompt) {
      setDeferredPrompt(window.__fadeosDeferredPrompt);
    }

    const onEarlyReady = () => {
      if (window.__fadeosDeferredPrompt) {
        setDeferredPrompt(window.__fadeosDeferredPrompt);
      }
    };
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      window.__fadeosDeferredPrompt = e as BeforeInstallPromptEvent;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      window.__fadeosDeferredPrompt = null;
      setModalOpen(false);
    };

    window.addEventListener('fadeos-pwa-ready', onEarlyReady);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('fadeos-pwa-ready', onEarlyReady);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;

  async function handleClick() {
    const promptEvt = deferredPrompt || (typeof window !== 'undefined' ? window.__fadeosDeferredPrompt : null);
    if (promptEvt) {
      try {
        await promptEvt.prompt();
        const choice = await promptEvt.userChoice;
        if (choice.outcome === 'accepted') {
          setInstalled(true);
        }
        setDeferredPrompt(null);
        window.__fadeosDeferredPrompt = null;
        return;
      } catch {
        // fallback to guided modal
      }
    }
    setModalOpen(true);
  }

  const modalNode =
    modalOpen && mounted && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center sm:p-4">
            <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#27272A] bg-[#18181B] p-6 text-left text-zinc-100 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={appName}
                      className="h-11 w-11 shrink-0 rounded-xl border border-white/15 object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-950"
                      style={{ backgroundColor: accentColor }}
                    >
                      <Smartphone className="h-5 w-5" />
                    </div>
                  )}
                  <div>
                    <h3 className="text-base font-bold text-white">Instalar {appName}</h3>
                    <p className="text-xs text-zinc-400">App con ícono propio en tu celular (Android y iPhone)</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {isInAppBrowser && (
                <div className="flex items-start gap-2 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-3 text-xs text-yellow-200">
                  <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400" />
                  <span>
                    Estás dentro del navegador interno de WhatsApp/Instagram. Toca <strong>⋮</strong> arriba y elige{' '}
                    <strong>Abrir en Chrome</strong> (o Safari en iPhone) para instalar la app.
                  </span>
                </div>
              )}

              {isIos ? (
                <ol className="space-y-2.5 rounded-xl border border-[#27272A] bg-[#121215] p-4 text-xs text-zinc-200">
                  <li className="flex items-center gap-2.5">
                    <Share className="h-4 w-4 shrink-0 text-yellow-400" />
                    <span>
                      1. En <strong>Safari</strong>, toca el botón <strong>Compartir</strong> abajo en el centro.
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <PlusSquare className="h-4 w-4 shrink-0 text-yellow-400" />
                    <span>
                      2. Desliza y toca <strong>Agregar a pantalla de inicio</strong>.
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      3. Toca <strong>Agregar</strong> y listo: se abrirá como app nativa en pantalla completa.
                    </span>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2.5 rounded-xl border border-[#27272A] bg-[#121215] p-4 text-xs text-zinc-200">
                  <li className="flex items-center gap-2.5">
                    <MoreVertical className="h-4 w-4 shrink-0 text-yellow-400" />
                    <span>
                      1. En <strong>Chrome / Edge</strong>, toca el menú <strong>⋮</strong> arriba a la derecha.
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Download className="h-4 w-4 shrink-0 text-yellow-400" />
                    <span>
                      2. Selecciona <strong>Instalar aplicación</strong> o <strong>Agregar a pantalla principal</strong>.
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>
                      3. Confirma en <strong>Instalar</strong> para tener el ícono en tu celular o PC.
                    </span>
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-full rounded-xl py-2.5 text-xs font-bold text-zinc-950 cursor-pointer"
                style={{ backgroundColor: accentColor }}
              >
                Entendido
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`flex w-full items-center gap-2.5 rounded-xl border border-yellow-500/35 bg-yellow-500/10 px-3 py-2 text-xs font-semibold text-yellow-300 hover:bg-yellow-500/20 transition-colors cursor-pointer ${className}`}
        >
          <Download className="h-4 w-4 shrink-0" />
          <span className="truncate">Instalar {appName}</span>
        </button>
      ) : variant === 'pill' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all hover:scale-[1.02] cursor-pointer ${className}`}
          style={{
            borderColor: accentColor,
            color: accentColor,
            backgroundColor: 'rgba(0,0,0,0.35)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <Download className="h-3.5 w-3.5" />
          Instalar App de {appName}
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-xs font-semibold text-yellow-300 hover:bg-yellow-500/20 transition-colors cursor-pointer ${className}`}
        >
          <Download className="h-3.5 w-3.5" />
          Instalar App
        </button>
      )}

      {modalNode}
    </>
  );
}
