'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoProfile, FALLBACK_BUNDLE, SITUATIONS } from './profile';

/**
 * Formda düşük puan verilen (zorlandığı) durumlara göre e-kitap önerisi.
 * Ad, kapak ve fiyat canlı katalogdan gelir; katalogda olmayan kitap gösterilmez.
 * Katalog hiç yüklenemezse kutu görünmez — randevu akışını etkilemez.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://app.sphereenglish.com';

interface Item { slug: string; title: string; cover_image_url: string | null; price_try: string }
interface Rec { href: string; title: string; cover: string | null; price: string; reason: string }

const fmtTRY = (n: string) =>
  new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(Number(n));

export default function BookRecs({ profile }: { profile: DemoProfile }) {
  const [books, setBooks] = useState<Item[] | null>(null);
  const [bundles, setBundles] = useState<Item[]>([]);

  useEffect(() => {
    let alive = true;
    const get = (path: string, key: string) =>
      fetch(`${API_BASE}${path}`).then((r) => (r.ok ? r.json() : {})).then((d) => (Array.isArray(d?.[key]) ? d[key] : [])).catch(() => []);
    Promise.all([get('/api/ebooks', 'ebooks'), get('/api/bundles', 'bundles')]).then(([e, b]) => {
      if (!alive) return;
      setBooks(e); setBundles(b);
    });
    return () => { alive = false; };
  }, []);

  const { recs, personal } = useMemo(() => {
    if (!books) return { recs: [] as Rec[], personal: false };
    const toRec = (it: Item | undefined, base: string, reason: string): Rec | null =>
      it ? { href: `${base}/${it.slug}`, title: it.title, cover: it.cover_image_url, price: it.price_try, reason } : null;

    // 3 ve altı puan verilen durumlar, en düşükten başlayarak; aynı kitap iki kez önerilmez
    const low = SITUATIONS
      .filter((s) => profile.ratings[s.key] !== undefined && profile.ratings[s.key] <= 3)
      .sort((a, b) => profile.ratings[a.key] - profile.ratings[b.key]);
    const out: Rec[] = [];
    const seen = new Set<string>();
    for (const s of low) {
      if (out.length >= 2) break;
      const id = s.book ?? s.bundle ?? '';
      if (!id || seen.has(id)) continue;
      const reason = `${s.label} için · sen ${profile.ratings[s.key]}/5 verdin`;
      const rec = s.book
        ? toRec(books.find((b) => b.slug === s.book), '/e-kitaplar', reason)
        : toRec(bundles.find((b) => b.slug === s.bundle), '/e-kitaplar/paketler', reason);
      if (rec) { seen.add(id); out.push(rec); }
    }
    if (out.length) return { recs: out, personal: true };
    const fb = toRec(bundles.find((b) => b.slug === FALLBACK_BUNDLE), '/e-kitaplar/paketler', 'Genel iş İngilizcesi');
    return { recs: fb ? [fb] : [], personal: false };
  }, [books, bundles, profile.ratings]);

  if (!recs.length) return null;

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-[#dbe3ef] p-5" style={{ color: '#1e3a6e' }}>
      <h3 className="font-display text-base font-bold">{personal ? 'Sana uygun e-kitaplar' : 'Derse kadar göz atabilirsin'}</h3>
      <p className="text-[12.5px] text-[#64748b] mt-0.5 mb-2 leading-snug">
        {personal
          ? 'Az önce düşük puan verdiğin durumlara göre seçtik. Derse kadar göz atabilirsin.'
          : 'İş hayatında en sık geçen kelimeleri toplayan setimiz.'}
      </p>
      {recs.map((r) => (
        <a key={r.href} href={r.href} target="_blank" rel="noopener" className="flex gap-3 py-2.5 border-t border-[#eef2f8] group">
          <div className="w-[52px] h-[70px] rounded-md overflow-hidden bg-[#e8eef8] shrink-0">
            {r.cover && <img src={r.cover} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-snug">{r.title}</div>
            <div className="text-xs text-[#64748b] mt-0.5 leading-snug">{r.reason}</div>
            <div className="text-[12.5px] font-bold text-[#0e7da6] mt-1 group-hover:underline">
              {fmtTRY(r.price)} · Kitabı incele →
            </div>
          </div>
        </a>
      ))}
      <p className="text-[11.5px] text-[#64748b] mt-2">Yeni sekmede açılır, randevu adımın kaybolmaz.</p>
    </div>
  );
}
