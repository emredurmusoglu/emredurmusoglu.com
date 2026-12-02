/**
 * Kendi ürünlerimin detay sayfaları (/projeler/<slug>).
 *
 * Kartın kendisi (başlık, açıklama, ikon, mağaza bağlantıları) panelden,
 * veritabanından geliyor; burada yalnızca vitrin içeriği var: ekran
 * görüntüleri, öne çıkanlar, rakamlar. `slug` panel kaydındaki slug ile
 * aynı olmalı. Bir ürüne burada kayıt eklenince ana sayfa kartında
 * "İncele" çıkar, detay sayfası ve sitemap kendiliğinden oluşur.
 *
 * Görseller public/products/<slug>/ altında. Telefon görüntüleri 660px
 * genişliğinde, masaüstü görüntüleri 1920×1200.
 *
 * Metinler kullanıcıya yazılıyor, yazılımcıya değil.
 */

import type { WorkImage } from "@/lib/work";

export type ProductFeature = {
  title: string;
  body: string;
  image: WorkImage;
};

export type ProductShowcase = {
  slug: string;
  /** Uygulama mı, web ürünü mü: sayfanın görsel düzeni buna göre değişiyor */
  kind: "app" | "web";
  tagline: string;
  summary: string;
  category: string;
  platform: string;
  year: string;
  /** Ürünün kendi rengi, ikonundan alındı: vurgu çizgileri ve telefon arkası ışık */
  color: string;
  /** Uygulamalarda başlıktaki üç telefon (ortadaki öne çıkar) */
  heroPhones?: [WorkImage, WorkImage, WorkImage];
  /** Web ürünlerinde başlıktaki tarayıcı + telefon */
  heroDesktop?: WorkImage;
  heroMobile?: WorkImage;
  stats: { value: string; label: string }[];
  features: ProductFeature[];
  /** "Telefonda" bölümü: yalnızca web ürünlerinde */
  mobile?: WorkImage[];
  highlights: { title: string; body: string }[];
};

const phone = (slug: string, file: string, alt: string, height = 1434): WorkImage => ({
  src: `/products/${slug}/${file}.webp`,
  alt,
  width: 660,
  height,
});

const desktop = (slug: string, file: string, alt: string, path: string): WorkImage => ({
  src: `/products/${slug}/${file}.webp`,
  alt,
  width: 1920,
  height: 1200,
  path,
});

const vaktinde = (file: string, alt: string) => phone("vaktinde", file, alt);
const alarmix = (file: string, alt: string) => phone("alarmix", file, alt);
const online = (file: string, alt: string) => phone("on-line", file, alt, 1440);
const davetiva = (file: string, alt: string) => phone("davetiva", file, alt);
const oku = (file: string, alt: string) => phone("oku", file, alt);

export const products: ProductShowcase[] = [
  {
    slug: "davetiva",
    kind: "web",
    tagline: "Düğün, kına ve nişan için tek bağlantıyla paylaşılan dijital davetiye.",
    summary:
      "Kağıt davetiyenin yerine, WhatsApp'tan tek bağlantıyla gönderilen şık bir davetiye sayfası. Çift, bilgilerini girip tasarımını seçiyor, misafirler davetiyeyi açıp katılımını bildiriyor; kim geliyor, kaç kişi geliyor, hepsi canlı olarak panelde.",
    category: "Dijital davetiye platformu",
    platform: "Web · telefon öncelikli",
    year: "2025",
    color: "#d4ae62", // mühür altını
    heroDesktop: desktop("davetiva", "home", "Davetiva ana sayfası", "davetiva.com"),
    heroMobile: davetiva("m-invite", "Örnek davetiye, telefonda"),
    stats: [
      { value: "6", label: "farklı davetiye tasarımı" },
      { value: "1", label: "bağlantı: davetiva.com/i/isimleriniz" },
      { value: "Canlı", label: "katılım takibi panelde" },
      { value: "Tek", label: "seferlik ücret, abonelik yok" },
    ],
    features: [
      {
        title: "Tarzınıza uygun tasarım",
        body: "Sade, klasik, romantik ya da modern. Tasarımı seçip önizliyor, bilgilerinizi giriyorsunuz; yayına almadan önce istediğiniz kadar düzenleyebiliyorsunuz.",
        image: desktop("davetiva", "designs", "Davetiye tasarımları", "davetiva.com/designs"),
      },
      {
        title: "Misafirin gördüğü davetiye",
        body: "İsimler, tarih, mekan ve size özel mesajınız. Arka planda müzik ya da kendi sesinizle kaydettiğiniz bir mesaj çalabiliyor.",
        image: desktop("davetiva", "invite", "Örnek davetiye", "davetiva.com/i/elif-mert"),
      },
      {
        title: "Kına, nikah, düğün: hepsi bir arada",
        body: "Birden fazla etkinliği aynı davetiyede topluyorsunuz. Misafir hangisine katılacağını seçiyor, harita ve takvime ekleme tek dokunuşla.",
        image: desktop("davetiva", "ivory", "Klasik tasarımlı davetiye", "davetiva.com/i/elif-mert"),
      },
    ],
    mobile: [
      davetiva("m-invite", "Davetiyenin açılışı"),
      davetiva("m-program", "Etkinlik programı ve hikayeniz"),
      davetiva("m-rsvp", "Katılım formu"),
      davetiva("m-gift", "Hediye ve IBAN bölümü"),
    ],
    highlights: [
      {
        title: "Katılım formu ve canlı panel",
        body: "Misafir gelip gelmeyeceğini ve kaç kişi olacağını bildiriyor, dilerse bir not bırakıyor. Liste panelinizde anında güncelleniyor.",
      },
      {
        title: "Fotoğraf ve video galerisi",
        body: "Misafirler düğünde çektikleri fotoğrafları doğrudan size gönderebiliyor.",
      },
      {
        title: "Hediye ve IBAN bölümü",
        body: "İsterseniz hediye önerilerinizi ve banka bilgilerinizi ekleyin, istemezseniz tek tıkla gizleyin.",
      },
      {
        title: "Müzik ya da sesli mesaj",
        body: "Davetiye açıldığında arka planda şarkınız ya da kendi sesiniz.",
      },
      {
        title: "Harita ve takvim",
        body: "Misafir mekana yol tarifi almayı da etkinliği takvimine eklemeyi de tek dokunuşla hallediyor.",
      },
      {
        title: "Türkçe ve İngilizce",
        body: "Davetiye ve site iki dilde; yurt dışındaki misafirler de rahatça okuyor.",
      },
    ],
  },
  {
    slug: "alarmix",
    kind: "app",
    tagline: "Görevleri tamamlamadan susmayan, sizi gerçekten uyandıran alarm.",
    summary:
      "Erteleye erteleye geç kalanlara özel. AlarMix çaldığında kapatmak için önce bir görevi bitirmeniz gerekiyor: birkaç işlem çözmek, kart eşleştirmek ya da bir cümle yazmak. Görev bittiğinde artık uyanmış oluyorsunuz.",
    category: "Alarm uygulaması",
    platform: "iPhone",
    year: "2026",
    color: "#b390e3", // ikondaki lila
    heroPhones: [
      alarmix("tasks", "Uyanma görevleri ayarı"),
      alarmix("alarms", "Alarm listesi"),
      alarmix("math", "Matematik görevi"),
    ],
    stats: [
      { value: "5", label: "farklı uyanma görevi" },
      { value: "24", label: "alarm sesi" },
      { value: "11", label: "dilde kullanılabiliyor" },
      { value: "0", label: "görevi bitirmeden susturmanın yolu" },
    ],
    features: [
      {
        title: "Bütün alarmlarınız tek bakışta",
        body: "Hafta içi, hafta sonu ya da tek seferlik. Her alarmın hangi günlerde çalacağı ve hangi görevleri istediği listede görünüyor.",
        image: alarmix("alarms", "Alarm listesi"),
      },
      {
        title: "Görevi ve zorluğu siz seçin",
        body: "Matematik, hafıza, desen, yazma ya da fotoğraf. Soru sayısını, işlemleri ve süreyi ayarlıyorsunuz; uykunuz ne kadar ağırsa o kadar zor.",
        image: alarmix("tasks", "Görev ayarları"),
      },
      {
        title: "Çöz, sonra sustur",
        body: "Alarm çalarken birkaç işlem çözmeden ya da kartları eşleştirmeden susmuyor. Beyniniz çalıştığında uyku da kaçıyor.",
        image: alarmix("memory", "Hafıza oyunu görevi"),
      },
      {
        title: "Görevler bitti, gün başladı",
        body: "Tüm görevler tamamlandığında alarm duruyor. 10 saniyelik susturma ise sadece kısa bir nefes, kaçış yolu değil.",
        image: alarmix("stop", "Alarmı durdurma ekranı"),
      },
    ],
    highlights: [
      {
        title: "Beş çeşit görev",
        body: "Matematik, hafıza oyunu, desen, yazma ve fotoğraf görevi. Birkaçını aynı alarma ekleyebiliyorsunuz.",
      },
      {
        title: "24 farklı ses",
        body: "Kuş sesi ve yumuşak piyanodan sirene kadar; her alarma ayrı ses.",
      },
      {
        title: "Kilit ekranında",
        body: "Widget ve canlı etkinlik ile sıradaki alarm her an gözünüzün önünde.",
      },
      {
        title: "Uyanma istatistikleri",
        body: "Alarm çaldıktan sonra kaç dakikada kalktığınız; haftalık ortalamanız ve en hızlı gününüz.",
      },
      {
        title: "11 dil",
        body: "Türkçe, İngilizce, Almanca, Japonca, Korece ve daha fazlası.",
      },
      {
        title: "Koyu, göz yormayan tasarım",
        body: "Sabahın köründe gözünüzü almayan, sade bir arayüz.",
      },
    ],
  },
  {
    slug: "on-line",
    kind: "app",
    tagline: "Rüzgara karşı çizgide kalmaya çalıştığınız, tek dokunuşla oynanan arcade oyunu.",
    summary:
      "Kural basit: çizginin üzerinde kal. Ama rüzgar sizi itiyor, engeller yolu kesiyor ve her saniye biraz daha zorlaşıyor. Kısa molalarda oynamak için birebir ama bir başlayınca bırakması zor.",
    category: "Arcade oyun",
    platform: "iPhone ve Android",
    year: "2026",
    color: "#e05cf2", // neon pembe
    heroPhones: [
      online("wind", "Rüzgara karşı denge"),
      online("play", "Oyun ekranı"),
      online("bubbles", "Güçlendirme baloncukları"),
    ],
    stats: [
      { value: "1", label: "dokunuşla kontrol" },
      { value: "4+", label: "güçlendirme: kalkan, can, süre, ters" },
      { value: "∞", label: "bitmeyen, giderek zorlaşan oyun" },
      { value: "2", label: "platform: iOS ve Android" },
    ],
    features: [
      {
        title: "Rüzgar hiç durmuyor",
        body: "Rüzgar sizi sürekli çizginin dışına itiyor. Parmağınızla dengeyi tutuyor, çizgiden düştüğünüzde süre bitmeden geri dönmeye çalışıyorsunuz.",
        image: online("play", "Oyun ekranı"),
      },
      {
        title: "Baloncuklar işinize yarar",
        body: "Kalkan rüzgarı kesiyor, +2 çizgi dışında fazladan süre kazandırıyor, kalp de bir can daha veriyor. Doğru anda toplarsanız skor katlanıyor.",
        image: online("bubbles", "Güçlendirme baloncukları"),
      },
      {
        title: "Dikkat: ters baloncuk",
        body: "Engellerden uzak durun. Ters baloncuk kontrolleri tersine çeviriyor; sağa çektiğinizde sola gidiyorsunuz.",
        image: online("watch", "Engeller ve ters baloncuk"),
      },
    ],
    highlights: [
      {
        title: "Öğrenmesi kolay",
        body: "Tek parmak, tek kural. İlk oyunda ne yapacağınızı biliyorsunuz.",
      },
      {
        title: "Ustalaşması zor",
        body: "Hız ve rüzgar arttıkça her saniye yeni bir sınav.",
      },
      {
        title: "Kısa oturumlar",
        body: "Kuyrukta, otobüste, iki iş arasında; bir el oyun her zaman sığar.",
      },
      {
        title: "Neon, sade görünüm",
        body: "Dikkatinizi dağıtmayan, akıcı ve şık bir tasarım.",
      },
    ],
  },
  {
    slug: "vaktinde",
    kind: "app",
    tagline: "Diyanet'in resmî vakitleri, susturana kadar çalan ezan alarmı ve kıble pusulası bir arada.",
    summary:
      "Namaz vakitlerini sade ve zarif bir şekilde takip edin. Ana ekranda dönen canlı bir dünya, sıradaki vakte kalan süre ve günün gökyüzü; arkasında da Diyanet'in resmî vakitleri. Üstelik Kur'an-ı Kerim, imsakiye, kıble pusulası ve Apple Watch desteği de var.",
    category: "Namaz vakti ve ibadet",
    platform: "iPhone, Android, Apple Watch, CarPlay",
    year: "2026",
    color: "#9184cf", // ikondaki mor
    heroPhones: [
      vaktinde("quran", "Kur'an-ı Kerim"),
      vaktinde("home", "Ana ekran, gece"),
      vaktinde("globe", "Dünyada okunan ezanlar"),
    ],
    stats: [
      { value: "Diyanet", label: "resmî namaz vakitleri" },
      { value: "114", label: "sûre: Arapça, meal ve sesli" },
      { value: "3", label: "cihaz: iPhone, Watch, CarPlay" },
      { value: "2", label: "meal: Diyanet ve Elmalılı" },
    ],
    features: [
      {
        title: "Sıradaki vakit tek bakışta",
        body: "Kalan süre, günün altı vakti ve hicri tarih. Arka plandaki gökyüzü günün saatine göre değişiyor; sabah güneşi, gece ay ve yıldızlar.",
        image: vaktinde("home", "Ana ekran, gece"),
      },
      {
        title: "Dünyada şu an okunan ezanlar",
        body: "Dünyayı parmağınızla çevirin: parlayan noktalar şu anda ezanın okunduğu şehirler. Hangi vaktin nerede girdiği renklerle ayrılıyor.",
        image: vaktinde("globe", "Dünya küresi"),
      },
      {
        title: "Kur'an-ı Kerim yanınızda",
        body: "Osmanlı nesih hattıyla Arapça, Diyanet ya da Elmalılı Hamdi Yazır meali ve Kâbe imamlarından sesli tilavet.",
        image: vaktinde("quran", "Fatiha Suresi"),
      },
      {
        title: "Ayın tüm vakitleri",
        body: "İmsakiyede ayın bütün günlerinin vakitleri bir arada; bugünün satırı vurgulu.",
        image: vaktinde("imsakiye", "İmsakiye"),
      },
    ],
    highlights: [
      {
        title: "Susturana kadar çalan ezan alarmı",
        body: "Bildirim gelip geçmiyor; vakit girdiğinde siz susturana kadar ezan okunuyor.",
      },
      {
        title: "Kıble pusulası",
        body: "Bulunduğunuz yerden Kâbe'nin yönü hem pusulada hem haritada.",
      },
      {
        title: "Widget ve kilit ekranı",
        body: "Telefonun kilidini açmadan sıradaki vakte ne kadar kaldığını görün.",
      },
      {
        title: "Apple Watch ve CarPlay",
        body: "Vakitler bileğinizde ve araç ekranında da.",
      },
      {
        title: "Seyahatte kendiliğinden",
        body: "Şehir değiştirdiğinizde vakitler, alarmlar ve widget'lar uygulamayı açmadan güncelleniyor.",
      },
      {
        title: "İnternet olmasa da",
        body: "Diyanet'e ulaşılamazsa vakitler cihazda hesaplanıyor; hiçbir vakit kaçmıyor.",
      },
    ],
  },
  {
    slug: "oku",
    kind: "app",
    tagline: "Metni yapıştırın, kelimeler kırmızı odak harfiyle tek tek gelsin.",
    summary:
      "Okurken göz satır boyunca sürekli sıçrar, dikkat dağılınca da geri döner. Oku bu sıçramaları ortadan kaldırıyor: kelimeler ekranın tam ortasında tek tek akıyor, gözünüz yerinde kalıyor. Bir makaleyi, e-postayı ya da notu kopyalayıp tek dokunuşla okumaya başlıyorsunuz.",
    category: "Hızlı okuma uygulaması",
    platform: "Web · ana ekrana eklenebilir",
    year: "2026",
    color: "#ff453a", // kırmızı odak harfi
    heroPhones: [
      oku("library", "Okunan metinler"),
      oku("reader", "Okuyucu, kelime ekranda"),
      oku("paused", "Duraklatınca beliren metin"),
    ],
    stats: [
      { value: "1000", label: "kelime/dk'ya kadar hız" },
      { value: "1", label: "dokunuşla panodan okumaya" },
      { value: "Yok", label: "hesap, giriş ya da reklam" },
      { value: "Cihazda", label: "metinler sunucuya gitmiyor" },
    ],
    features: [
      {
        title: "Gözünüz yerinde dursun",
        body: "Her kelimenin bir harfi kırmızı: göz, kelimeyi en hızlı o noktadan tanıyor. Kırmızı harf hep aynı yerde durduğu için göz satırda gezinmiyor, kelimeler ona geliyor.",
        image: oku("welcome", "Oku'nun açılış ekranı"),
      },
      {
        title: "Kopyalayın, okuyun",
        body: "Okumak istediğiniz metni kopyalayın, Oku'yu açıp tek dokunuşla başlayın. Kaç kelime olduğu, ne kadar süreceği ve nerede kaldığınız listede.",
        image: oku("library", "Okunan metinler"),
      },
      {
        title: "Durunca metin karşınızda",
        body: "Ekrana dokununca okuma duruyor ve metnin kendisi beliriyor. Kaçırdığınız bir yer varsa o kelimeye dokunup oradan devam ediyorsunuz.",
        image: oku("paused", "Duraklatınca beliren metin"),
      },
      {
        title: "Hızı siz belirleyin",
        body: "Dakikada 100 ile 1000 kelime arası. Yazı boyutu, kırmızı harfin yeri ve noktalamada duraksama da aynı ekranda.",
        image: oku("settings", "Ayarlar"),
      },
    ],
    highlights: [
      {
        title: "Noktalamada nefes",
        body: "Virgülde kısa, cümle sonunda biraz daha uzun bir duraksama. Metin bir solukta geçmiyor, okunur gibi akıyor.",
      },
      {
        title: "Sayılar acele etmez",
        body: "Rakamlar, tarihler, parantez ve tırnak içleri ekranda biraz daha uzun kalıyor; hız artsa da gözden kaçmıyor.",
      },
      {
        title: "Kaldığınız yerden",
        body: "Okumayı yarıda bırakın; metni yeniden açtığınızda kaldığınız kelimeden devam ediyor.",
      },
      {
        title: "Cümle cümle gezinme",
        body: "Bir önceki kelimeye ya da cümleye tek dokunuşla dönün. Bilgisayarda ok tuşları ve boşluk tuşu da çalışıyor.",
      },
      {
        title: "Ana ekranda, internetsiz de",
        body: "Telefonunuzun ana ekranına uygulama gibi ekleniyor. Bir kez açtıktan sonra internet olmadan da çalışıyor.",
      },
      {
        title: "Metinler sizde kalıyor",
        body: "Hesap da giriş de yok. Yapıştırdığınız her şey yalnızca kendi cihazınızda saklanıyor.",
      },
    ],
  },
];

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug) ?? null;
}
