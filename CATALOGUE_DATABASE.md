# Carmezat kalıcı araç kataloğu — geliştirme dalı

Üretim HTML kataloğuna 22 kaynakla doğrulanmış VW/Toyota kombinasyonu eklenmiştir.
Geliştirme dalı, aynı 347 mevcut satırı bağımsız PostgreSQL tablosuna taşıyacak şekilde hazırlanmıştır.
310 önceki satır yeniden tek tek doğrulanmadığı için legacy, 37 satır verified olarak saklanır.
BMW vb. eski satırlar ancak kaynakla doğrulanarak düzeltilecektir. Tam katalog henüz değildir.

## Uygulama sırası (yalnız mevcut carmezat-membership-dev, Free)
1. Supabase SQL Editor, proje adını kontrol et. `supabase/002_vehicle_catalogue.sql` dosyasını çalıştır.
2. Depo kökünden `node scripts/catalogue-to-sql.mjs seed ./catalogue-pilot.sql` ile güncel pilot SQL oluştur ve yalnızca yönetici SQL Editor ile çalıştır.
3. `supabase/004_catalogue_checks.sql` ile sayıları, exact seçim, yanlış seçim ve anon erişim sınırlarını denetle.
4. Vercel Preview dalında `/api/catalogue?brand=Volkswagen&year=2025` gibi bir isteği doğrula. Production'da uç devre dışıdır; yayınlanan ilan akışı halen HTML kataloğunu kullanır.
5. Bir sonraki adım kullanıcı arayüzü + sunucu taraflı ilan/değerleme doğrulamasının birlikte geçişi. Eski HTML katalog pilot fallback olarak kalır; geniş veri seti indirilmeyecek.

## SQL ve erişim
- cm_catalogue şeması API'ye açık değildir. RLS açık, anon ve authenticated rolleri tabloyu okuyamaz/yazamaz.
- Sadece belirli seçim zinciri için salt okunur RPC: marka → model yılı → model → yakıt → motor → şanzıman → paket → tek araç.
- API yalnız Vercel Preview ve mevcut publishable key ile sorgular; gizli anahtar yok. Tam veri dosyası sunulmaz. Public RPC'nin girdileri üzerinden seçenekler listelenebilir; ileride lisanslı veri için erişim/kota/lisans ayrıca incelenir.
- Üyelik ve gerçek müşterilerin verileri değişmez. Yeni üyelik açılmaz.
- Yönetici aktarımı işlemseldir: çakışan teknik bilgiler işlemi iptal eder. Özel dosya ve sözleşmeleri repoya koyma.
- Ücretsiz üretici kaynaklarından doğrulanan küçük yeni kayıtların eklenmesi için `catalogue.mjs import`, veritabanı aktarımı için `catalogue-to-sql.mjs import <input.json> <output.sql>`. Yeni satırları eklemeden önce kaynak ve marka/model yılı/teknik uygunluğu doğrula. Sözleşmesiz ücretli veri aktarma.
- Harici hizmet satın alınmadı. 2027-01-01 itibarıyla ücretsiz üretici belgelerine dayalı kademeli katalog geliştirme seçildi.

## Katalog genişletme paketi (2024/2025)
`catalogue/2025-tr-expansion.json` dosyasında 96 yeni kaynak doğrulamalı satır.
`005_verified_expansion_2025.sql` pilot 347 satır üzerine güvenli ekleme yapar;
`006_expansion_checks.sql` 443 satırı ve seçim/gizlilik kontrollerini doğrular.
Ayrıntılar `catalogue/2025-tr-expansion.md` belgesinde. 004 yalnızca ilk pilot aktarımı kontrol eder.

## 02.01.2027 doğrulanmış genişletme
`catalogue/2024-2026-tr-expansion.json`: 107 yeni kombinasyon ve mevcut
9 legacy satırın yalnızca kaynak/doğrulama meta verisinin güncellenmesi.
`node scripts/verified-batch.mjs` denetim; `--write` HTML ve 007 SQL üretir.
`supabase/007_verified_catalogue_batch.sql` atomik aktarım; herhangi bir
teknik çakışma, eksik doğrulama hedefi veya pasif kayıt tüm işlemi iptal eder.
`supabase/008_catalogue_batch_checks.sql`: 550 toplam, 249 verified ve 301 legacy;
seçim zinciri ve erişim kontrolleri. Yalnız geliştirme veritabanı için.
`node --test scripts/*.test.*` ile regresyon kontrolleri.
