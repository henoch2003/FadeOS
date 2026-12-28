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
  installUrl = '',
}: {
  appName?: string;
  logoUrl?: string;
  accentColor?: string;
  variant?: 'button' | 'sidebar' | 'pill';
  className?: string;
  installUrl?: string;
}) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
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
    setIsAndroid(/android/.test(ua));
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

  const canDirectInstall = Boolean(
    deferredPrompt || (typeof window !== 'undefined' && window.__fadeosDeferredPrompt)
  );

  function openInAndroidChrome() {
    if (typeof window === 'undefined') return;
    const cleanUrl = window.location.href.replace(/^https?:\/\//i, '');
    const scheme = window.location.protocol.replace(':', '') || 'https';
    window.location.href = `intent://${cleanUrl}#Intent;scheme=${scheme};package=com.android.chrome;end`;
  }

  async function handleClick() {
    if (
      installUrl &&
      typeof window !== 'undefined' &&
      !window.location.pathname.startsWith(installUrl)
    ) {
      window.location.href = installUrl;
      return;
    }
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
                      referrerPolicy="no-referrer"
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
                    <p className="text-xs text-zinc-400">App con el logo y nombre de {appName} en tu celular</p>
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
                <div className="space-y-2.5 rounded-xl border border-yellow-500/30 bg-yellow-500/10 p-3 text-xs text-yellow-200">
                  <div className="flex items-start gap-2">
                    <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400" />
                    <span>
                      Abriste este enlace dentro de WhatsApp/Instagram. Para instalar la app directa, ábrelo en{' '}
                      <strong>{isIos ? 'Safari' : 'Chrome'}</strong>.
                    </span>
                  </div>
                  {isAndroid && (
                    <button
                      type="button"
                      onClick={openInAndroidChrome}
                      className="w-full rounded-lg bg-yellow-400 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
                    >
                      Abrir directo en Chrome
                    </button>
                  )}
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
                      3. Toca <strong>Agregar</strong> y se instalará con el ícono y nombre de <strong>{appName}</strong>.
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
                      3. Confirma en <strong>Instalar</strong> y aparecerá con el logo y nombre de <strong>{appName}</strong>.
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
          className={`flex w-full items-center justify-between gap-2 rounded-xl border border-yellow-500/35 bg-yellow-500/10 px-3 py-2 text-xs font-semibold text-yellow-300 hover:bg-yellow-500/20 transition-colors cursor-pointer ${className}`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Download className="h-4 w-4 shrink-0" />
            <span className="truncate">Instalar {appName}</span>
          </span>
          {canDirectInstall && (
            <span className="shrink-0 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
              1 clic
            </span>
          )}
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
          Instalar {appName}
        </button>
      )}

      {modalNode}
    </>
  );
}
