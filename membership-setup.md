# Carmezat — gerçek üyelik entegrasyonu (hazırlık)
Mevcut üretim sitesi statik ve örnek ilanlar tarayıcı belleğinde. Bu dal ayrı geliştirme içindir. **Gerçek kayıt kapalıdır.** Onay olmadan üretim ortamına birleştirmeyin, anahtarı veya kullanıcı verisini repoya koymayın.

## 30.12.2026 — Geliştirme altyapısı
- Vercel Native üzerinden Supabase Free Plan, Frankfurt bölgesinde `carmezat-membership-dev` oluşturuldu; `carmezat-h4x8` projesine yalnız Preview ortamında Sensitive değişkenlerle bağlandı.
- 001 üyelik şeması uygulandı. İki yapay üyeyle test transaction içinde kişisel profil izolasyonu, kayıt/audit erişim kontrolleri ve sözleşme kaydı doğrulandı; ROLLBACK sonrası profil, kabul ve etkin politika satır sayıları sıfır.
- Supabase site URL ve tek izinli callback test dalının kalıcı HTTPS adresine ayarlandı. `CM_SITE_ORIGIN` Vercel'de yalnız `membership-integration` dalına tanımlandı.
- Gerçek yeni kayıtlar Supabase Auth ayarlarında kapalı. Google, Apple ve telefon doğrulaması henüz aktif değil. Gerçek müşteri verisi alınmıyor.
- Vercel Native `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` adları da destekleniyor; gizli anahtarlar kullanılmıyor.

## Gereken bağlantılar
1. Carmezat adına Supabase projesi (önce geliştirme); maliyet ve veri saklama/aktarım bölgeleri onaylanmalı. `supabase/001_memberships.sql` göçünü geliştirmede uygula, RLS kontrollerini iki ayrı hesapla doğrula. İncelenmiş gerçek üye sözleşmesi ve KVKK metninin sürümlerini `cm_membership_policy` tablosuna ekle.
2. Google Cloud OAuth web uygulaması: Carmezat markası, doğrulanmış alan, Supabase callback URL; Google istemci bilgileri yalnızca Supabase güvenli sağlayıcı ayarlarında.
3. Apple Developer: web Sign in with Apple Services ID, doğrulanmış alan, callback URL ve Apple sağlayıcı ayarları. Apple gizli anahtarları repoya veya sohbete yazma. Apple'ın gizli e-posta adresi ve SMS kimliği farklı olabilir; hesaplar yalnızca kullanıcının doğrulanmış oturumundan güvenli kimlik bağlantısı ile birleştirilmelidir, asla isim/adres benzerliğiyle.
4. SMS: Supabase'in desteklediği SMS sağlayıcısı (fiyatı ve Türkiye gönderim koşulları önce onaylanmalı); telefon OTP, kota, hız sınırlaması. E-posta OTP açılacaksa özel SMTP ve OTP şablonu (`{{ .Token }}`), doğrulanmış gönderici; üretim adreslerine teslimi test et.
5. EİDS: Ticaret Bakanlığı resmî platform entegrasyonu/erişim yetkisi. Kimlik doğrulama ve ilandaki araç için pazarlama yetkisi ayrı kontrollerdir. Kullanıcı e-Devlet parolası Carmezat tarafından toplanmaz. Resmî servis sonucu olmadan doğrulanmış durum üretilmez.
6. Veri sorumlusu unvanı, tebligat ve KVKK başvuru kanalı, işleme ve saklama amaçları, sağlayıcılar/ülkeler, aktarım mekanizması ve yasal metinler kesinleşmeden gerçek üyelik açma.

## Vercel çevre değişkenleri
- CM_MEMBERSHIP_ENABLED=false (varsayılan; tüm kontroller bitince aç)
- CM_SITE_ORIGIN=https://www.carmezat.com (geliştirme için onaylı ayrı HTTPS alanı)
- CM_SUPABASE_URL=https://<project>.supabase.co (Vercel Native tarafından eklenen SUPABASE_URL da kabul edilir)
- CM_SUPABASE_PUBLISHABLE_KEY=sb_publishable_... (Vercel Native tarafından eklenen SUPABASE_PUBLISHABLE_KEY da kabul edilir; service role/secret KULLANMA)
- CM_TERMS_URL, CM_KVKK_URL: aynı alan adındaki **onaylı**, erişilebilir gerçek metinler.
- CM_TERMS_VERSION, CM_KVKK_VERSION: yayımlanmış metin sürümleri, veritabanındaki politika ile aynı olmalı.
- CM_AUTH_GOOGLE, CM_AUTH_APPLE, CM_AUTH_SMS, CM_AUTH_EMAIL: sağlayıcı ayarları ve testleri başarılı oldukça ayrı ayrı true.
- Supabase Auth izinli callback: CM_SITE_ORIGIN/api/membership?callback=1, wildcard kullanma. Oluşan oturum sadece HttpOnly/Secure/SameSite cookie içinde.

## Yayın öncesi
- Gerçek Google ve Apple callback, PKCE, SMS/e-posta yeni kayıt ve giriş, OTP yeniden kullanım, yanlış kod, kota, çıkış, oturum yenileme, iki ayrı hesap ile veri izolasyonu, eski/yeni sözleşme versiyonu testi.
- Cookie, CSRF, CORS, rate-limit, CAPTCHA/anti-abuse kontrollerini geliştirip güvenlik incelemesi yap. Supabase auth limitleri tek başına yeterli olmayabilir.
- Kullanıcıya ait ilan, fotoğraf, teklif ve favorileri auth.uid bağlı kalıcı veritabanı ve özel medya depolamasına taşı; doğrulama ve teklifler sunucuda atomik işlenmeli. Mevcut örnek ilan API'sini gerçek kullanıcı hesabına bağlamayın. Bu dal yalnızca üyelik katmanını hazırlar, gerçek ihale/piyasa/EİDS katmanını açmaz.
- Kullanıcı hesabı birleştirme, hesap silme/veri talebi, telefon değişimi, cihaz oturumu yönetimi ve EİDS entegrasyon testlerini tamamla.
