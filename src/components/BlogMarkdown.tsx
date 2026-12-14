import React from 'react';

/**
 * Uygulama panelinden yazılan blog içeriğini (Markdown) güvenli biçimde React'e çevirir.
 * Ham HTML hiç işlenmez; yalnızca şu yazımlar tanınır:
 *   ## / ### başlık · **kalın** · *italik* · [metin](https://… ya da /yol) · - ve 1. listeler
 *   > alıntı · ![açıklama](https://… ya da /yol) görsel · --- ayraç
 */

function inline(text: string, key: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\((?:https?:\/\/|\/)[^)\s]+\))/g;
  let last = 0;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith('**')) {
      out.push(<strong key={`${key}-${i++}`} className="font-semibold text-gray-900">{t.slice(2, -2)}</strong>);
    } else if (t.startsWith('*')) {
      out.push(<em key={`${key}-${i++}`}>{t.slice(1, -1)}</em>);
    } else {
      const mm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(t);
      if (mm) {
        const href = mm[2];
        const internal = href.startsWith('/') || /^https?:\/\/(www\.)?sphereenglish\.com/i.test(href);
        out.push(
          <a
            key={`${key}-${i++}`}
            href={href}
            className="text-[#0e7da6] underline underline-offset-2 hover:text-[#1e3a6e]"
            {...(internal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
          >
            {mm[1]}
          </a>,
        );
      } else {
        out.push(t);
      }
    }
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function BlogMarkdown({ source }: { source: string }) {
  const nodes: React.ReactNode[] = [];
  const lines = (source || '').replace(/\r\n?/g, '\n').split('\n');
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let k = 0;

  const flushPara = () => {
    if (para.length) {
      const key = `p${k++}`;
      nodes.push(<p key={key} className="text-gray-700 leading-relaxed mb-4">{inline(para.join(' '), key)}</p>);
      para = [];
    }
  };
  const flushList = () => {
    if (!list) return;
    const key = `l${k++}`;
    const items = list.items.map((it, i) => (
      <li key={i} className="text-gray-700 leading-relaxed mb-1">{inline(it, `${key}-${i}`)}</li>
    ));
    nodes.push(
      list.ordered
        ? <ol key={key} className="list-decimal pl-6 mb-4">{items}</ol>
        : <ul key={key} className="list-disc pl-6 mb-4">{items}</ul>,
    );
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }
    let m: RegExpExecArray | null;

    if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) {
      flushPara(); flushList();
      const key = `h${k++}`;
      // Sayfada tek <h1> yazı başlığıdır; içerikteki # de <h2> olur.
      nodes.push(
        m[1].length === 3
          ? <h3 key={key} className="text-xl font-semibold text-gray-800 mt-6 mb-2">{inline(m[2], key)}</h3>
          : <h2 key={key} className="text-2xl font-bold text-gray-900 mt-8 mb-3">{inline(m[2], key)}</h2>,
      );
    } else if ((m = /^!\[([^\]]*)\]\(((?:https:\/\/|\/)[^)\s]+)\)$/.exec(line))) {
      flushPara(); flushList();
      nodes.push(
        <figure key={`i${k++}`} className="my-8">
          <img src={m[2]} alt={m[1] || 'Blog yazısı görseli'} loading="lazy" decoding="async" className="w-full rounded-xl" />
          {m[1] && <figcaption className="text-xs text-gray-400 mt-2 text-center">{m[1]}</figcaption>}
        </figure>,
      );
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      flushPara(); flushList();
      const key = `q${k++}`;
      nodes.push(
        <blockquote key={key} className="border-l-4 border-[#13a9e0] pl-5 py-2 my-6 bg-[#e8eef8] rounded-r-lg">
          <p className="text-gray-700 italic leading-relaxed">{inline(m[1], key)}</p>
        </blockquote>,
      );
    } else if (/^---+$/.test(line)) {
      flushPara(); flushList();
      nodes.push(<hr key={`r${k++}`} className="my-8 border-gray-200" />);
    } else if ((m = /^(\d{1,2})[.)]\s+(.*)$/.exec(line))) {
      flushPara();
      if (!list || !list.ordered) { flushList(); list = { ordered: true, items: [] }; }
      list.items.push(m[2]);
    } else if ((m = /^[-*•]\s+(.*)$/.exec(line))) {
      flushPara();
      if (!list || list.ordered) { flushList(); list = { ordered: false, items: [] }; }
      list.items.push(m[1]);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara(); flushList();

  return <>{nodes}</>;
}
