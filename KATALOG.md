# Carmezat araç kataloğu — veri şeması 1

Türkiye pazarına özel otomobil kataloğu, `index.html` içindeki
`CM_CATALOGUE_DATA_START` / `CM_CATALOGUE_DATA_END` işaretleri arasında tutulur.
Bir kayıt **tek bir model yılına** ve mevcut seçim akışındaki tek bir kombinasyona
karşılık gelir. Otomatik yıl aralığı çoğaltma artık kullanılmaz.

## Kapsam (02.01.2027)

- 443 farklı seçilebilir kombinasyon; 33 marka, 63 marka/model çifti.
- 301 eski pilot kayıt işlevsel alanları değişmeden korunuyor. `legacy` olarak
  işaretlendiler: her satırın model yılı ve teknik bilgisi yeniden doğrulanmamıştır.
  Önceki verinin geçmişi: commit 99c05477d5f20e9065cea93f7c1e4916208ebefd.
- 142 kaynakla doğrulanan kayıt: önceki 67 kayıt (37 ilk doğrulama ve 30 VW eklemesi) ile yeni 75 doğrulama; eski 37 kayıt ( 2024 Megane Sedan (7), 2025 Golf (5), 2024 C-HR (3), 2025 Polo (4), 2025 T-Cross (4), 2025 T-Roc (3), 2024 Corolla Cross (5), 2024 Yaris Cross (4), 2024 Yaris (2)) ve 30 Volkswagen 2025 model yılı kaydı (Taigo 6, Tiguan 5, Tayron 6, Passat 7, Golf GTI 1, Golf R 1, Touareg 2, ID.4 1, ID.7 1).
  Son 75 doğrulama: Fiat Egea / Egea Cross (29), Renault (30) ve Hyundai (16). Bunların 66'sı yeni, 9'u eski Fiat satırlarının teknik alanlarına dokunulmadan doğrulanmasıdır.
  Her kayıtta Türkiye'ye ait model yılı fiyat listesi ve teknik doküman adresleri
  bulunur. `verified` işareti yapı denetimini ve editörün kaynak kontrolünü ifade
  eder; otomatik dış doğruluk garantisi değildir.
- Halen kapsamlı Türkiye kataloğu değildir. Eksik kombinasyonlar türetilmez.
  DSG ve EDC gibi otomatik sürüş sağlayan şanzımanlar mevcut UI uyumu için
  Otomatik kategorisine dahildir. eTSI mild hybrid, Hibrit olarak sınıflandırılır.
- Kasa türü aynı seçim zincirinde çakışırsa otomatik birleştirme yapılmaz:
  kasa seçimi eklenmeden o kombinasyonların ayrıştırılması mümkün değildir.

## Yetkili veri aktarımı

Node.js (18+) ile, depo kökünde:

```bash
node scripts/catalogue.mjs audit
node --test scripts/catalogue.test.mjs
node scripts/catalogue.mjs export ./carmezat-katalog-yedek.json
node scripts/catalogue.mjs import ./yeni-veriler.json
node scripts/catalogue.mjs import ./yeni-veriler.json --write
node --test scripts/catalogue.test.mjs
```

İçe aktarma varsayılan olarak yalnızca denetim yapar; `--write` açıkça verilirse
yeni benzersiz kayıtları ekler. Var olan kombinasyonun teknik değerlerinde
çakışma varsa hiçbir kayıt yazılmaz. Yanlış tarih, boş alan, bilinmeyen marka,
eksik kaynak ve geçersiz teknik değerler reddedilir. Dışa aktarım mevcut dosyayı
ezmez. Eski kayıtlardaki düzeltmeler kaynak kontrolüyle, ayrı bir değişiklik
olarak yapılmalıdır (kasıtlı olarak otomatik üzerine yazma yapılmaz).

JSON üst düzeyi: `{"schemaVersion":1,"market":"TR","vehicles":[...]}`.
Kayıt alanları: brand, year, model, fuel, engine, trans, pack, cc, hp, body,
drive, sourceStatus, sources. year dört haneli model yılı (metin); cc tam sayı
veya elektriklide null; hp tam sayı; sources https kaynak URL listesi.

Kaynak adresi varlığı veri lisansı yerine geçmez. Yeni kayıtlar yalnızca
Türkiye pazarında tam eşleşmesi doğrulanmış ve Carmezat'ın kullanım/yayın hakkı
olan verilerden oluşturulmalıdır. Araç seçimi sırasında HTML istemciye
gönderildiği için lisanslı toplu verinin ham dosyası, sözleşme veya özel erişim
anahtarları buraya konmamalıdır. Tam katalog için kalıcı sunucu veritabanı,
sunucu tarafında filtreleme ve lisansın izin verdiği yedekleme/taşınabilirlik
tasarlanacak; bu dosya biçimi taşıma için başlangıç noktasıdır.

01.01.2027 ekleme: Volkswagen için 11.03.2025 model yılı fiyat listesi ve üretici teknik katalogları; Toyota için 01.02.2025 yayın tarihli 2024 model yılı fiyat listesi ve Toyota teknik dokümanları kullanıldı. Ücretli servis/otomatik tahmin yok. T-Cross 85 kW güç değeri, 2025 fiyat listesindeki 116 PS adıyla saklandı.

02.01.2027 ekleme: 24.07.2025 tarihli Doğuş Oto 2025 model yılı listesinde kalan 30 kombinasyon, üretici teknik belgeleri ve model sayfalarıyla karşılaştırılarak eklendi. Golf GTI ve Golf R fiyat listesindeki ayrı model adlarıyla saklandı; Tayron'un 7 koltuklu opsiyonu paket adında parantezle ayrıldı. Passat 2025 kasa tipi Station Wagon; ID.7 üreticinin Türkiye etiketine göre Sedan. Elektrikli modellerde motor hacmi null; motor adında kW, PS ve net batarya kapasitesi yer alır. Polo, T-Cross ve T-Roc kayıtlarının 11.03.2025 tarihli artık açılmayan kaynak bağlantıları, aynı kombinasyonları doğrulayan 24.07.2025 tarihli listeyle değiştirildi. Diğer pilot kayıtlar henüz yeniden doğrulanmadı.

02.01.2027 ikinci ekleme: Fiat Nisan 2025 satış listesinde açıkça belirtilen 2024/2025 Egea sedan ve Cross (20 yeni, 9 doğrulanan eski); Renault 05.03.2025 ve Temmuz 2025 MAİS listeleri, teknik broşürler ve Aralık 2025 emisyon tablosu (30 yeni); Hyundai 01.12.2026 yetkili bayi listesi, üretici broşürleri ve emisyon etiketleri (16 yeni). Renault Megane Sedan 2025 1.3 TCe için üreticinin Aralık 2025 emisyon tablosundaki 1333 cc kullanıldı; 2024 kaydı kendi dönem belgesindeki 1332 cc olarak korunur. Fiat GSR ve Traction+ ile Hyundai GSR2C & E-Call ibareleri bu listelerdeki standart özellikleri gösterdiğinden ayrı donanım satırı türetilmedi. Opsiyon paketleri, tüm tarihi varyantlar ve diğer eski pilot kayıtlar henüz eksiksiz doğrulanmadı. 2025 Clio eski Joy/Icon satırları doğrulanmış olarak işaretlenmedi; eski ilan uyumu için ayrı doğrulama aşamasına bırakıldı.
