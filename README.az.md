# Shorts Blocker

[English](README.md) | **Azərbaycanca**

Qısa videoları, lent videolarını və hekayələri bloklayan Chrome əlavəsi. O, bu saytlarda keçirdiyin vaxtı da sayır. Sən sürüşdürməyə davam etsən, qəsdən sənə mane olur.

Bu, söndürməyi və sürüşdürməyi çətinləşdirən maneədir, kilid deyil. Söndürmək qəsdən yavaşdır, amma hər kəs əlavəni istənilən vaxt `chrome://extensions` səhifəsində söndürə və ya silə bilər.

## Nəyi bloklayır
- **YouTube:** yalnız Shorts. Ana səhifədə, axtarışda və videoların yanında gizlədilir, Shorts menyu keçidi hər yerdə gizlədilir, Shorts səhifələri isə bloklanır. YouTube-da başqa heç nəyə toxunulmur.
- **Instagram:** videolar, Reels və Stories.
- **Facebook:** videolar, Reels, Watch və Stories.
- **LinkedIn:** videolar.
- **X:** videolar.

Bloklanmış səhifədə "Bloklanıb" yazısı görünür. Lentdə bloklanmış videonun yerində kiçik "Video bloklanıb" qutusu olur. Postun mətni görünməyə davam edir.

Şəxsi mesajlardakı videolara baxmaq mümkündür.

Adi YouTube videoları bloklanmır. YouTube-da vaxt sayılmır, pəncərə açılmır və səhifə effektləri işləmir.

## Hər dəqiqədən sonra xatırlatma
Əlavə Instagram, Facebook, LinkedIn və X saytlarında keçirdiyin vaxtı sayır. Yalnız tab görünəndə və aktiv olanda sayır. Gün üçün bir ümumi say var və bu dörd sayt üçün eynidir. Say gecə yarısı (yerli vaxtla) yenidən başlayır.

Hər sayılan dəqiqədən sonra pəncərə açılır. Orada bunlar var:
- bu günün ümumi vaxtı,
- qısa təsadüfi mesaj,
- üç seçim: **Çıx** (tabı bağlayır), **Bağla** (pəncərəni bağlayır) və **3 dəqiqə qazan**.

Yazı yazırsansa, pəncərə sən dayanana qədər gözləyir. Yazdığın mətni heç vaxt silmir və örtmür.

Söndürülmüş sayt üçün ("Söndürmək qəsdən yavaşdır" bölməsinə bax) vaxt sayılmır və pəncərə açılmır.

## Sorğu
**3 dəqiqə qazan** düyməsi sorğunu açır.
- Sorğuda 5 təsadüfi sual var, bir-bir verilir.
- Hər sualda 5 saniyə gözləməlisən.
- Bəzi suallarda cavabı yazmaq lazımdır, bəzilərində cümləni köçürmək, bəzilərində isə variant seçmək.
- Cavabların heç vaxt saxlanmır və göndərilmir.
- Sorğunu tez bağlasan, heç nə qazanmırsan.

Sorğunu bitirsən, 3 sakit dəqiqə qazanırsan. Bu dəqiqələrdə pəncərə də, səhifə effektləri də olmur. Video bloklama davam edir. Vaxt yenə də günün ümumi sayına daxil olur.

Bunu gündə 3 dəfə edə bilərsən. Yəni ən çox 9 sakit dəqiqə.

## Səhifə effektləri (quraşdırmadan əvvəl oxu)
Sən sürüşdürməyə davam edəndə bu əlavə Instagram, Facebook, LinkedIn və X saytlarının lentini qəsdən qarışdırır. Əsas ideya budur. Bu, narahat etmək üçündür. Eyni zamanda təhlükəsizdir və geri qaytarıla bilər.

**Effektlər nə vaxt başlayır**
- Pəncərəni bağlayanda bir təsadüfi effekt başlayır. Növbəti dəfə bağlayanda onu başqası əvəz edir.
- Bir gündə 10 dəqiqədən sonra (dörd sayt birlikdə) iki effekt eyni vaxtda işləyir. Bundan sonra hər əlavə 5 dəqiqəyə bir effekt də artır, ən çox dörd.

**Effektlər**
- **rotate:** şəkillər sabit təsadüfi bucaq altında dönür.
- **shuffle:** lentdəki postlar ekranda yerini dəyişir (yalnız görünüş dəyişir).
- **vanish:** postlar bir-bir yoxa çıxır. Yerləri boş qalır.
- **scroll-lock:** sürüşdürmə hər dəfə 10 saniyəlik bağlanır. Kiçik bir qeyd bunu bildirir.
- **grayscale:** şəkillər boz olur.
- **blur:** şəkillər üzərinə siçanı gətirənə və ya fokuslayana qədər bulanıq olur.
- **shrink:** lentdəki postlar kiçilir.
- **cover:** şəkillərin üstü "İşə qayıt" yazısı ilə örtülür.

**Təhlükəsizlik**
- Effektlər yalnız CSS ilə işləyir. Əlavə saytın elementlərini nə yerindən tərpədir, nə də silir.
- Effektlər yalnız lentə toxunur. Mesajlara, parametrlər, giriş və ödəniş səhifələrinə, mətn sahələrinə və açıq dialoqlara toxunmur.
- Yazı yazanda effektlər fasilə verir. Yarımçıq postların və şərhlərin itmir.
- Yanıb-sönmə və fasiləsiz hərəkət yoxdur. Sistemdə hərəkətin azaldılması seçilibsə, animasiyalar söndürülür.
- Effektlər sakit dəqiqələrdə və gündəlik sıfırlanmada dayanır.

**Effektləri necə söndürmək olar**
- Bu, qəsdən yavaşdır. Növbəti bölməyə bax.

## Söndürmək qəsdən yavaşdır
Əlavə hər şeyi söndürməyi çətinləşdirir. Bu, ideyanın bir hissəsidir. Bu, beş saytın hər birinə və "Səhifəni qarışdır" (effektlər) bölməsinə aiddir.

- Alətlər panelindəki menyu yalnız vəziyyəti göstərir. Orada söndürmə düyməsi yoxdur.
- Nəyisə söndürmək üçün **Parametrlər** bölməsini aç və **Söndür…** düyməsini seç.
- Sonra 5 suala cavab verirsən. Hər birində 10 saniyə gözləyirsən.
- Sonra 10 dəqiqə gözləyirsən.
- Sonra qayıdıb 10 dəqiqə ərzində təsdiqləyirsən.
- Bundan sonra 1 saat söndürülmüş qalır. Sonra özü yenidən aktiv olur.
- Eyni anda yalnız bir istək işləyə bilər.
- Yenidən yandırmaq və istəyi ləğv etmək bir kliklə olur.

Suallar arasında Parametrlər səhifəsini bağlasan və ya yeniləsən, hər şey yenidən başlayır. Heç nə özü-özünə söndürülmür.

Əlavəni istənilən vaxt `chrome://extensions` səhifəsində söndürə və ya silə bilərsən. Əlavə buna mane ola bilməz və cəhd də etmir.

1.0.0 versiyasında söndürdüyün hər şey yenidən aktiv olur.

## Dillər
Əlavə ingilis və azərbaycan dillərində işləyir. İlk istifadədə brauzerinin dilinə uyğun olur. Seçmək üçün alətlər panelindəki menyuda və ya Parametrlərdə **EN | AZ** düyməsindən istifadə et. Sənin seçimin üstünlük təşkil edir. Seçim menyuya, Parametrlərə, xatırlatmaya, suallara, "Bloklanıb" səhifəsinə və effektlərə şamil olunur. Azərbaycan dilində cümləni köçürəndə adi latın hərfləri də qəbul olunur (məsələn, ə əvəzinə e).

Bu faylın ingilis variantı: [README.md](README.md).

## GitHub-dan quraşdırma
1. Faylları bu repozitoriyadan götür. Bunun üçün:
   - **Code**, sonra **Download ZIP** seç (ZIP-i yüklə) və arxivi aç, ya da
   - `git clone` ilə köçür.
2. Chrome-da `chrome://extensions` səhifəsini aç.
3. **Developer mode** (tərtibatçı rejimi) düyməsini yandır (yuxarı sağda).
4. **Load unpacked** (paketsiz yüklə) düyməsinə bas və layihə qovluğunu seç (`manifest.json` olan qovluq).
5. İstəyə görə: əlavəni alətlər panelindəki tapmaca (puzzle) ikonundan panelə bərkit.

Quraşdırandan sonra beş saytdan birində tabı yenidən aç. Əvvəldən açıq olan tabları yeniləmək lazımdır.

## Yeniləmə
1. Yeni faylları bu repozitoriyadan götür. Köhnə qovluğu əvəz et və ya `git pull` işlət.
2. `chrome://extensions` səhifəsini aç və əlavənin kartındakı yenilə ikonuna bas.
3. Sayt tablarını yenilə.

## Silmə
`chrome://extensions` səhifəsini aç və əlavənin kartında **Remove** (sil) düyməsinə bas. Bu, əlavənin saxladığı hər şeyi də silir. Sonra qovluğu silə bilərsən.

## İcazələr
- **storage:** parametrlərini (dil, söndürmə vaxtları) və bu günün rəqəmlərini bu brauzerdə saxlayır.
- **Beş saytda işləmək:** əlavə YouTube, Instagram, Facebook, LinkedIn və X saytlarında (twitter.com daxil) işləyir. Bunu videoları bloklamaq, vaxtı saymaq və pəncərəni göstərmək üçün edir.

Başqa heç nə istəmir. Tablara, tarixçəyə, kukilərə və veb sorğularına çıxışı yoxdur. Şəbəkə sorğusu göndərmir. Bax: [PRIVACY.az.md](PRIVACY.az.md).

## Məlum məhdudiyyətlər
- Bu, maneədir, kilid deyil. Əlavəni `chrome://extensions` səhifəsində söndürə və ya silə bilərsən.
- Saytlar səhifələrini tez-tez dəyişir. Bloklama pozula bilər və düzəliş tələb edə bilər. Bax: [CONTRIBUTING.az.md](CONTRIBUTING.az.md).
- YouTube kanal səhifəsində Shorts tabı görünməyə davam edir. Ona klik etsən, səhifədə "Bloklanıb" yazılır.
- Shorts YouTube-un abunəliklər və kanal səhifələrində hələ də görünə bilər. Birini açsan, səhifədə "Bloklanıb" yazılır.
- Kompüterin saatını dəyişsən, gün sıfırlana bilər.
- Hər saytın giriş tələb edən səhifələri hələ də daha geniş sınaq tələb edir.

## Unit testləri işə salmaq
Node.js lazımdır. Layihə qovluğunda:

```
node --test tests/
```

## Digər sənədlər
- [Əllə yoxlama](docs/testing.az.md)
- [Məxfilik](PRIVACY.az.md)
- [Töhfə vermək](CONTRIBUTING.az.md)
- [Lisenziya](LICENSE) (MIT, ingiliscə)
