/**
 * Demo randevusu öncesi kısa ihtiyaç formu — ortak tanımlar.
 * Anahtarlar ve seçenek metinleri api-server `lib/demo-profile.ts` ile birebir aynı olmalı
 * (sunucu listede olmayan seçeneği atar).
 *
 * Puan yönü: 1 = çok zorlanıyorum, 5 = çok rahatım.
 */

export interface DemoProfile {
  title: string;
  sector: string;
  frequency: string;
  ratings: Record<string, number>;
  level: string;
  goal: string;
}

export const EMPTY_PROFILE: DemoProfile = { title: '', sector: '', frequency: '', ratings: {}, level: '', goal: '' };

export const SECTORS = [
  'Lojistik / Dış ticaret', 'Üretim', 'Teknoloji', 'Finans', 'Sağlık', 'Turizm', 'Satış / Pazarlama', 'Diğer',
];
export const FREQUENCIES = ['Her gün', 'Haftada birkaç kez', 'Ayda birkaç kez', 'Nadiren', 'Henüz kullanmıyorum'];
export const LEVELS = ['Başlangıç', 'Anlıyorum, konuşamıyorum', 'İdare ediyorum', 'İyi, akıcılaşmak istiyorum'];

/**
 * Durumlar ve her biri için önerilecek e-kitap.
 * `book` bir e-kitap slug'ıdır; `bundle` bir set slug'ıdır. Birebir kitabı olmayan durumlar en yakın kitaba bağlıdır.
 */
export const SITUATIONS: Array<{ key: string; label: string; book?: string; bundle?: string }> = [
  { key: 'email', label: 'E-posta yazma', book: 'profesyonel-e-posta-100-hazir-sablon' },
  { key: 'phone', label: 'Telefon görüşmesi', book: 'telefon-video-gorusmeleri' },
  { key: 'video', label: 'Video toplantı', book: 'toplanti-yonetimi-soz-alma-ve-karar' },
  { key: 'problem', label: 'Sorun / gecikme açıklama', book: 'profesyonel-e-posta-100-hazir-sablon' },
  { key: 'complaint', label: 'Şikâyet yönetimi', book: 'telefon-video-gorusmeleri' },
  { key: 'negotiation', label: 'Pazarlık', book: 'muzakere-dili-pazarlik-taviz-ve-anlasma' },
  { key: 'documents', label: 'Doküman / sözleşme okuma', bundle: 'is-ingilizcesinde-kullanilan-bin-kelime' },
  { key: 'presentation', label: 'Sunum', book: 'sunum-teknikleri-veriyle-anlatim' },
  { key: 'smalltalk', label: 'Small talk', book: 'small-talk-networking-is-ortaminda-sohbet' },
];

/** Hiç düşük puan yoksa gösterilecek genel öneri */
export const FALLBACK_BUNDLE = 'is-ingilizcesinde-kullanilan-bin-kelime';
