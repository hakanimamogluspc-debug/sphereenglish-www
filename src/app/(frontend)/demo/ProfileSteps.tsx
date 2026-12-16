'use client';

import React, { useState } from 'react';
import { DemoProfile, FREQUENCIES, LEVELS, SECTORS, SITUATIONS } from './profile';

/**
 * Takvimden önceki üç kısa adım: 1) Seni tanıyalım  2) Hangi durumda ne kadar rahatsın?  3) Seviyen ve hedefin
 * Çoğu alan tıklamayla dolar; toplam yaklaşık bir dakika.
 */

const NAVY = '#1e3a6e';

function Chips({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o;
        return (
          <button
            key={o}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? '' : o)}
            className={`rounded-full border-[1.5px] px-3.5 py-2 text-sm font-medium transition ${
              on ? 'bg-[#1e3a6e] border-[#1e3a6e] text-white' : 'bg-white border-[#dbe3ef] text-[#1e3a6e] hover:border-[#13a9e0]'
            }`}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Stars({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex shrink-0 gap-0.5" role="group" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} yıldız`}
          aria-pressed={value === n}
          // Aynı yıldıza tekrar basınca puan silinir
          onClick={() => onChange(value === n ? 0 : n)}
          className="p-[3px] leading-none"
        >
          <svg viewBox="0 0 24 24" className="h-[27px] w-[27px] transition-colors" fill={n <= value ? '#13a9e0' : '#dbe3ef'}>
            <path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.6l-5.9 3.1 1.2-6.6L2.5 9.5l6.6-.9z" />
          </svg>
        </button>
      ))}
    </div>
  );
}

const labelCls = 'block text-[13.5px] font-semibold mb-2 mt-5';
const inputCls =
  'w-full rounded-xl border-[1.5px] border-[#dbe3ef] px-3.5 py-3 text-[15px] text-[#1e3a6e] outline-none focus:border-[#13a9e0] bg-white';

export const STEP_NAMES = ['Seni tanıyalım', 'Ne kadar rahatsın?', 'Seviyen ve hedefin', 'Gün ve saat'];

export default function ProfileSteps({
  step, profile, onChange, onStep,
}: {
  step: 1 | 2 | 3;
  profile: DemoProfile;
  onChange: (patch: Partial<DemoProfile>) => void;
  onStep: (n: 1 | 2 | 3 | 4) => void;
}) {
  const [error, setError] = useState('');

  function next() {
    setError('');
    if (step === 1) {
      if (!profile.title.trim()) return setError('Unvanını yazar mısın?');
      if (!profile.sector) return setError('Sektörünü seç.');
      if (!profile.frequency) return setError('Kullanım sıklığını seç.');
    }
    if (step === 2 && Object.keys(profile.ratings).length === 0) return setError('En az bir durumu puanla.');
    if (step === 3 && !profile.level) return setError('Genel seviyeni seç.');
    onStep((step + 1) as 2 | 3 | 4);
  }
  function back() {
    setError('');
    onStep((step - 1) as 1 | 2);
  }

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-[#dbe3ef] p-5 sm:p-6" style={{ color: NAVY }}>
      {step === 1 && (
        <>
          <h2 className="font-display text-xl font-bold">Seni tanıyalım</h2>
          <p className="text-[13.5px] text-[#64748b] mt-1">Dersteki örnekleri işine göre seçeceğiz.</p>

          <label className={labelCls} htmlFor="demo-title">
            Ne iş yapıyorsun? <span className="font-medium text-[#64748b]">(unvan)</span>
          </label>
          <input
            id="demo-title" type="text" maxLength={80} className={inputCls} placeholder="Örn. Operasyon uzmanı"
            value={profile.title} onChange={(e) => onChange({ title: e.target.value })}
          />

          <span className={labelCls}>Sektörün</span>
          <Chips options={SECTORS} value={profile.sector} onChange={(v) => onChange({ sector: v })} />

          <span className={labelCls}>İşinde İngilizceyi ne sıklıkla kullanıyorsun?</span>
          <Chips options={FREQUENCIES} value={profile.frequency} onChange={(v) => onChange({ frequency: v })} />
        </>
      )}

      {step === 2 && (
        <>
          <h2 className="font-display text-xl font-bold">Hangi durumda ne kadar rahatsın?</h2>
          <p className="text-[13.5px] text-[#64748b] mt-1 mb-3">
            Her durum için kendine 1–5 yıldız ver: 1 çok zorlanıyorum, 5 çok rahatım. İşinde karşılaşmadığın durumu boş bırakabilirsin.
          </p>
          <div className="flex justify-end text-[11.5px] text-[#64748b]">
            <span className="flex w-[165px] justify-between"><span>Zorlanıyorum</span><span>Çok rahatım</span></span>
          </div>
          <div>
            {SITUATIONS.map((s) => (
              <div key={s.key} className="flex items-center justify-between gap-2.5 py-2.5 border-b border-[#eef2f8] last:border-b-0">
                <div className="text-[14.5px] font-semibold leading-tight">{s.label}</div>
                <Stars
                  label={s.label}
                  value={profile.ratings[s.key] ?? 0}
                  onChange={(n) => {
                    const ratings = { ...profile.ratings };
                    if (n) ratings[s.key] = n; else delete ratings[s.key];
                    onChange({ ratings });
                  }}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h2 className="font-display text-xl font-bold">Seviyen ve hedefin</h2>
          <p className="text-[13.5px] text-[#64748b] mt-1">Dersin zorluğunu buna göre ayarlayacağız.</p>

          <span className={labelCls}>Genel olarak İngilizcen</span>
          <Chips options={LEVELS} value={profile.level} onChange={(v) => onChange({ level: v })} />

          <label className={labelCls} htmlFor="demo-goal">
            3 ay sonra neyi rahatça yapabilmek istersin? <span className="font-medium text-[#64748b]">(isteğe bağlı)</span>
          </label>
          <input
            id="demo-goal" type="text" maxLength={160} className={inputCls} placeholder="Örn. Müşteriyle telefonda rahat konuşmak"
            value={profile.goal} onChange={(e) => onChange({ goal: e.target.value })}
          />
        </>
      )}

      <div className="min-h-[20px] mt-3 text-[13px] text-red-700" role="alert">{error}</div>

      <div className="flex items-center gap-2.5 mt-2">
        {step > 1 && (
          <button type="button" onClick={back} className="px-2 py-3 text-[15px] font-bold text-[#0e7da6]">Geri</button>
        )}
        <button type="button" onClick={next} className="flex-1 rounded-xl bg-[#1e3a6e] hover:bg-[#17305c] px-5 py-3.5 text-[15px] font-bold text-white transition">
          {step === 3 ? 'Takvime geç' : 'Devam'}
        </button>
      </div>
    </div>
  );
}
