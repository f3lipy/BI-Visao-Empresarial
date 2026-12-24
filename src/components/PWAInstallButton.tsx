import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Monitor, Share, Smartphone, X, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'menu' | 'footer';
  className?: string;
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'menu',
  className = '',
  onAction,
}) => {
  const { isInstallable, isInstalled, isIOS, isInstalling, install } = usePWAInstall();
  const [showHelpModal, setShowHelpModal] = useState(false);

  if (isInstalled) return null;

  // Compact header shortcut only renders when browser actually exposes native install prompt
  // so it never crowds desktop/tablet headers unnecessarily.
  if (variant === 'header' && !isInstallable) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAction?.();
      return;
    }
    setShowHelpModal(true);
  };

  const buttonNode = (() => {
    if (variant === 'header') {
      return (
        <button
          type="button"
          onClick={handleClick}
          disabled={isInstalling}
          title="Instalar BI Visão Empresarial no dispositivo"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${className}`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isInstalling ? 'Instalando…' : 'Instalar app'}</span>
        </button>
      );
    }

    if (variant === 'footer') {
      return (
        <button
          type="button"
          onClick={handleClick}
          disabled={isInstalling}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-slate-700 bg-slate-800/70 hover:bg-slate-800 hover:border-amber-500/60 text-xs font-medium text-slate-200 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${className}`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isInstalling ? 'Instalando…' : 'Instalar app'}</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        role="menuitem"
        onClick={handleClick}
        disabled={isInstalling}
        className={`w-full px-3.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-50 flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 ${className}`}
      >
        <Download className="w-3.5 h-3.5 text-amber-700 shrink-0" />
        <span>{isInstalling ? 'Instalando…' : 'Instalar aplicativo'}</span>
      </button>
    );
  })();

  const modalNode =
    showHelpModal && typeof document !== 'undefined'
      ? createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-modal-title"
          onClick={() => setShowHelpModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="BI Visão Empresarial"
                  className="w-10 h-10 rounded-xl shadow-sm shrink-0"
                />
                <div>
                  <h2 id="pwa-install-modal-title" className="text-base font-semibold text-slate-900">
                    Instalar BI Visão Empresarial
                  </h2>
                  <p className="text-xs text-slate-500">
                    Adicione um atalho direto na sua tela inicial ou área de trabalho
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                aria-label="Fechar"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-4 text-sm text-slate-700">
              {isIOS ? (
                <ol className="space-y-3">
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div className="leading-relaxed">
                      Toque no botão{' '}
                      <span className="inline-flex items-center gap-1 font-medium text-slate-900">
                        <Share className="w-3.5 h-3.5" /> Compartilhar
                      </span>{' '}
                      na barra do Safari.
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div className="leading-relaxed">
                      Role as opções e selecione{' '}
                      <span className="inline-flex items-center gap-1 font-medium text-slate-900">
                        <PlusSquare className="w-3.5 h-3.5" /> Adicionar à Tela de Início
                      </span>
                      .
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div className="leading-relaxed">
                      Confirme tocando em <strong className="text-slate-900">Adicionar</strong> para abrir como aplicativo.
                    </div>
                  </li>
                </ol>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <Monitor className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed text-slate-600">
                      <p className="font-semibold text-slate-900 mb-1">No computador (Chrome / Edge / Brave)</p>
                      <p>
                        Clique no ícone de instalação na barra de endereços ou abra o menu do navegador e escolha{' '}
                        <strong className="text-slate-800">Instalar BI Visão Empresarial</strong>.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 border border-slate-100">
                    <Smartphone className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed text-slate-600">
                      <p className="font-semibold text-slate-900 mb-1">No celular (Android)</p>
                      <p>
                        Toque no menu <strong className="text-slate-800">⋮</strong> do navegador e selecione{' '}
                        <strong className="text-slate-800">Instalar app</strong> ou{' '}
                        <strong className="text-slate-800">Adicionar à tela inicial</strong>.
                      </p>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Dica: caso esteja vendo em uma pré-visualização incorporada, abra o endereço do app em uma nova aba do navegador para exibir a instalação automática.
                  </p>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowHelpModal(false);
                  onAction?.();
                }}
                className="px-4 py-2 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>,
        document.body
      )
      : null;

  return (
    <>
      {buttonNode}
      {modalNode}
    </>
  );
};
