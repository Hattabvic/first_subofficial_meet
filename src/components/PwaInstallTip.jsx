import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Download, X, Smartphone, Share, PlusSquare } from 'lucide-react';

function isRunningStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    window.navigator?.standalone === true
  );
}

function isIosDevice() {
  if (typeof window === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(window.navigator?.userAgent || '');
}

export default function PwaInstallTip() {
  const [visible, setVisible] = useState(() => !isRunningStandalone());
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!visible) return undefined;

    const handleBeforeInstall = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };

    const handleInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
      setShowGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, [visible]);

  if (!visible) return null;

  const hideInstallTip = () => {
    setVisible(false);
    setShowGuide(false);
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        hideInstallTip();
      } else {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowGuide(true);
  };

  const ios = isIosDevice();

  return (
    <>
      <div
        dir="rtl"
        role="region"
        aria-label="تثبيت التطبيق"
        className="w-full max-w-5xl mx-auto mb-3 sm:mb-4 relative z-10"
      >
        <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-blush-200/90 shadow-sm px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-blush-50 border border-blush-100 text-blush-500 flex items-center justify-center shrink-0">
              <Smartphone size={14} />
            </span>
            <p className="text-[11px] font-alexandria font-semibold text-rose-charcoal/85 leading-snug">
              ثبّتي «خاص لحمص» كتطبيق على موبايلك 🎀
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blush-500 to-blush-400 text-white text-[11px] font-alexandria font-bold flex items-center gap-1 shadow-sm hover:opacity-95 active:scale-95 transition-all"
            >
              <Download size={12} />
              <span>تثبيت</span>
            </button>
          </div>
        </div>
      </div>

      {/* Fallback install guide modal for iOS Safari / browsers without native prompt */}
      {showGuide &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-charcoal/40 backdrop-blur-sm"
            onClick={() => setShowGuide(false)}
            dir="rtl"
            role="dialog"
            aria-modal="true"
            aria-label="طريقة تثبيت التطبيق"
          >
            <div
              className="w-full max-w-sm bg-white/95 rounded-4xl border-2 border-blush-200 shadow-blush-lg p-6 text-center stage-enter"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end mb-1">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="إغلاق"
                  className="w-8 h-8 rounded-full bg-blush-50 text-rose-charcoal/60 hover:text-blush-600 flex items-center justify-center"
                >
                  <X size={16} />
                </button>
              </div>

              <h3 className="font-marhey font-black text-lg text-rose-charcoal mb-2">
                تثبيت «خاص لحمص» 📲🎀
              </h3>
              <p className="text-xs font-alexandria text-rose-charcoal/70 mb-4">
                {ios
                  ? 'في متصفح Safari اتبعي الخطوتين دول:'
                  : 'من قائمة المتصفح على موبايلك:'}
              </p>

              <div className="space-y-2.5 text-right text-xs font-alexandria font-semibold text-rose-charcoal bg-blush-50/70 border border-blush-100 rounded-2xl p-3.5">
                {ios ? (
                  <>
                    <div className="flex items-center gap-2.5">
                      <Share size={15} className="text-blush-500 shrink-0" />
                      <span>1. اضغطي على زر المشاركة في شريط Safari بالأسفل.</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <PlusSquare size={15} className="text-blush-500 shrink-0" />
                      <span>2. اختاري «إضافة إلى الشاشة الرئيسية» ثم «إضافة».</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5">
                      <Download size={15} className="text-blush-500 shrink-0" />
                      <span>1. افتحي قائمة المتصفح (⋮) بالأعلى.</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <PlusSquare size={15} className="text-blush-500 shrink-0" />
                      <span>2. اختاري «تثبيت التطبيق» أو «إضافة للشاشة الرئيسية».</span>
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full mt-5 py-3 rounded-2xl bg-gradient-to-r from-blush-500 to-blush-400 text-white font-alexandria font-bold text-xs shadow-blush-sm"
              >
                فهمت 🎀
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
