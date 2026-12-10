'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  getConsent, saveConsent, acceptAll, rejectAll, initConsentOnLoad,
  type CookieConsent as ConsentT,
} from '@/lib/cookieConsent';

/**
 * KVKK/GDPR uyumlu çerez rıza banner'ı.
 *
 * - İlk ziyarette altta çıkar: mobilde tam genişlik alçak bant, masaüstünde sol altta kart.
 * - "Reddet" ve "Kabul et" eşit iki düğme; "Ayarlar" metin içinde bağlantı.
 * - Ayarlar modalı: analytics / marketing toggle.
 * - Rıza verildikten sonra 12 ay saklanır, tekrar sorulmaz.
 *
 * Footer'daki "Çerez Ayarları" linki `?cookie-settings=1` ile modal'ı yeniden açar.
 */
export default function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [prefs, setPrefs] = useState({ analytics: false, marketing: false });

  useEffect(() => {
    // Kayıtlı consent'i uygula (varsa)
    initConsentOnLoad();

    const existing = getConsent();
    if (!existing) {
      setVisible(true);
    } else {
      setPrefs({ analytics: existing.analytics, marketing: existing.marketing });
    }

    // URL parametresi ile yeniden aç
    if (new URLSearchParams(window.location.search).get('cookie-settings') === '1') {
      setShowSettings(true);
      setVisible(true);
    }

    // Footer link'ten trigger
    const handler = () => {
      const c = getConsent();
      if (c) setPrefs({ analytics: c.analytics, marketing: c.marketing });
      setShowSettings(true);
      setVisible(true);
    };
    window.addEventListener('open-cookie-settings', handler);
    return () => window.removeEventListener('open-cookie-settings', handler);
  }, []);

  const handleAcceptAll = () => {
    acceptAll();
    setVisible(false);
  };

  const handleRejectAll = () => {
    rejectAll();
    setVisible(false);
  };

  const handleSaveSelection = () => {
    saveConsent({ analytics: prefs.analytics, marketing: prefs.marketing });
    setVisible(false);
    setShowSettings(false);
  };

  if (!visible) return null;

  return (
    <>
      {/* Ana Banner */}
      {!showSettings && (
        // Mobilde ekranın altına yapışık, tam genişlik ve alçak (eski kart ekranın üçte birini kapatıyordu);
        // masaüstünde sol altta kart. "Reddet" ve "Kabul et" aynı boyutta, yan yana: ikisi de tek dokunuş.
        <div
          role="dialog"
          aria-label="Çerez tercihi"
          className="fixed inset-x-0 bottom-0 z-[100] bg-white border-t border-slate-200 px-4 pt-3 shadow-[0_-8px_30px_-12px_rgba(0,0,0,0.25)]
                     md:inset-x-auto md:left-6 md:bottom-6 md:max-w-md md:rounded-2xl md:border md:p-5 md:shadow-2xl"
          style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
        >
          <p className="text-[13px] md:text-sm text-slate-700 leading-snug">
            Siteyi geliştirmek ve size uygun reklam göstermek için çerez kullanıyoruz.{' '}
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="text-[#0e7da6] font-semibold underline hover:no-underline"
            >
              Ayarlar
            </button>
            {' · '}
            <Link href="/gizlilik-politikasi" className="text-[#0e7da6] font-semibold underline hover:no-underline">
              Detaylar
            </Link>
          </p>
          <div className="mt-2.5 md:mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleRejectAll}
              className="min-h-[44px] rounded-full border-2 border-[#1e3a6e] bg-white text-[#1e3a6e] font-bold text-sm px-4 hover:bg-[#e8eef8] transition"
            >
              Reddet
            </button>
            <button
              type="button"
              onClick={handleAcceptAll}
              className="min-h-[44px] rounded-full border-2 border-[#1e3a6e] bg-[#1e3a6e] text-white font-bold text-sm px-4 hover:bg-[#162c54] transition"
            >
              Kabul et
            </button>
          </div>
        </div>
      )}

      {/* Detay Ayarlar Modalı */}
      {showSettings && (
        <div className="fixed inset-0 z-[110] bg-black/50 flex items-end md:items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <h2 className="text-xl font-bold text-[#1B365D]">Çerez Ayarları</h2>
                <button
                  onClick={() => { setVisible(false); setShowSettings(false); }}
                  className="text-slate-400 hover:text-slate-700 text-2xl leading-none"
                  aria-label="Kapat"
                >×</button>
              </div>

              <p className="text-sm text-slate-600 mb-5">
                Hangi çerez kategorilerini kabul ettiğinizi seçin. Zorunlu çerezler site işleyişi için
                gereklidir ve kapatılamaz.
              </p>

              <div className="space-y-3 mb-5">
                {/* Zorunlu */}
                <div className="flex items-start justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex-1 pr-3">
                    <div className="font-semibold text-[#1B365D] text-sm">🔒 Zorunlu Çerezler</div>
                    <div className="text-xs text-slate-500 mt-1">
                      Oturum, sepet, güvenlik. Site çalışması için şart. Kapatılamaz.
                    </div>
                  </div>
                  <div className="w-11 h-6 bg-emerald-500 rounded-full relative shrink-0 mt-1">
                    <div className="absolute right-0.5 top-0.5 w-5 h-5 bg-white rounded-full" />
                  </div>
                </div>

                {/* Analitik */}
                <label className="flex items-start justify-between p-3 bg-white rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <div className="flex-1 pr-3">
                    <div className="font-semibold text-[#1B365D] text-sm">📊 Analitik Çerezler</div>
                    <div className="text-xs text-slate-500 mt-1">
                      Google Analytics, Google Tag Manager. Site kullanımını anonim analiz eder.
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={prefs.analytics}
                    onChange={(v) => setPrefs({ ...prefs, analytics: v })}
                  />
                </label>

                {/* Reklam */}
                <label className="flex items-start justify-between p-3 bg-white rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <div className="flex-1 pr-3">
                    <div className="font-semibold text-[#1B365D] text-sm">🎯 Pazarlama Çerezleri</div>
                    <div className="text-xs text-slate-500 mt-1">
                      Meta Pixel, LinkedIn Insight Tag, retargeting reklamları. Reklamları daha alakalı hale getirir.
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={prefs.marketing}
                    onChange={(v) => setPrefs({ ...prefs, marketing: v })}
                  />
                </label>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  onClick={handleAcceptAll}
                  className="flex-1 bg-[#0ea5e9] hover:bg-[#0284c7] text-white font-semibold py-2.5 px-4 rounded-full text-sm transition"
                >
                  Tümünü Kabul Et
                </button>
                <button
                  onClick={handleSaveSelection}
                  className="flex-1 bg-[#1B365D] hover:bg-[#12213e] text-white font-semibold py-2.5 px-4 rounded-full text-sm transition"
                >
                  Seçimimi Kaydet
                </button>
              </div>

              <div className="mt-4 text-xs text-slate-500 text-center">
                <Link href="/gizlilik-politikasi" className="text-[#0ea5e9] underline">
                  Gizlilik Politikası
                </Link>
                {' · '}
                <Link href="/kvkk" className="text-[#0ea5e9] underline">
                  KVKK Aydınlatma
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={(e) => { e.preventDefault(); onChange(!checked); }}
      className={`relative shrink-0 mt-1 w-11 h-6 rounded-full transition-colors ${checked ? 'bg-emerald-500' : 'bg-slate-300'}`}
    >
      <div
        className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`}
      />
    </button>
  );
}
