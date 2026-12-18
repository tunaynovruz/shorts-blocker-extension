# Töhfə vermək

[English](CONTRIBUTING.md) | **Azərbaycanca**

## Quruluş
- `manifest.json`: Chrome əlavəsinin manifestidir (versiya 3).
- `src/background.js`: service worker. Gündəlik rəqəmləri o idarə edir.
- `src/content/`: hər sayt üçün bir fayl (`youtube.js`, `instagram.js`, ...), bir də `nudge.js` (pəncərə və sorğu) və `effects.js` (səhifə effektləri).
- `src/lib/`: ümumi kod. `lock.js` söndürmə qaydalarını saxlayır (təmiz məntiq, brauzer çağırışı yoxdur, testi var). `i18n.js` kiçik tərcümə köməkçisidir. `timer.js`, `escalation.js` və `questions.js` təmizdir və testləri var. `storage.js` parametrləri saxlayır. `blocker.js` ümumi bloklama mühərrikidir.
- `src/styles/`: `blocker.css` və `effects.css`.
- `src/popup/`: alətlər panelindəki menyu. Yalnız vəziyyəti göstərir.
- `src/settings/`: Parametrlər səhifəsi. Yavaş söndürmə axını buradadır.
- `src/i18n/`: mətnlər. `ui.js` menyu və Parametrlər üçündür, `page.js` Bloklanıb səhifəsi, effektlər və səhifə mətnləri üçündür. Suallar və xatırlatma mesajları `src/lib/questions.js` içindədir.
- `tests/`: unit testlər. `docs/`: planlar və əllə yoxlama siyahısı.

Kod sadə JavaScript-dir. Build addımı və asılılıq yoxdur. Faylı dəyiş, əlavəni yenilə, tabı yenilə.

## Yükləmə sırası
`manifest.json` içində hər content script siyahısında sıra belədir: `lock.js`, `storage.js`, `i18n.js`, `src/i18n/page.js`, `questions.js`, sonra qalan fayllar. `lock.js` birinci olmalıdır. `i18n.js` mətn əlavə edən hər fayldan əvvəl gəlməlidir. Parametrlər və menyu bunları yükləyir: `lock.js`, `storage.js`, `i18n.js` və `src/i18n/ui.js`.

## Mətnlər və dillər
- Göstərilən hər mətn mətn cədvəllərindən gəlir (`SB.i18n.t(key)`, content script-lərdə isə `SB.page`). Mətni birbaşa kodda yazma.
- Mətni həm `en`, həm də `az` bölməsinə, eyni açarla əlavə et.
- `{minutes}` kimi yertutanlardan istifadə et. Yertutana heç vaxt hal şəkilçisi birləşdirmə. Cümləni elə yaz ki, yertutan tək dayansın.
- Yeni dil əlavə etmək üçün: kodunu `src/lib/i18n.js` içindəki `LANGS` siyahısına əlavə et, bütün açarları doldur, menyuda və Parametrlərdə EN və AZ düymələrinin yanına düymə əlavə et və `src/lib/storage.js` içindəki `LANGUAGES` siyahısına əlavə et.
- Azərbaycan mətnini təbii və səmimi (sən) saxla. Bu, Azərbaycan dilidir, türk dili deyil.

## Maneə qaydaları
- Saytı və ya effektləri söndürməyin birbaşa yolu olmamalıdır. Bütün söndürmə yolları `lock.js` vasitəsilə keçir (istək, gözləmə, təsdiq).
- Yandırmaq və ləğv etmək bir klik olaraq qalmalıdır.
- Maneə dürüst qalmalıdır. Gizli idarəetmə, saxta düymə və istifadəçinin əlavəni `chrome://extensions` səhifəsində söndürməsinə mane olan hiylə olmamalıdır.

## Selektor qaydaları
- Görünən mətnə görə heç vaxt seçmə. Saytlar fərqli dillərdə görünür.
- Avtomatik yaradılmış sinif adlarından (təsadüfi hərf və rəqəmlər) istifadə etmə. Onlar tez-tez dəyişir.
- Sabit əlamətlərdən istifadə et: element adları, `href` nümunələri, `role`, `data-*` atributları.
- Lent tuta bilən konteyneri heç vaxt gizlətmə. Yalnız kiçik elementi gizlət.
- `:has` yalnız kiçik elementlərdə işlət, böyük konteynerlərdə yox. Yavaş ola bilər.

## İşləməyən selektoru düzəltmək
1. Saytı aç və problemi təkrarla. DevTools aç və bloklanmalı olan elementi yoxla.
2. Onun üçün sabit əlamət tap (yuxarıdakı qaydalara bax).
3. Selektoru `src/content/` içindəki sayt faylında dəyiş.
4. Əlavəni və tabı yenilə. [docs/testing.az.md](docs/testing.az.md) ilə sına.
5. Mesajların və saytdan adi istifadənin hələ də işlədiyini yoxla.

## Effekt əlavə etmək
1. `src/content/effects.js` içində `EFFECT_LIST` siyahısına bir obyekt əlavə et: `name`, `isAvailable(ctx)`, `apply(ctx)`, `revert(ctx)`. `apply` lent dəyişəndən sonra yenidən işləyir, ona görə təkrar işlədilməsi təhlükəsiz olmalıdır. `revert` hər şeyi silməlidir.
2. Adı `src/lib/escalation.js` içindəki `EFFECTS` siyahısına əlavə et.
3. CSS-ini `src/styles/effects.css` faylına əlavə et, `html[data-sb-fx~="name"]` şərti ilə.
4. Onu `README.md` və `README.az.md` fayllarındakı, həmçinin `docs/testing.md` və `docs/testing.az.md` fayllarındakı effekt siyahısına əlavə et.

## Effektlər üçün təhlükəsizlik qaydaları
- Yalnız CSS işlət. Saytın elementlərini heç vaxt yerindən tərpətmə, silmə və ya əlavə etmə. İşarələr `data-sb-fx-*` atributlarıdır.
- Yalnız lentə toxun. Mətn sahələrinə, redaktorlara, mesajlara, parametrlər, giriş və ödəniş səhifələrinə heç vaxt toxunma.
- İstifadəçi yazanda fasilə ver.
- Effekt lenti tapa bilmirsə, keç.
- Yanıb-sönmə və ya fasiləsiz hərəkət olmasın. `prefers-reduced-motion` qaydasına əməl et.
- Effekt səhifəni yeniləmədən tam geri qayıtmalıdır.

## Pull request-dən əvvəl
- `node --test tests/` işlət. Bütün testlər keçməlidir.
- Əlavəni yüklə və Console-da xəta olmadığını yoxla.
- [docs/testing.az.md](docs/testing.az.md) içindəki "10 dəqiqəlik yoxlama"nı və dəyişdiyin sayt üçün siyahını yerinə yetir.
- Mesajlardakı videoların hələ də oynadığını və yazının heç vaxt bloklanmadığını yoxla.
- Dəyişikliyi kiçik saxla. Asılılıq və ya şəbəkə sorğusu əlavə etmə.
- `.az.md` versiyası olan sənədi dəyişirsənsə, hər ikisini eyni dəyişiklikdə yenilə. Azərbaycan dilində yaza bilmirsənsə, bunu pull request-də yaz.
