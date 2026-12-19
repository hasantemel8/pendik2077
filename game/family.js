// HASTA YAKINI / HASTA İLETİŞİMİ: kötü haber verme (SPIKES), onam, tedavi reddi, taburculuk konuşması.
// Her konuşma tek kararlık bir kart: dört yaklaşım, biri doğru; açıklamasıyla.
export const FAMILY = {
  kotu: [
    { q: (y) => `${y} koridorda sizi bekliyor. Hasta yoğun bakıma alınıyor, durumu ağır. Konuşmaya nasıl başlarsın?`,
      o: ['Koridorda ayakta, kısaca: "Durumu kötü, yoğun bakıma aldık."', 'Sakin bir odada oturarak; önce ne bildiklerini sorar, "Size zor bir haber vermem gerekiyor" diye uyarır, açık ve tıbbi jargon olmadan anlatırım', 'Her şeyin yolunda olduğunu söyleyip umut veririm', 'Konuşmayı asistana bırakırım'],
      c: 1, f: 'SPIKES: uygun ortam (Setting), ne bildiğini sor (Perception), ne kadar bilmek istediğini anla (Invitation), uyarı cümlesiyle açık bilgi (Knowledge), duyguya empatiyle yanıt (Emotion), plan ve özet (Strategy).' },
    { q: (y) => `Kötü haberi verdin; ${y} ağlamaya başladı ve "Neden daha önce fark etmediniz?" diye bağırıyor. Ne yaparsın?`,
      o: ['Savunmaya geçip suçun başkalarında olduğunu anlatırım', 'Bir süre sessiz kalıp duyguyu tanırım: "Çok korktuğunuzu görüyorum." Sonra sorularını yanıtlar, sonraki adımları ve ne zaman yeniden bilgi vereceğimi söylerim', 'Güvenliği çağırırım', 'Odadan çıkarım, sakinleşince gelirim'],
      c: 1, f: 'Öfke çoğu zaman korkunun ifadesidir. Duyguyu adlandırmak ve sessiz kalabilmek (empatik yanıt) gerginliği azaltır; savunma ya da tartışma tırmandırır. Şiddet varsa güvenlik ayrı bir konudur.' },
  ],
  onam: [
    { q: (y) => `Hasta acil ameliyata gidecek. Bilinci açık ve kararlarını verebiliyor; ${y} "Ben imzalarım, ona söylemeyin, korkar" diyor. Onamı kim verir?`,
      o: ['Yakın imzalar, hastaya söylenmez', 'Karar verme kapasitesi olan erişkin hastanın kendisi; ameliyatın amacı, riskleri, faydası ve alternatifleri anlaşılır dille anlatılır, soruları yanıtlanır', 'Hekim tek başına karar verir, onam gerekmez', 'Hastane müdürü imzalar'],
      c: 1, f: 'Aydınlatılmış onam kapasitesi olan hastanın hakkıdır; yakın ancak hasta istemezse ya da kapasite yoksa yasal temsilci olarak devreye girer. Gerçek hayatı tehdit eden acil durumda onamsız müdahale istisnadır.' },
    { q: () => 'Hasta entübe, bilinci kapalı; hayatı tehdit eden kanama var, ameliyat dakikalar içinde gerekli. Yakını ulaşılamıyor. Ne yaparsın?',
      o: ['Yakını gelene kadar ameliyatı ertelerim', 'Acil durum istisnası: hayatı kurtarmak için gereken girişim onam beklenmeden yapılır; durum ve gerekçe dosyaya kaydedilir, yakına ilk fırsatta bilgi verilir', 'Polisten izin isterim', 'Hasta uyanınca sorarım'],
      c: 1, f: 'Gecikmenin ölüm ya da ağır zarar doğuracağı durumda varsayılan onamla girişim yapılır. Belgeleme ve en kısa sürede bilgilendirme esastır.' },
  ],
  red: [
    { q: () => 'Hasta tedaviyi reddediyor, "Evime gidiyorum" diyor. Ciddi bir tablo var. İlk adım?',
      o: ['Kapıyı kilitleyip zorla tedavi ederim', 'Karar verme kapasitesini değerlendiririm: durumu anlıyor mu, riskleri kavrıyor mu, gerekçe sunabiliyor mu? Riskleri açıkça anlatır, kaygısını sorar, uygun alternatif sunarım', 'Hemen taburcu kâğıdını imzalatırım, bana ne', 'Psikiyatri yatırsın derim'],
      c: 1, f: 'Kapasitesi olan erişkin, hayati olsa bile tedaviyi reddedebilir. Önce kapasite değerlendirilir, sonra korkunun ya da yanlış bilginin giderilmesi denenir; çoğu ret konuşarak çözülür.' },
    { q: () => 'Kapasitesi tam, riskleri anlattın; hasta yine de ayrılmak istiyor. Ne yaparsın?',
      o: ['Kızıp bir daha gelmemesini söylerim', 'Kendi isteğiyle ayrılma (tıbbi öneriye rağmen) formunu imzalatır, verilen bilgiyi kayda geçer, reçete ve uyarı işaretlerini verir, "Fikrini değiştirirsen her zaman dönebilirsin" derim', 'Güvenlikle durdururum', 'Hiç kayıt tutmadan bırakırım'],
      c: 1, f: 'Ayrılmaya karar veren hastayla bağ koparılmaz: ayrıntılı belge, alınabilecek en iyi tedavi (ör. reçete), dönüş için açık kapı ve uyarı işaretleri. Bu hem hasta güvenliği hem hukuki açıdan doğrudur.' },
  ],
  tabur: [
    { q: (y) => `Hasta taburcu oluyor; ${y} yanında. Taburculuk konuşmasında en önemli öğe?`,
      o: ['"Geçmiş olsun" deyip kâğıdı vermek', 'Tanıyı ve tedaviyi sade dille anlatmak, ilaçları dozuyla tekrar ettirmek (geri anlatma), acile hemen dönmeyi gerektiren uyarı işaretlerini ve kontrol tarihini söylemek', 'Yalnız reçete yazmak', 'İnternetten okumalarını söylemek'],
      c: 1, f: 'Güvenlik ağı (safety-netting): hangi belirtide geri dönüleceği açıkça söylenir. Geri anlatma (teach-back) anlaşıldığını doğrular; taburculuk sonrası geri dönüşleri ve hataları azaltır.' },
    { q: () => 'Hasta yaşlı, beş farklı ilaç kullanıyor; bugün yeni bir ilaç başladın. Taburculukta ne yaparsın?',
      o: ['Yeni ilacı ekleyip gönderirim', 'İlaç uzlaşısı yaparım: etkileşim ve gereksiz ilaçları gözden geçirir, yazılı ve basit bir ilaç listesi veririm; aile hekimine not eklerim', 'Tüm ilaçlarını keserim', 'Eczacıya sorsun derim'],
      c: 1, f: 'Çoklu ilaç kullanan yaşlıda taburculuk ilaç hatalarının en sık olduğu andır. İlaç uzlaşısı, yazılı liste ve birinci basamakla iletişim düşmeleri ve yeniden başvuruları azaltır.' },
  ],
};

export function relOf(c) {
  const m = /\((eşi|annesi|babası|kızı|oğlu|kardeşi|torunu|komşusu)\)/.exec(c.quote || '');
  return m ? `Hastanın ${m[1]}` : 'Hasta yakını';
}
