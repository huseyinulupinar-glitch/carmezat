# Türkiye araç kataloğu — 2024/2025 ekleme paketi

**96 yeni, kaynakları kontrol edilmiş benzersiz motor/şanzıman/donanım kombinasyonu.**
Volkswagen 20, Renault 34, Dacia 4, Skoda 38. 347 pilot kaydı değiştirilmeden toplam 443 kayıt, 33 marka, 68 marka/model çifti; doğrulanmış 133, eski (tek tek yeniden doğrulanmamış) 310.

- Doğuş Otomotiv 17 Nisan 2025 VW Türkiye model yılı listesi + VW teknik sayfaları / yetkili satıcıda yayımlanan VW broşürleri.
- MAİS Mart ve Temmuz 2025 Türkiye listeleri + Renault 2024/2025 teknik broşürleri ve Aralık 2025 emisyon dokümanı. 2024 ve 2025 yılları ayrı ayrı teyit edildi.
- Dacia 2025 model yılı Türkiye fiyat listesi ve üretici teknik broşürleri.
- Yüce Auto 1 Haziran 2025 model yılı listesi + Škoda Türkiye ve üreticinin teknik belgeleri.
- Veri kaynağı adresleri her kayıt ile taşınır. Fiyatlar, görseller ve tanıtım metinleri aktarılmamıştır.
- Üreticinin PS/hp olarak belirttiği nominal güç kullanıldı; mild/plug-in ve full hybrid, Hibrit; DSG/EDC/CVT, Otomatik. Tayron 7 koltuklu opsiyonu paket olarak çoğaltılmadı (koltuk sayısı mevcut şemada ayrı alan değildir). Türkiye resmi Škoda sitesinde Octavia/Superb sedan sınıfındadır; Combi ayrı model.
- Mevcut eski katalogda kaynakla yeniden doğrulanması gereken kayıtlar bulunuyor (ör. 2025 Clio eski motor/paket adları); bu pakette tahminle silme veya değiştirme yapılmadı.
- SQL: `supabase/005_verified_expansion_2025.sql` tek işlemdir; mevcut teknik özelliklerle çakışma işlemi iptal eder. `006_expansion_checks.sql` salt okunur sonuç kontrolüdür.
- Yalnızca geliştirme veritabanı ve önizleme dalı hedeflenir. Canlı sürüme geçiş ayrı adımdır.
