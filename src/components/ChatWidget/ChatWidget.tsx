'use client';

import { useEffect, useRef, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_CHAT_API_URL || 'https://app.sphereenglish.com/api/chat';
const SESSION_KEY = 'sphere_chat_session';
const MESSAGES_KEY = 'sphere_chat_messages';

type Message = { role: 'user' | 'assistant'; content: string; timestamp?: string };

const INITIAL_MESSAGE: Message = {
  role: 'assistant',
  content:
    'Merhaba! Ben Sphere Asistan. Kurslar, e-kitaplar ya da şirketin için eğitim: neye ihtiyacın olduğunu söyle, sana uygun olanı göstereyim.',
  timestamp: new Date().toISOString(),
};

// ─── Karşılama: sayfaya göre selam + hazır cevaplar ─────────────────────────
const GREETED_KEY = 'sphere_chat_greeted';   // oturum başına bir kez (sessionStorage)
const GREET_DELAY_MS = 6000;
const CONSENT_KEY = 'sphere_cookie_consent_v1';

type Greeting = { text: string; chips: string[] };

/** Bulunulan sayfaya göre karşılama. Sepet/ödeme sayfalarında karşılama yapılmaz (null). */
function greetingFor(path: string): Greeting | null {
  if (/^\/(sepet|odeme)/.test(path)) return null;
  if (path.startsWith('/e-kitaplar')) {
    return {
      text: 'Merhaba! Hangi konuda İngilizceye ihtiyacın var? Sana uygun kitabı bulalım.',
      chips: ['Toplantı ve e-posta için kitap', 'Mülakata hazırlanıyorum', 'Hangi set bana uygun?'],
    };
  }
  if (path.startsWith('/is-ingilizcesi-kursu')) {
    return {
      text: 'Merhaba! Kurslarla ilgili bir sorun varsa yardımcı olayım.',
      chips: ['Seviyemi bilmiyorum', 'Dersler nasıl işliyor?', 'Kurs mu e-kitap mı?'],
    };
  }
  if (/^\/(cozumler|iletisim|referanslar|nasil-calisir|demo)/.test(path)) {
    return {
      text: 'Merhaba! Şirketiniz için mi bakıyorsunuz? Size nasıl yardımcı olabilirim?',
      chips: ['Ekibim için eğitim arıyorum', 'Süreç nasıl işliyor?', 'Demo almak istiyorum'],
    };
  }
  return {
    text: 'Merhaba! Yardımcı olabileceğim bir şey var mı?',
    chips: ['Kendim için kurs arıyorum', 'E-kitaplara bakıyorum', 'Şirketim için eğitim'],
  };
}

/** Asistan mesajındaki adresleri tıklanabilir yapar (yönlendirme bağlantıları için). */
function renderWithLinks(text: string) {
  const parts = text.split(/(https?:\/\/[^\s)<>]+)/g);
  return parts.map((part, i) => {
    if (!/^https?:\/\//.test(part)) return <span key={i}>{part}</span>;
    const url = part.replace(/[.,;:!?]+$/, '');
    const tail = part.slice(url.length);
    const own = /^https?:\/\/(www\.)?sphereenglish\.com/i.test(url);
    return (
      <span key={i}>
        <a
          href={url}
          {...(own ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
          style={{ color: '#0e7da6', fontWeight: 600, textDecoration: 'underline', wordBreak: 'break-all' }}
        >
          {url.replace(/^https?:\/\/(www\.)?/, '')}
        </a>
        {tail}
      </span>
    );
  });
}

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id =
      'sphere_' +
      Math.random().toString(36).slice(2, 10) +
      Date.now().toString(36);
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [leadCaptured, setLeadCaptured] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [greeting, setGreeting] = useState<Greeting | null>(null);   // sayfaya göre karşılama içeriği
  const [showGreeting, setShowGreeting] = useState(false);            // düğmenin yanındaki balon
  const [bannerOpen, setBannerOpen] = useState(false);                // çerez bandı açık mı (düğme üstüne binmesin)
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // localStorage'dan eski mesajları yükle
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem(MESSAGES_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Message[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      } catch {}
    }
  }, []);

  // Karşılama: sayfa açıldıktan birkaç saniye sonra, oturumda bir kez, sohbet açılmamışsa balon göster.
  // Sohbeti kendiliğinden AÇMAZ; ziyaretçi balona ya da hazır cevaplardan birine dokunursa açılır.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const g = greetingFor(window.location.pathname);
    setGreeting(g);
    if (!g) return;
    let already = false;
    try { already = sessionStorage.getItem(GREETED_KEY) === '1' || !!localStorage.getItem(MESSAGES_KEY); } catch {}
    if (already) return;
    const t = window.setTimeout(() => {
      setShowGreeting(true);
      try { sessionStorage.setItem(GREETED_KEY, '1'); } catch {}
    }, GREET_DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  // Çerez bandı açıkken (henüz seçim yapılmamışken) mobilde sohbet düğmesi bandın düğmelerini kapatmasın
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const check = () => { try { setBannerOpen(!localStorage.getItem(CONSENT_KEY)); } catch { setBannerOpen(false); } };
    check();
    window.addEventListener('cookie-consent-updated', check);
    return () => window.removeEventListener('cookie-consent-updated', check);
  }, []);

  // Mesajları kaydet
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (messages.length > 1) {
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages));
    }
  }, [messages]);

  // Açıldığında sonuca scroll
  useEffect(() => {
    if (isOpen) {
      setHasUnread(false);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, messages.length]);

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 120) + 'px';
    }
  }, [input]);

  async function sendMessage(preset?: string) {
    const text = (preset ?? input).trim();
    if (!text || loading) return;

    const userMsg: Message = { role: 'user', content: text, timestamp: new Date().toISOString() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const sessionId = getOrCreateSessionId();
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          sessionId,
          pageUrl: typeof window !== 'undefined' ? window.location.href : '',
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Asistan cevap veremiyor.');
      }

      const data = await res.json();
      const assistantMsg: Message = {
        role: 'assistant',
        content: data.message,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (data.capturedLead) {
        setLeadCaptured(true);
      }

      if (!isOpen) {
        setHasUnread(true);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'Üzgünüm, şu anda yanıt veremiyorum. Lütfen birazdan tekrar deneyin veya iletişim formunu kullanın: https://www.sphereenglish.com/iletisim',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  /** Hazır cevaba dokunuldu: sohbeti aç ve o cümleyi ziyaretçinin mesajı olarak gönder */
  function pickChip(chip: string) {
    setShowGreeting(false);
    setIsOpen(true);
    sendMessage(chip);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function clearChat() {
    if (!confirm('Sohbet geçmişini silmek istediğinden emin misin?')) return;
    setMessages([INITIAL_MESSAGE]);
    setLeadCaptured(false);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(MESSAGES_KEY);
    }
  }

  return (
    <>
      {/* Açma/kapama butonu */}
      <button
        onClick={() => { setShowGreeting(false); setIsOpen((v) => !v); }}
        aria-label={isOpen ? 'Sohbeti kapat' : 'Sohbeti aç'}
        className={`sphere-chat-toggle${bannerOpen ? ' sphere-chat-raised' : ''}`}
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 9998,
          width: 60,
          height: 60,
          borderRadius: '50%',
          background: '#082567',
          color: 'white',
          border: 'none',
          cursor: 'pointer',
          boxShadow: '0 4px 16px rgba(8, 37, 103, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'transform 0.2s, box-shadow 0.2s',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.05)';
          e.currentTarget.style.boxShadow = '0 6px 20px rgba(8, 37, 103, 0.4)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = '0 4px 16px rgba(8, 37, 103, 0.3)';
        }}
      >
        {isOpen ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
          </svg>
        ) : (
          <>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {hasUnread && (
              <span
                style={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  background: '#ef4444',
                  border: '2px solid white',
                }}
              />
            )}
          </>
        )}
      </button>

      {/* Karşılama balonu — düğmenin üstünde; sohbeti açmadan selam verir ve hazır cevap sunar */}
      {showGreeting && !isOpen && greeting && (
        <div
          className={`sphere-chat-greeting${bannerOpen ? ' sphere-chat-raised' : ''}`}
          role="status"
          style={{
            position: 'fixed', bottom: 96, right: 24, zIndex: 9998,
            width: 290, maxWidth: 'calc(100vw - 32px)',
            background: 'white', borderRadius: 16, padding: '14px 14px 12px',
            boxShadow: '0 12px 40px rgba(8, 37, 103, 0.22)', border: '1px solid #e6ebf2',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <button
            type="button"
            onClick={() => setShowGreeting(false)}
            aria-label="Karşılamayı kapat"
            style={{ position: 'absolute', top: 6, right: 8, background: 'transparent', border: 'none', color: '#94a3b8', fontSize: 18, lineHeight: 1, cursor: 'pointer', padding: 4 }}
          >×</button>
          <button
            type="button"
            onClick={() => { setShowGreeting(false); setIsOpen(true); }}
            style={{ display: 'block', textAlign: 'left', background: 'transparent', border: 'none', padding: '0 18px 0 0', cursor: 'pointer', color: '#1e3a6e', fontSize: 14, lineHeight: 1.45, fontWeight: 600 }}
          >
            {greeting.text}
          </button>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
            {greeting.chips.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => pickChip(c)}
                style={{ background: '#e8eef8', color: '#1e3a6e', border: '1px solid #c7d4ea', borderRadius: 999, padding: '7px 12px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sohbet penceresi */}
      {isOpen && (
        <div
          className="sphere-chat-panel"
          style={{
            position: 'fixed',
            bottom: 96,
            right: 24,
            zIndex: 9999,
            width: 380,
            maxWidth: 'calc(100vw - 48px)',
            height: 560,
            maxHeight: 'calc(100vh - 120px)',
            background: 'white',
            borderRadius: 16,
            boxShadow: '0 12px 48px rgba(0, 0, 0, 0.18)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          {/* Header */}
          <div
            style={{
              background: '#082567',
              color: 'white',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontWeight: 600, fontSize: 16 }}>Sphere Asistan</div>
              <div style={{ fontSize: 12, opacity: 0.8, marginTop: 2 }}>
                <span
                  style={{
                    display: 'inline-block',
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#10b981',
                    marginRight: 6,
                  }}
                />
                Çevrimiçi · Hemen yanıtlıyor
              </div>
            </div>
            <button
              onClick={clearChat}
              title="Sohbeti temizle"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'rgba(255,255,255,0.7)',
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          {/* Mesajlar */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '16px 20px',
              background: '#f8f9fb',
            }}
          >
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  flexDirection: m.role === 'user' ? 'row-reverse' : 'row',
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    maxWidth: '80%',
                    padding: '10px 14px',
                    borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    background: m.role === 'user' ? '#082567' : 'white',
                    color: m.role === 'user' ? 'white' : '#1f2937',
                    fontSize: 14,
                    lineHeight: 1.5,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    boxShadow: m.role === 'assistant' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none',
                  }}
                >
                  {m.role === 'assistant' ? renderWithLinks(m.content) : m.content}
                </div>
              </div>
            ))}
            {/* Sohbet henüz başlamadıysa hazır cevaplar */}
            {messages.length === 1 && !loading && greeting && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '4px 0 12px' }}>
                {greeting.chips.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => pickChip(c)}
                    style={{ background: 'white', color: '#1e3a6e', border: '1px solid #c7d4ea', borderRadius: 999, padding: '7px 12px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
            {loading && (
              <div style={{ display: 'flex', marginBottom: 12 }}>
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '16px 16px 16px 4px',
                    background: 'white',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                  }}
                >
                  <span className="sphere-typing-dot" style={dotStyle} />
                  <span className="sphere-typing-dot" style={{ ...dotStyle, animationDelay: '0.2s' }} />
                  <span className="sphere-typing-dot" style={{ ...dotStyle, animationDelay: '0.4s' }} />
                </div>
              </div>
            )}
            {leadCaptured && (
              <div
                style={{
                  margin: '8px 0',
                  padding: '10px 14px',
                  background: '#dcfce7',
                  color: '#166534',
                  borderRadius: 12,
                  fontSize: 13,
                  textAlign: 'center',
                }}
              >
                ✓ Bilgilerin alındı. En kısa sürede dönüş yapacağız.
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div
            style={{
              borderTop: '1px solid #e5e7eb',
              padding: 12,
              background: 'white',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Sorunu yaz..."
                rows={1}
                disabled={loading}
                style={{
                  flex: 1,
                  border: '1px solid #e5e7eb',
                  borderRadius: 8,
                  padding: '8px 12px',
                  fontSize: 14,
                  resize: 'none',
                  outline: 'none',
                  fontFamily: 'inherit',
                  lineHeight: 1.4,
                  maxHeight: 120,
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = '#082567')}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#e5e7eb')}
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                aria-label="Gönder"
                style={{
                  background: input.trim() && !loading ? '#082567' : '#cbd5e1',
                  color: 'white',
                  border: 'none',
                  borderRadius: 8,
                  width: 36,
                  height: 36,
                  cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <div
              style={{
                marginTop: 6,
                fontSize: 11,
                color: '#9ca3af',
                textAlign: 'center',
              }}
            >
              Sphere Asistan AI ile çalışır · Önemli kararlar için insan danışmanımıza danışın
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes sphere-blink {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
        .sphere-typing-dot {
          animation: sphere-blink 1.4s infinite both;
        }
        @media (max-width: 480px) {
          .sphere-chat-panel {
            width: calc(100vw - 32px) !important;
            right: 16px !important;
            bottom: 88px !important;
          }
          .sphere-chat-toggle {
            bottom: 16px !important;
            right: 16px !important;
          }
          .sphere-chat-greeting {
            right: 16px !important;
            bottom: 86px !important;
          }
          /* Çerez bandı açıkken (mobilde alt bant ~120px) düğme ve balon bandın üstüne çıkar */
          .sphere-chat-toggle.sphere-chat-raised { bottom: 136px !important; }
          .sphere-chat-greeting.sphere-chat-raised { bottom: 206px !important; }
        }
      `}</style>
    </>
  );
}

const dotStyle: React.CSSProperties = {
  display: 'inline-block',
  width: 8,
  height: 8,
  borderRadius: '50%',
  background: '#9ca3af',
  margin: '0 2px',
};
