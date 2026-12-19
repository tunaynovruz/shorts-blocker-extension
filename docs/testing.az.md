# Əllə yoxlama

[English](testing.md) | **Azərbaycanca**

Əllə, giriş etdiyin adi Chrome pəncərəsində yoxla. Saytları bir-bir yoxla. Heç bir alətə və ya skripta ehtiyac yoxdur.

## Əlavəni yüklə və xətalara bax
1. `chrome://extensions` səhifəsini aç.
2. **Developer mode** (tərtibatçı rejimi) düyməsini yandır (yuxarı sağda).
3. **Load unpacked** (paketsiz yüklə) düyməsinə bas və bu layihə qovluğunu seç.
4. Koddakı hər dəyişiklikdən sonra əlavənin kartındakı yenilə ikonuna bas, sonra sayt tabını yenilə.

Xətalara baxmaq üçün:
- `chrome://extensions` səhifəsində əlavənin kartında **Errors** düyməsinə bas. O, yalnız xəta olanda görünür.
- Fon konsoluna baxmaq üçün kartda **service worker** keçidinə bas.
- Saytda DevTools aç (F12) və Console-da əlavədən gələn xətalara bax.

## 10 dəqiqəlik yoxlama
Bunları sıra ilə et. Biri alınmasa, dayan və addımı qeyd et.

1. **Xətasız yüklənir.** Əlavəni yüklə. Gözlənilən nəticə: kartda "Errors" düyməsi yoxdur, saytın Console-unda əlavədən xəta yoxdur.
2. **Adi YouTube videosu.** `youtube.com/watch?v=...` ünvanında istənilən adi videonu aç. Gözlənilən nəticə: oynayır, səsi var. Heç nə bloklanmayıb.
3. **Shorts bloklanıb.** `youtube.com/shorts/<istənilən id>` ünvanını aç. Gözlənilən nəticə: tam səhifəlik "Bloklanıb" mesajı, səs yoxdur. Ana səhifədə, axtarışda və video yan panelində Shorts rəfi yoxdur.
4. **Instagram.** `/reels/` səhifəsini aç və ana lentə bax. Gözlənilən nəticə: Reels-də "Bloklanıb", videoların yerində "Video bloklanıb" qutuları. Şəkillər və mətn qalır.
5. **Facebook.** `facebook.com/watch` və ana lenti aç. Gözlənilən nəticə: Watch-da "Bloklanıb", videolarda "Video bloklanıb".
6. **LinkedIn.** Lenti aç. Gözlənilən nəticə: video postlarda "Video bloklanıb" görünür. Mətn və şəkillər qalır.
7. **X.** Ana lenti aç. Gözlənilən nəticə: video postlarda "Video bloklanıb" görünür. Tvitin mətni qalır.
8. **Mesajlar hələ işləyir.** Hər saytda söhbət aç və mümkünsə video göndər və ya oynat. Gözlənilən nəticə: mesajlardakı videolar oynayır, yaza və göndərə bilirsən.
9. **Bir dəqiqədən sonra pəncərə.** Instagram, Facebook, LinkedIn və ya X lentində (YouTube-da yox) tab aktiv halda təxminən bir dəqiqə qal. Gözlənilən nəticə: "İşinə qayıt" pəncərəsi açılır. Orada bu günün vaxtı və **Çıx**, **Bağla**, **3 dəqiqə qazan** düymələri var.
10. **Bağlamaq effekt verir.** **Bağla** düyməsinə bas. Gözlənilən nəticə: lentdə bir səhifə effekti başlayır.
11. **Yazı effektləri dayandırır.** Mətn sahəsinə, məsələn şərh sahəsinə klik et və bir neçə söz yaz. Gözlənilən nəticə: yazarkən effektlər fasilə verir, mətnin qalır. Dayandıqdan sonra effektlər qayıdır.
12. **Sorğu.** Növbəti pəncərədə **3 dəqiqə qazan** düyməsinə bas və 5 sualı bitir. Gözlənilən nəticə: 3 sakit dəqiqə, pəncərə və effekt yoxdur. Video bloklama davam edir.
13. **YouTube-da pəncərə və effekt yoxdur.** YouTube-da (ana səhifə və adi video) bir dəqiqədən çox qal. Gözlənilən nəticə: pəncərə açılmır, səhifə effekti yoxdur. Əlavənin menyusunda bu günün vaxtı artmır.
14. **Yandırmaq asandır.** Menyuda hər saytın "Aktiv" göründüyünü və söndürmə düyməsinin olmadığını yoxla. Gözlənilən nəticə: yalnız vəziyyət və Parametrlər keçidi. (Tam söndürmə axını aşağıda "Söndürmə" bölməsindədir. 10 dəqiqədən çox çəkir.)

## Hər sayt üçün yoxlamalar
- **Birbaşa giriş:** ünvan çubuğuna bloklanmış ünvanı yaz. Tam səhifəlik "Bloklanıb" mesajı görünməlidir. Keçid ana səhifəni açmalıdır.
- **Saytın içində klik:** ana səhifədən bloklanmış səhifəyə aparan bir şeyə klik et. "Bloklanıb" mesajı yeniləmədən görünməlidir.
- **Geri / irəli:** bloklanmış səhifədən icazəli səhifəyə keç və geri qayıt. Mesaj düzgün görünüb yoxa çıxmalıdır. İcazəli səhifənin səsi hələ də işləməlidir.
- **Uzun sürüşdürmə:** lenti bir neçə dəqiqə sürüşdür. Heç bir video görünmür və oynamır. Bloklanmış videolarda kiçik "Video bloklanıb" qutusu olur. Postun mətni görünür.
- **Səs:** bloklanmış heç bir videodan bir an belə səs gəlmir. Bloklanmış səhifəni səs açıq halda aç.
- **Söndürülüb (söndürmə axınından sonra):** sayt bloklanmır. Adi oxutma səslə işləyir. Yeniləmək lazım deyil.
- **Yenidən aktiv:** yandıranda və ya 1 saatdan sonra bloklama yeniləmədən qayıdır.
- **Adi istifadə:** yenə də post və şərh yaza, axtarış edə, mesaj göndərə və oxuya bilirsən.
- **Mesajlar:** şəxsi mesajlardakı videolar hələ də oynayır.
- **Digər saytlar:** bir saytı söndürmək digərlərinə təsir etmir.
- **Əlavənin yenilənməsi:** tab açıq ikən əlavəni yenilə. Tab işləməyə davam edir və Console sakit qalır.

## YouTube
Shorts rəfləri və elementləri ana səhifədə, axtarışda və videoların yanında gizlədilir. Shorts menyu keçidi hər yerdə gizlədilir. Shorts səhifələri bloklanır. Qalan hər şey həmişəki kimi işləməlidir. YouTube-da vaxt sayılmır, pəncərə açılmır və səhifə effekti yoxdur.
- `youtube.com/shorts/<istənilən id>` ünvanında "Bloklanıb" görünür.
- Kanalın Shorts tabı (`/@name/shorts`) "Bloklanıb" göstərir. Tabın özü kanal səhifəsində görünə bilər (uyğunlaşdırmaq üçün sabit ünvanı yoxdur), amma ona klik "Bloklanıb" göstərməli və Geri düyməsi işləməlidir.
- Ana səhifə, axtarış nəticələri və video səhifəsinin əlaqəli siyahısı: Shorts rəfi və tək Shorts elementləri yoxdur. Adi videolar yerindədir.
- Sol yan panel, kiçik yan panel və (mobil) aşağı panel: heç bir səhifədə Shorts keçidi yoxdur.
- Abunəliklər və kanal səhifələri: Shorts elementləri gizlədilmir. Orada Shorts görünə bilər, amma birini açsan "Bloklanıb" görünür.
- Ana səhifədən abunəliklərə keç və yeniləmədən geri qayıt. Shorts elementləri yalnız ana səhifədə, axtarışda və video səhifələrində gizlədilir.
- Başqa interfeys dilini sına. Bloklama yenə işləməlidir.
- Mobil (`m.youtube.com` və ya DevTools-da cihaz rejimi): aşağı paneldə və ana səhifə lentində Shorts yoxdur.
- Shorts keçidinə baxandan sonra adi video oynat: səsi var.

## Instagram
Videolar, Reels (`/reel/`, `/reels/`) və Stories (`/stories/`) bloklanır.
- `instagram.com/reels/`, `/reel/<id>/` keçidi və `/stories/<name>/` ünvanında "Bloklanıb" görünür.
- Ana lent: video postlarda "Video bloklanıb" görünür. Şəkillər və postun mətni görünür.
- Explore və profil şəbəkələri: video elementləri bloklanır. Şəkillər normal açılır.
- Reels və Stories keçidləri və yuxarıdakı hekayələr zolağı gizlədilir.
- Mesajlar (`/direct/`): söhbətdə göndərilən video yenə səslə oynayır.

## Facebook
Videolar, Reels (`/reel/`), Watch (`/watch`) və Stories (`/stories/`) bloklanır.
- `facebook.com/watch`, `/reel/<id>` və `/stories/` ünvanında "Bloklanıb" görünür.
- Ana lent: video postlarda "Video bloklanıb" görünür. Postun mətni qalır.
- Reels, Watch və Stories qısayolları və hekayələr zolağı gizlədilir.
- Qruplar və səhifələr: video postlar bloklanır. Şəkilli postlar bloklanmır.
- `web.facebook.com` və `m.facebook.com` ünvanlarını da sına.
- Messenger (söhbət pəncərəsi və `/messages`): söhbətdə göndərilən video yenə oynayır.

## LinkedIn
Lent videoları və video tabı bloklanır.
- Lent: video postlarda "Video bloklanıb" görünür. Mətn və şəkillər qalır.
- Video tabı və ya video səhifəsi "Bloklanıb" göstərir.
- Kiminsə profilindəki və ya şirkət postundakı video bloklanır.
- Mesajlaşma: söhbətdə göndərilən video yenə oynayır.

## X
Lent və post videoları `x.com` və `twitter.com` saytlarında bloklanır. X-də hekayələr yoxdur.
- Ana lent və "For you": video postlarda "Video bloklanıb" görünür. Tvitin mətni qalır.
- Videosu olan tək postu aç: video bloklanır, cavablar yenə yüklənir.
- Profildəki "Media" tabı və axtarış nəticələri: videolar bloklanır.
- `twitter.com` ünvanını da sına (o, `x.com` saytına yönləndirir).
- Birbaşa mesajlar: söhbətdə göndərilən video yenə oynayır.

## v2: vaxt, pəncərə və sorğu
- **Cəmlər:** əlavənin menyusu bu günün ümumi vaxtını və hər saytın vaxtını göstərir. Onlar yalnız həmin saytın tabı görünəndə və aktiv olanda artır.
- **Gizli və ya aktiv olmayan tab:** bir dəqiqəlik başqa pəncərəyə və ya taba keç. Ümumi say artmır.
- **Saytlar arasında keçid:** bir saytdan digərinə keç. Ümumi say artmağa davam edir, hər iki saytın vaxtı düzgündür.
- **İki tab:** eyni saytda iki tab aç. Vaxt iki dəfə yox, bir dəfə sayılır.
- **Pəncərə:** hər sayılan dəqiqədən sonra açılır, bu günün cəmi və qısa mesajla. **Çıx** tabı bağlayır. **Bağla** pəncərəni bağlayır.
- **Yazı:** mətn sahəsinə yazanda pəncərə gözləyir. Mətnin heç vaxt silinmir və örtülmür.
- **Sorğu:** 5 sual, hər birində 5 saniyə gözləmə. Çox qısa cavab qəbul edilmir. Tez bağlasan, heç nə qazanmırsan. Bağlayandan sonra cavablar saxlanmır.
- **Sakit vaxt:** bitirəndən sonra 3 dəqiqə pəncərə olmur. Bloklama davam edir və vaxt yenə sayılır.
- **Limit:** bir gündə 3 sorğudan sonra pəncərə daha qazana bilməyəcəyini deyir. Əlavənin menyusunda "Qalan sorğu: 0" görünür.
- **Söndürülmüş sayt:** onun vaxtı sayılmır və pəncərə açılmır (aşağıdakı söndürmə axını lazımdır).
- **YouTube:** YouTube-un heç bir səhifəsi sayılmır və pəncərə açmır, `/watch` da daxil.
- **Gecə yarısı:** kompüterin saatını gecə yarısına az qalmış vaxta dəyiş və gözlə. Gecə yarısından sonra cəmlər və qalan sorğular sıfırlanır. Sonra saatı normala qaytar. Saatı dəyişmək günü sıfırlaya bilər.
- **Saytın öz dialoqu açıq olanda:** saytın öz dialoqu açıqdırsa (məsələn, post və ya şəkil baxışı), pəncərə yenə üstdə görünür və istifadə oluna bilir. Tab düyməsi pəncərənin içində qalır.
- **Brauzerin yenidən başladılması:** sakit vaxt ərzində Chrome-u yenidən başlat. Sakit vaxt və cəmlər hələ də düzgündür.

## v3: səhifə effektləri
Çoxlu şəkli olan lentdən istifadə et. Effekt başlatmaq üçün pəncərəni bağla. Effektləri və ya saytı söndürəndə hər effekt yeniləmədən yoxa çıxmalıdır.
- **rotate:** şəkillər müxtəlif bucaqlarla dönür. Altındakı keçidlərə yenə klik olunur.
- **shuffle:** postlar ekranda yerini dəyişir. Heç nə üst-üstə düşmür.
- **vanish:** postlar bir-bir yoxa çıxır, yer qalır. Effekt bitəndə geri qayıdırlar.
- **scroll-lock:** sürüşdürmə 10 saniyəlik dayanır və kiçik qeyd görünür. Yazı yazmaq və əlavənin menyusu işləməyə davam edir.
- **grayscale:** şəkillər boz olur.
- **blur:** şəkillər bulanıq olur. Aydın görmək üçün üzərinə siçanı gətir.
- **shrink:** postlar kiçilir.
- **cover:** şəkillərin üstü "İşə qayıt" yazısı ilə örtülür.

Bunları da yoxla:
- **Bir-bir:** gündə 10 dəqiqədən az olanda hər bağlama effekti başqası ilə əvəz edir.
- **10 dəqiqədən çox:** günün cəmi 10 dəqiqəni keçəndə iki effekt eyni vaxtda işləyir. Hər əlavə 5 dəqiqəyə bir effekt də artır, ən çox dörd.
- **Mesajlar:** mesaj səhifələrində (`/messages`, `/direct/`, söhbət pəncərəsi) dörd effekt aktiv olsa da, effekt yoxdur.
- **Digər səhifələr:** parametrlər, giriş və ödəniş səhifələrində effekt yoxdur.
- **Yazı:** yarımçıq post və ya şərh heç bir effektdə itmir.
- **Yeniləmə və keçid:** effektlər yeniləmədən sonra və səhifələr arasında keçəndə qalır.
- **Sakit vaxt:** effektlər 3 sakit dəqiqə ərzində dayanır və sonra qayıdır. Gecə yarısı da dayanırlar.
- **Effektlər söndürülüb:** "Səhifəni qarışdır" üçün söndürmə axınından sonra bütün effektlər bir anda götürülür. Saytı söndürmək də belədir.
- **Əlavənin menyusu:** hansı effektlər aktiv olursa olsun, həmişə açılır və işləyir.
- **Azaldılmış hərəkət:** sistem parametrlərində "reduce motion" seçimini yandır. Heç nə animasiya olunmamalıdır.

## Dil
- **Avtomatik:** təmiz profildə və ya saxlanmış seçim olmadıqda, menyu brauzerin dilindən istifadə edir (brauzer azərbaycan dilindədirsə azərbaycanca, əks halda ingiliscə).
- **Menyu:** **AZ** düyməsinə bas. Menyu dərhal dəyişir. Geri qayıtmaq üçün **EN** düyməsinə bas.
- **Parametrlər:** Parametrləri aç. Eyni seçim göstərilir. Orada dəyiş. Menyu ardınca dəyişir.
- **Saytlar:** sayt tabını yenilə. Xatırlatma, suallar və "Bloklanıb" səhifəsi seçilmiş dildə olur. Effekt mətnləri ("İşə qayıt" və sürüşdürmə qeydi) də.
- **Azərbaycanca köçürmə sualları:** cümləni adi hərflərlə yaz (ə əvəzinə e, ö əvəzinə o və s.). Qəbul olunur.
- **Üslub:** bir neçə azərbaycanca mətni oxu. Onlar təbii və səmimi olmalıdır, türkcə kimi yox.

## Söndürmə
Bu, 20 dəqiqədən çox çəkir. Bir dəfə bir sayt üçün, bir dəfə də "Səhifəni qarışdır" üçün et. Bir saatlıq söndürülməsində problem olmayan saytdan istifadə et.
1. **Menyu yalnız vəziyyəti göstərir:** alətlər panelindəki menyunu aç. Orada söndürmək mümkün deyil. Parametrlər keçiddir.
2. **Başlanğıc:** Parametrlərdə bir sayt üçün **Söndür…** düyməsinə bas. Gözlənilən nəticə: səhifə addımları izah edir (5 sual, gözləmə, təsdiq vaxtı, 1 saat söndürülmə).
3. **Aktiv qalsın:** **Aktiv qalsın** düyməsinə bas. Heç nə dəyişmir.
4. **Suallar:** **Davam et** düyməsinə bas. Gözlənilən nəticə: 5 sual, bir-bir. Növbəti düyməsi hər sualda 10 saniyə gözləyir. Çox qısa və ya eyni hərfin təkrarından ibarət cavablar qəbul edilmir.
5. **Tabı tərk etmək yalnız dayandırır:** 2 suala cavab ver, sonra bir müddət başqa taba keç. Qayıt. Gözlənilən nəticə: hələ də eyni sualdasan. 10 saniyəlik sayğac sən olmayanda dayanmışdı. Sonra Parametrləri bağla və ya yenilə, ya da dili dəyiş. Gözlənilən nəticə: addımlar səhifəsindən yenidən başlayırsan. Heç nə söndürülməyib.
6. **Gözləmə:** 5 sualın hamısını bitir. Gözlənilən nəticə: qalan vaxtı göstərən gözləmə səhifəsi. Onu bağlaya bilərsən. Sayt hələ də aktivdir və bloklanıb.
7. **Eyni anda yalnız biri:** gözləyərkən başqa saytda **Söndür…** düyməsinə bas. Gözlənilən nəticə: rədd edilir ("Başqa istək gözləyir.").
8. **Menyudan ləğv:** menyu gözləyən istəyi **Ləğv et** düyməsi ilə göstərir. Ona bas. Gözlənilən nəticə: istək yoxa çıxır, bir kliklə. Axını yenidən başlat.
9. **Vaxtından əvvəl:** gözləmə zamanı təsdiq düyməsi yoxdur. Heç nə özü-özünə söndürülmür.
10. **Vaxtı bitmiş:** gözləmədən sonra təsdiq etmə. Parametrlər tabını 10 dəqiqə daha açıq saxla. Gözlənilən nəticə: "İstəyin vaxtı bitdi". Təkrar et, amma Parametrlər tabını bağla və 10 dəqiqədən sonra aç. Gözlənilən nəticə: Parametrlər adi siyahı ilə açılır, mesaj olmadan. Hər iki halda sayt hələ də aktivdir. Yenidən başlamalısan.
11. **Təsdiq:** yenidən başla, gözləməni bitir və 10 dəqiqə ərzində təsdiqlə. Gözlənilən nəticə: sayt söndürülüb. O, bloklanmır və pəncərə açmır. Menyuda "Söndürülüb (saat ...-dək)" görünür.
12. **Yandırmaq:** **Yandır** düyməsinə bas. Gözlənilən nəticə: dərhal aktiv olur, bir kliklə, yeniləmə olmadan.
13. **1 saatdan sonra qayıdış:** saytı yenidən söndür, onun bir tabını açıq saxla və 1 saat gözlə. Gözlənilən nəticə: sayt özü yenidən aktiv olur və bloklama açıq tabda yeniləmədən qayıdır.
14. **Köhnə parametrlər:** 1.0.0 versiyasından istifadə edən və saytı söndürülmüş profilin varsa, yenilə. Gözlənilən nəticə: sayt aktivdir.
15. **Effektlər:** 2-dən 12-yə qədər addımları "Səhifəni qarışdır" üçün təkrarla. Gözlənilən nəticə: söndürülü olanda effekt yoxdur. Sonra effektlər yenidən mümkündür.
