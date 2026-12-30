import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallButton: React.FC<{ variant?: 'hero' | 'sidebar' }> = ({
  variant = 'hero',
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'sidebar'
            ? 'w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-3 py-2 rounded-lg bg-[#E9EFE6] text-xs font-semibold text-[#1B4332] hover:bg-[#D8F3DC] transition-colors cursor-pointer'
            : 'inline-flex items-center gap-2 min-h-[48px] px-5 py-3 rounded-lg border border-[#1B4332]/25 bg-white text-[#1B4332] text-sm font-semibold hover:bg-[#E9EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install Offline App</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#1B4332]/20 space-y-4 text-left">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#1B4332] flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#2D6A4F]" />
                <span>Install FARM-SCI Connect App</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="p-1.5 rounded-lg hover:bg-[#F7F5EE] text-[#4B594F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-sm text-[#1A241E] space-y-2 list-decimal pl-5">
                <li>
                  Open the app directly in Safari (outside the preview frame if needed).
                </li>
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
              </ol>
            ) : (
              <div className="text-sm text-[#1A241E] space-y-2.5">
                <p>
                  FARM-SCI Connect is an offline-capable Progressive Web App (PWA). If your browser did not open the native install prompt inside this preview frame:
                </p>
                <ol className="space-y-1.5 list-decimal pl-5 text-xs text-[#4B594F]">
                  <li>Open the Shared App URL in a dedicated Chrome / Edge / Android browser tab.</li>
                  <li>
                    Tap the <strong>Install App</strong> icon in the address bar (or browser menu &rarr; <strong>Add to Home screen / Install app</strong>).
                  </li>
                  <li>Once installed, field observations work offline and sync automatically when reconnected.</li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
