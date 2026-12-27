# UniShare — سجل التغييرات والإصلاحات (Changelog & Project Log)

هذا الملف يوثّق تاريخ تطوير منصة **UniShare**، الإصدارات، أبرز الـ Commits، المشاكل التي تم اكتشافها، والإصلاحات المطبّقة على الكود وقاعدة بيانات **Supabase**.

---

## [v2.0.1] — 2026-12-27 — إصلاح أيقونة Google Search (Favicons + ICO + PWA) وتدقيق SEO وUX شامل

### المشكلة التي تم رصدها وإصلاحها
- **ظهور أيقونة الكرة الأرضية في نتائج بحث Google بدل شعار UniShare:** كان ملف `index.html` يعتمد على `favicon.svg` فقط دون `favicon.ico` أو أيقونات PNG مربعة (`48×48` / `96×96` / `192×192` / `512×512`)، ومع قاعدة `vercel.json` كان طلب `/favicon.ico` و `/robots.txt` يُرجع `index.html` كـ HTML!

### التعديلات والميزات المطبّقة
- **توليد حزمة أيقونات رسمية كاملة من شعار UniShare ([scripts/generate-icons.mjs](scripts/generate-icons.mjs)):**
  - سكربت Node.js بدون أي مكتبات خارجية (`npm run icons`) يولّد بدقة عالية: `public/favicon.ico` (`16/32/48px`)، `favicon-48x48.png`، `favicon-96x96.png`، `apple-touch-icon.png` (`180×180` بخلفية كاملة بدون زوايا سوداء على iOS)، `icon-192x192.png`، و`icon-512x512.png`.
- **تحسينات Google Search & PWA ([index.html](index.html), [public/site.webmanifest](public/site.webmanifest), [public/robots.txt](public/robots.txt), [public/sitemap.xml](public/sitemap.xml)):**
  - ربط جميع الأيقونات و`site.webmanifest` و`<link rel="canonical">` في `index.html`.
  - إضافة بيانات مهيكلة **JSON-LD** (`WebSite` + `Organization` مع الشعار `icon-512x512.png`) ليظهر اسم **UniShare** وشعاره الرسمي في Google بدلاً من `unishare.page`.
  - إضافة `robots.txt` و`sitemap.xml` (يشمل الصفحات الرئيسية وكل الـ 31 شعبة رسمية) وترويسات أمان وكاش في [vercel.json](vercel.json).
- **إصلاحات صغيرة ومهمة في تجربة المستخدم:**
  - منع الوميض الأبيض (White Flash) عند إعادة تحميل الموقع في الوضع الليلي عبر سكربت خفيف قبل الرسم الأول في `index.html` مع دعم `theme-color` للوضعين.
  - إضافة التمرير التلقائي لأعلى الصفحة (`ScrollToTop`) وعناوين صفحات ديناميكية (`document.title`) لكل مسار في [src/App.jsx](src/App.jsx).
  - إصلاح الروابط المباشرة لشعب Licence وMaster بدون `?cycle=` في [src/pages/Specialization.jsx](src/pages/Specialization.jsx) حتى لا تعيد التوجيه بالخطأ للرئيسية.
  - توحيد معرّفات تدرجات الـ SVG عبر `useId()` في [src/components/BrandLogo.jsx](src/components/BrandLogo.jsx) لمنع تكرار الـ `id` بين الهيدر والفوتر.

---

## [v2.0.0-alpha] — 2026-12-26 — بوت واتساب الرسمي لـ UniShare (`WhatsApp Cloud API` عبر Supabase Edge Function)

> **قاعدة البيانات والـ Backend:** تم تطبيق Migration `whatsapp_bot_tables` ([202612260001_whatsapp_bot_tables.sql](supabase/migrations/202612260001_whatsapp_bot_tables.sql)) ونشر دالة السحابة `whatsapp-bot` (`ACTIVE` v4) على مشروع Supabase (`uwaymlwpeypeyrxjhrhv`).

### التعديلات والميزات المطبّقة
- **جداول جلسات البوت والكاش (`public.whatsapp_sessions` + `public.whatsapp_media_cache`):**
  - محمية بالكامل بـ RLS ومقتصرة على `service_role` فقط (صفر وصول عمومي).
  - كاش ذكي لـ `wa_media_id` لمدة 25 يوماً حتى لا يُعاد تحميل نفس ملف PDF من Google Drive عند طلبه من مئات الطلبة (توصيل فوري في أقل من ثانية!).
- **دالة السحابة `whatsapp-bot` ([supabase/functions/whatsapp-bot/index.ts](supabase/functions/whatsapp-bot/index.ts)):**
  - تعمل 24/7 مجاناً على Supabase Edge Functions (`https://uwaymlwpeypeyrxjhrhv.supabase.co/functions/v1/whatsapp-bot`).
  - تتحقق من `WHATSAPP_VERIFY_TOKEN` في طلبات `GET` ومن التوقيع المشفّر `X-Hub-Signature-256` (HMAC-SHA256) في طلبات `POST`، وترد فوراً بـ `200 OK` عبر `EdgeRuntime.waitUntil`.
  - **تدرّج ذكي في البحث:** عند كتابة اسم المادة فقط (`mecanique`) يعرض أزرار اختيار النوع (`📘 Cours` / `📝 TD` / `🎯 Examen`)، بينما الطلب المباشر (`td 3 mecanique`) يرسل الملف فوراً بدون أسئلة.
  - **تحميل متعدد دفعة واحدة:** دعم إرسال عدة أرقام معاً (`1 2 3`، `1,2,4`، `1-4`) أو كلمة `الكل` أو زر `📥 تحميل الكل` داخل القائمة (حتى 6 ملفات في الطلب الواحد).
  - **ترحيب تفاعلي للطالب الجديد:** أزرار `📚 أحدث الملفات` و `❓ أمثلة البحث`، مع رسالة واضحة لرفض الرسائل الصوتية بلطف.
- **تحديث صفحة `À propos` ([src/pages/About.jsx](src/pages/About.jsx) + [src/components/AboutIllustrations.jsx](src/components/AboutIllustrations.jsx)):**
  - إضافة قسم مخصص لشرح **UniShare Bot على واتساب (`*6`)** قبل `Notre Philosophie` مع رسم SVG توضيحي جديد (`WhatsAppBotIllustration`) وزر ديناميكي يعمل تلقائياً فور إضافة `VITE_WHATSAPP_BOT_NUMBER` في Vercel.
  - تحديث قسم `Notre Philosophie` وتوسيع **الأسئلة الشائعة (`FAQ`)** للإجابة عن أسئلة البوت (`*6`، التحميل المتعدد، وشارة الجذع المشترك `Via ...`).

---

## [v1.9.1] — 2026-12-25 — الكتالوج الرسمي الكامل لـ FST طنجة (2026–2027) + ربط 42 مجموعة تشارك (`shared_group`)

> **قاعدة البيانات:** تم تطبيق Migration `fstt_official_catalog` ([202612250002_fstt_official_catalog.sql](supabase/migrations/202612250002_fstt_official_catalog.sql)) مباشرة على مشروع Supabase (`uwaymlwpeypeyrxjhrhv`).

### التعديلات والميزات المطبّقة
- **استبدال الكتالوج الافتراضي القديم بكتالوج FST طنجة الرسمي (31 شعبة و 240 مودولاً):**
  - **DEUST (8 شعب — النظام الجديد):** `GINFO / GI`, `MSD`, `GPHYS / GP`, `GCHIM / GC`, `GBIO / GB`, `GEGEO / GEG`, `GESE`, `GMSI` مع كامل موديلات **S1** (56 مودولاً) و **S3** (56 مودولاً).
  - **Licence / LST (15 شعبة رسمية):** `IDAI`, `ID`, `GM`, `SSD`, `GEL`, `SE`, `DIP`, `GD`, `GC`, `GEN`, `GP`, `TAC`, `BS`, `BV`, `RRN` مع كامل موديلات **S5** (105 موديلات) ومودول `PFE` في **S6**.
  - **Master / MST (8 شعب رسمية):** `IDIA`, `SIC`, `MASA`, `GC`, `G.ENRG`, `SGMA`, `BIOTECH`, `IUTI`.
- **تفعيل 42 مجموعة تشارك (`shared_group`) تغطي 147 مودولاً مشتركاً:**
  - ربط فوري لكل مواد الجذع المشترك (`Analyse 1`, `Algèbre 1`, `Algorithmique et Programmation 1 & 2`, `Électricité`, `Circuits Électriques`, `Thermodynamique`, `Statistiques et Probabilités`, `Analyse 3`, `Électromagnétisme`, `Mécanique des Solides`, `BS ↔ BV`, `GM ↔ SSD`, `DIP ↔ GD`, `SE ↔ GEL`, `Entrepreneuriat`...).
- **تنظيف وتوافق شامل:**
  - حذف ملفات التجربة القديمة من `public.resources` و `public.comments` لبدء نظيف، وترحيل `profiles.specialization` الافتراضية والحسابات الحالية إلى المعرّفات الجديدة (`ginfo`, `gmsi`, `lst-idai`...).
  - تحديث [src/data/mockData.js](src/data/mockData.js)، [src/pages/Home.jsx](src/pages/Home.jsx)، [src/components/UiGraphics.jsx](src/components/UiGraphics.jsx)، [src/components/AboutIllustrations.jsx](src/components/AboutIllustrations.jsx)، [src/pages/Auth.jsx](src/pages/Auth.jsx)، و [src/pages/Profile.jsx](src/pages/Profile.jsx) لتتطابق الأيقونات والنصوص واقتراحات البحث مع شعب FST طنجة الجديدة.

---

## [v1.9.0] — 2026-12-25 — منع تكرار الملفات والروابط (`SHA-256` + RPC) ومشاركة موارد الجذع المشترك (`shared_group`)

> **قاعدة البيانات:** تم تطبيق Migration `deduplication_and_shared_subjects` ([202612250001_deduplication_and_shared_subjects.sql](supabase/migrations/202612250001_deduplication_and_shared_subjects.sql)) مباشرة على مشروع Supabase (`uwaymlwpeypeyrxjhrhv`).

### التعديلات والميزات المطبّقة
- **منع تكرار الملفات والروابط قبل الرفع (توفير Storage وحماية مزدوجة مع Jarvis):**
  - إضافة عمود `file_hash TEXT` على `public.resources` مع فهرسين فريدين جزئيين عالميين لـ `file_hash` و `external_url` (`WHERE ... IS NOT NULL AND status <> 'rejected'`).
  - إنشاء دالة RPC آمنة `public.check_duplicate_resource(p_file_hash, p_external_url)` بـ `SECURITY DEFINER` ومحصورة في `authenticated` فقط لاكتشاف التكرار في الملفات المنشورة (`approved`) **وقيد المراجعة (`pending`)** دون كشف هوية رافعها ودون رفع أي بايت لـ `unishare-resources`.
  - حساب بصمة **SHA-256** للملف داخل المتصفح عبر Web Crypto API (`crypto.subtle.digest`) وتوحيد صيغة روابط YouTube وGoogle Drive قبل الفحص والرفع في [src/lib/supabaseService.js](src/lib/supabaseService.js).
- **مشاركة موارد الجذع المشترك تلقائياً (`shared_group`) مع إبقاء المنتدى منفصلاً لكل شعبة:**
  - إضافة عمود `shared_group TEXT` + فهرس جزئي على `public.subjects` وربط 7 مواد مشتركة مبدئياً في DEUST (`MIP` ↔ `MIPC` ↔ `GE-GM`).
  - تحديث [src/pages/Subject.jsx](src/pages/Subject.jsx) و [src/components/ResourceCard.jsx](src/components/ResourceCard.jsx) لعرض موارد المواد الشقيقة تلقائياً مع شارة مصدر أنيقة (`Via MIP` / `Via GE-GM`)، مع إبقاء منتدى النقاش (`Forum de discussion`) خاصاً بكل شعبة.
  - تحديث [src/pages/Semester.jsx](src/pages/Semester.jsx) لاحتساب الموارد المشتركة في عداد كل مادة وإضافة زر ربط (`🔗`) للأدمن لتعيين أو تعديل `shared_group` لأي مادة من داخل الموقع مباشرة.

---

## [v1.8.3] — 2026-12-25 — إصلاح تجمّد نافذة المعاينة المدمجة على الهاتف

### المشكلة والسبب الجذري
- عند فتح ملف للمعاينة على الهاتف، كانت نافذة `ResourcePreviewModal` تظهر محبوسة أسفل الشريط العلوي ولا يمكن التمرير للوصول لزر الإغلاق.
- **السبب الجذري (CSS Containing Block):** خاصية `animation: uniFadeIn ... both` في [src/index.css](src/index.css) كانت تُبقي `transform: translateY(0)` مفعّلة على حاوية الصفحة، مما يكسر `position: fixed` لجميع النوافذ المنبثقة بداخلها.

### الإصلاح المطبّق
- عرض نافذة المعاينة عبر **`ReactDOM.createPortal(..., document.body)`** مع ارتفاع `h-dvh` في [src/components/ResourcePreviewModal.jsx](src/components/ResourcePreviewModal.jsx) لتظهر دائماً ملء الشاشة فوق الهيدر بغض النظر عن موضع التمرير.
- إزالة `both` من `.animate-fade-in` في [src/index.css](src/index.css) لمنع احتباس أي نافذة `fixed` أخرى في الموقع.

---

## [v1.8.2] — 2026-12-25 — إصلاحات المراجعة الشاملة + بطاقة معاينة LinkedIn/WhatsApp + تقسيم حزمة Vite 8

### التعديلات والإصلاحات المطبّقة
- **تجاوب نافذة المعاينة على الهاتف ([src/components/ResourcePreviewModal.jsx](src/components/ResourcePreviewModal.jsx)):**
  - إخفاء كلمة `Télécharger` على الشاشات الصغيرة والإبقاء على أيقونة التحميل الواضحة لإعطاء عنوان المستند مساحة مريحة على الهاتف.
- **ربط السداسيات ديناميكياً بالطور ([src/pages/Auth.jsx](src/pages/Auth.jsx), [src/pages/Profile.jsx](src/pages/Profile.jsx)):**
  - فلترة قائمة السداسيات تلقائياً حسب الشعبة المختارة (`S1–S4` لـ DEUST/Master، و`S5–S6` فقط لـ Licence) لمنع اختيار سداسي خاطئ عند التسجيل أو تعديل الملف الشخصي، مع تحسين اقتطاع عناوين `Mes Contributions`.
- **تنقل أنظف وأسرع بدون إعادة تحميل الصفحة ([src/components/Navigation.jsx](src/components/Navigation.jsx), [src/components/Layout.jsx](src/components/Layout.jsx), [src/lib/supabaseService.js](src/lib/supabaseService.js)):**
  - إخفاء شريط الـ Breadcrumb تلقائياً عندما لا يوجد مسار فرعي (مثل `About` و `Auth` و `Profile`).
  - استبدال `window.location.reload()` عند تسجيل الدخول/الخروج بحدث `unishare:auth-changed` لتحديث الهيدر فورياً بسلاسة SPA.
- **جاهزية النشر على LinkedIn و WhatsApp ([index.html](index.html) + `public/og-image.jpg`):**
  - إضافة وسوم SEO و Open Graph و Twitter Card (`og:title`, `og:description`, `og:image`, `theme-color`) وتصميم بطاقة معاينة احترافية لـ `unishare.page`.
- **تحسين تقسيم الحزمة وتنظيف الاعتماديات ([vite.config.js](vite.config.js), [package.json](package.json)):**
  - تفعيل `build.rolldownOptions.output.codeSplitting.groups` لفصل `react-vendor` و `supabase-vendor` لتحسين التخزين المؤقت وإزالة تحذير الحجم > 500 kB، وحذف حزمة `autoplay` غير المستخدمة.

---

## [v1.8.1] — 2026-12-24 — تحسين تجاوب الهيدر والفوتر على الهاتف (صفر Scroll أفقي)

### التعديلات المطبّقة
- **هيدر هاتف متوازن بدون Scroll ([src/components/Layout.jsx](src/components/Layout.jsx)):**
  - نقل زر `Connexion` (أو شارة حساب المستخدم + نقطة الإشعار الحمراء مع `truncate` للأسماء الطويلة) إلى الصف العلوي بجانب أيقونة الوضع الليلي، وتوزيع روابط التنقل الأربعة (`DEUST`, `Licence`, `Master`, `À propos`) على صف شبكي متساوٍ (`grid-cols-4`) بدون أي تمرير أفقي.
- **فوتر مضغوط وأفقي على الهاتف ([src/components/Layout.jsx](src/components/Layout.jsx)):**
  - تحويل تخطيط الفوتر على الشاشات الصغيرة إلى `grid-cols-2` بحيث يظهر الشعار والوصف بالأعلى، وتصطفّ قائمتا **`Cycles d'études`** و **`Plateforme`** جنباً إلى جنب بالعرض لتقليص الطول وتحسين المظهر الاحترافي.

---

## [v1.8.0] — 2026-12-24 — ترقية الهوية البصرية (SVGs، تمييز لوني وظيفي، `Derniers ajouts`، وحيوية الواجهة)

### التعديلات والميزات المطبّقة
- **مكتبة رسوم وأيقونات متجهية خفيفة (`src/components/UiGraphics.jsx`):**
  - إضافة رسم توضيحي متجهي حديث للواجهة الرئيسية (`HeroStudyIllustration`) متوافق مع الوضع الفاتح والداكن.
  - إضافة رسوم حالات فارغة أنيقة (`EmptyStateIllustration`) للبحث وصفحات المواد الفارغة.
  - إضافة أيقونات مخصصة لكل طور (`CycleIcon`) ولكل تخصص حسب مجاله (`FiliereIcon` — معلوماتية/IA، بيولوجيا/كيمياء، كهرباء/IoT، ميكانيك، رياضيات/فيزياء) وأيقونات فئات الموارد (`CategoryIcon`).
  - توحيد نظام ألوان وظيفي هادئ للأطوار (`DEUST` أزرق، `Licence` أخضر زمردي، `Master` بنفسجي) ولفئات الموارد (`Cours` أزرق، `TD` كهرماني، `Examen` وردي/أحمر، `Vidéo` أحمر).
- **تطوير الصفحة الرئيسية (`src/pages/Home.jsx`) وخدمة البيانات (`src/lib/supabaseService.js`):**
  - خلفية نقطية ناعمة وتدرّج خفيف للـ Hero مع شارة حالة المنصة، شريط بحث محسّن، ورقائق اقتراح بحث سريعة (`Analyse`, `Algèbre`, `Algorithmique`...).
  - ترقية بطاقات الأطوار الثلاثة بلمسات لونية وأيقونات مميزة.
  - إضافة قسم **`Derniers ajouts validés`** لعرض آخر 6 موارد معتمدة مع معاينة فورية بنقرة واحدة عبر `ResourcePreviewModal` لبث الحياة في الصفحة الرئيسية.
  - ترقية بطاقات الشعب في صفحات `/cycles/:cycleId` بأيقونات تخصصية وترويسة ملوّنة حسب الطور.
- **تطوير صفحات التخصص والسداسي والمادة (`Specialization.jsx`, `Semester.jsx`, `Subject.jsx`, `ResourceCard.jsx`):**
  - عرض **عداد حي للموارد المتوفرة داخل كل مادة** في `Semester.jsx` عبر استعلام خفيف (`getSemesterResourceCounts`) بدل النقطة الزرقاء الموحدة.
  - تلوين شارات البطاقات وشريط علوي دقيق لكل فئة في `ResourceCard.jsx` لتمييز `Cours` و `TD` و `Examen` بنظرة واحدة.
  - عرض **الصور المصغرة الحقيقية لفيديوهات YouTube** (`mqdefault.jpg`) بدل المربع الرمادي الفارغ في `Subject.jsx`، مع Skeleton loading نظيف.
- **تحسين الخطوط والتنقل (`index.html`, `src/index.css`, `Layout.jsx`, `Navigation.jsx`):**
  - اعتماد خط **Plus Jakarta Sans**، واستبدال نص `Light mode / Dark mode` بأيقونة شمس/قمر أنيقة، وإضافة الطور في مسار التنقل (Breadcrumb).

---

## [v1.7.0] — 2026-12-23 — شعار جديد، نظام الإعجابات (`Utile`) والمشاهدات، وتطوير فضاء الطالب (`UniSpace`)

> **قاعدة البيانات:** تم تطبيق Migration `likes_bookmarks_views` ([202612230004_likes_bookmarks_views.sql](supabase/migrations/202612230004_likes_bookmarks_views.sql)) مباشرة على مشروع Supabase (`uwaymlwpeypeyrxjhrhv`).

### التعديلات والميزات المطبّقة
- **شعار UniShare جديد بالكامل ([public/favicon.svg](public/favicon.svg) + [src/components/BrandLogo.jsx](src/components/BrandLogo.jsx)):**
  - تصميم شعار متجهي حديث بتدرّج أزرق أنيق وحرف `U` هندسي مع نقطة مضيئة (إزالة المربع الأزرق المزدوج القديم) واعتماده في الهيدر والفوتر وصفحة المصادقة وأيقونة المتصفح.
- **نظام الإعجابات (`Utile` 👍) والمشاهدات (`👁`) والترتيب بالأفضل:**
  - إضافة جدولي `public.resource_likes` و `public.resource_bookmarks` وعمودي `likes_count` و `views_count` على `public.resources` مع Trigger تلقائي في مخطط `private` و RPC آمن لعدّ المشاهدات.
  - إضافة أزرار **Utile (👍)** و **Favori (🔖)** وعداد **المشاهدات (👁)** في بطاقات الموارد وفيديوهات YouTube وداخل نافذة المعاينة المدمجة (`ResourcePreviewModal.jsx`).
  - إضافة قائمة **ترتيب** في `Subject.jsx` (`Plus récents` / `Les plus appréciés`) حتى يتعرف الطالب فوراً على أفضل الملخصات والفيديوهات.
- **تطوير فضاء الطالب (`Profile.jsx` / UniSpace):**
  - إضافة قسم **Mes Favoris** لحفظ أفضل الملخصات والامتحانات للمراجعة وفتحها مباشرة بالمعاينة المدمجة.
  - إضافة قسم **Mes Modules** للوصول بنقرة واحدة لمواد السداسي الحالي للطالب.
  - إضافة **شريط إحصائيات شخصي** (`Favoris` / `Publiés` / `Votes Utile`) مع **شارات تحفيزية تلقائية** (`Contributeur` / `Contributeur Actif` / `Top Contributeur`).

---

## [v1.6.0] — 2026-12-23 — تطوير صفحة `À propos` (رسوم توضيحية + FAQ) وإضافة Footer للموقع

### التعديلات والميزات المطبّقة
- **رسوم توضيحية خفيفة (`src/components/AboutIllustrations.jsx`):**
  - إنشاء رسمين توضيحيين متجهيين (SVG) متوافقين مع الوضع الفاتح والداكن لشرح فكرة UniShare (عرض الحاسوب والهاتف معاً + مخطط خطوات العمل الثلاث: مشاركة ➔ تحقق ➔ وصول حر).
- **إعادة تصميم صفحة `src/pages/About.jsx`:**
  - إزالة رابط GitHub ورابط التبرع غير الفعّال بالكامل.
  - إضافة إحصائيات حقيقية حية من Supabase (عدد الشعب، المواد، والموارد المعتمدة).
  - إضافة قسم "كيف يعمل الموقع؟" وقسم الأسئلة الشائعة (`FAQ`) وأزرار توجيه فعّالة نحو التصفح والمشاركة.
- **إضافة تذييل سفلي متجاوب (`Footer`) في `src/components/Layout.jsx`:**
  - شريط سفلي أنيق يضم وصف المنصة وروابط سريعة للأطوار (`DEUST`, `Licence`, `Master`) والصفحات الرئيسية وحقوق UniShare.

---

## [v1.5.1] — 2026-12-23 — إصلاح معاينة PDF على الهاتف وتحديث شارة الإشعارات فوراً

### المشاكل التي تم إصلاحها
1. **ظهور زر `Open` بدل معاينة الـ PDF مباشرة على الهاتف (Android Chrome):**
   - السبب: متصفح Chrome على أندرويد لا يعرض ملفات الـ PDF الخام داخل `<iframe>` بل يبدّلها بزر `Open` (على عكس الحاسوب).
   - الإصلاح في [src/lib/previewUtils.js](src/lib/previewUtils.js) و [src/components/ResourcePreviewModal.jsx](src/components/ResourcePreviewModal.jsx): تمرير ملفات PDF و Word و PowerPoint تلقائياً عبر **Google Docs Viewer (`gview?embedded=true`)** على الهواتف لعرض الصفحات مباشرة داخل نافذة المعاينة، مع إضافة مؤشر تحميل وزر إعادة تحميل سريع (`Recharger`) في حال بطء الشبكة. *(ملاحظة: روابط Google Drive تعمل أصلاً عبر `/preview` على الهاتف والحاسوب).*
2. **بقاء شارة الإشعار الحمراء (`1`) بعد قبول أو رفض الملف حتى عمل Reload:**
   - الإصلاح في [src/lib/supabaseService.js](src/lib/supabaseService.js) و [src/components/Layout.jsx](src/components/Layout.jsx): إطلاق حدث `unishare:pending-changed` تلقائياً عند `approveUpload` و `rejectUpload` و `deleteUpload` و `uploadResource` ليُحدّث الهيدر العداد ويُخفي النقطة الحمراء فوراً بدون Reload.

---

## [v1.5.0] — 2026-12-23 — المرحلة 2: العارض المدمج، رتبة `moderator`، وأدوات الأدمن الكاملة

> **قاعدة البيانات:** تم تطبيق Migration `moderator_role_and_self_profile` ([202612230003_moderator_role_and_self_profile.sql](supabase/migrations/202612230003_moderator_role_and_self_profile.sql)) مباشرة على مشروع Supabase (`uwaymlwpeypeyrxjhrhv`) والتحقق عبر Advisors (صفر تحذيرات RLS أو Security Definer).

### التعديلات والميزات المطبّقة
- **عارض الملفات المدمج (In-App Preview Modal — تجربة أسرع بدون مغادرة UniShare):**
  - إنشاء [src/lib/previewUtils.js](src/lib/previewUtils.js) و [src/components/ResourcePreviewModal.jsx](src/components/ResourcePreviewModal.jsx).
  - الضغط على أي بطاقة ملف أو فيديو YouTube في `Subject.jsx` أو `AdminUploads.jsx` يفتح المعاينة فوراً داخل UniShare مع زر **Télécharger** مباشر (تحويل تلقائي لروابط Google Drive إلى `/preview` للمعاينة و `uc?export=download` للتحميل المباشر، وتضمين مشغّل YouTube وملفات PDF والصور من Supabase).
- **ترتيب وتفعيل الرتب (`student` → `moderator` → `admin`):**
  - إضافة دالتي `private.is_moderator_or_admin()` و `private.get_my_role()` في مخطط `private` غير المكشوف.
  - تحديث سياسات RLS بحيث يستطيع **`moderator`** نشر ملفاته مباشرة، ومعاينة وقبول/رفض وتعديل ملفات الطلاب، وحذف التعليقات المسيئة — مع إبقاء إدارة الحسابات والشعب والحذف النهائي حصراً لـ **`admin`**.
  - السماح للطالب بتحديث شعبته ومستواه (`specialization`, `level`) من `Profile.jsx` بأمان دون إمكانية تغيير رتبته (`role`) ودون أي تكرار لانهائي في RLS.
- **أدوات الأدمن والمشرف وتجربة الهاتف:**
  - `src/components/Layout.jsx`: إضافة **شارة تنبيه حمراء (Badge)** بعدد الملفات قيد الانتظار بجانب اسم الأدمن/المشرف.
  - `src/pages/AdminUploads.jsx`: إضافة **مؤشر مساحة تخزين Supabase Storage** وعداد الملفات الجاهزة للأرشفة إلى Google Drive + **تبويبات التصفية** (`En attente` / `Approuvés` / `Rejetés` / `Tous`) + **نافذة تعديل الملف قبل القبول** (`Modifier` / `Enregistrer & Approuver`) + **بطاقات مريحة للهاتف** + زر معاينة مدمج.
  - `src/pages/AdminUsers.jsx`: واجهة بطاقات للهاتف + بحث فوري + تسلسل رتب نظيف (`Étudiant` → `Modérateur` → `Administrateur`).
  - `src/pages/Subject.jsx`: إضافة زر حذف التعليقات لصاحب التعليق وللمشرفين/الأدمن.
  - `src/pages/Profile.jsx`: إمكانية تغيير الشعبة والسداسي للطالب + دعم مساحة الإشراف لرتبة `moderator`.

---

## [v1.4.0] — 2026-12-23 — المرحلة 1: الأداء وتجربة الهاتف والروابط الخارجية

> **قاعدة البيانات:** تم تطبيق Migration `allow_external_resource_links` ([202612230002_allow_external_resource_links.sql](supabase/migrations/202612230002_allow_external_resource_links.sql)) مباشرة على مشروع Supabase (`uwaymlwpeypeyrxjhrhv`).

### التعديلات والتحسينات المطبّقة
- **الأداء (Performance Optimization):**
  - استبدال طلبات `createSignedUrl` المتعددة بطلب دفعي واحد **`createSignedUrls()`** في `src/lib/supabaseService.js` (طلب شبكة واحد بدل N طلبات لكل ملف في صفحة المادة ولوحة الأدمن).
  - إضافة **ذاكرة مؤقتة (In-Memory Cache)** لمدة 60 ثانية لقائمة الشعب `getFilieres` مع مسح فوري عند أي تعديل/حذف لتسريع التنقل بين الصفحات.
  - تفعيل **Code Splitting (`React.lazy` + `Suspense`)** في `src/App.jsx` لفصل صفحات الإدارة والمصادقة والمواد عن الحزمة الأولية (`Home`).
- **تجربة الهاتف والوصول السريع (Mobile-First UX):**
  - إضافة بطاقة اختصار شخصي في `src/pages/Home.jsx` للطالب المسجّل (**Accès rapide : Mes modules**) حسب شعبته ومستواه، وبطاقات واضحة للأطوار الثلاثة (**DEUST / Licence / Master**) تحت خانة البحث مباشرة.
  - إضافة **تبويبات تصفية سريعة مع عدّاد** (`Tout / Cours / TD / Examens / Vidéos`) في `src/pages/Subject.jsx` لتقليل التمرير الطويل على الهاتف.
- **دعم الروابط الخارجية للملفات الكبيرة (حماية مساحة 1GB المجانية):**
  - تحديث قيد `resources_file_or_link` في Supabase للسماح بروابط خارجية (`Google Drive / OneDrive / Mega`) في `courses`, `td`, `exams`.
  - إضافة خيار التبديل بين **Fichier (≤ 50 Mo)** و **Lien externe (Drive / Mega)** في نموذج الرفع داخل `src/pages/Subject.jsx` وتحديث `ResourceCard.jsx` و `ResourceDetail.jsx` لفتح الروابط الخارجية بزر **Ouvrir**.

---

## [v1.3.0] — 2026-12-23 — مزامنة المواد والأمان في Supabase

> **ملاحظة:** تم تطبيق تحديثات قاعدة البيانات مباشرة على مشروع Supabase (`uwaymlwpeypeyrxjhrhv`) عبر Migration باسم `sync_subjects_and_security_fixes` (ملف [202612230001_sync_subjects_and_fixes.sql](supabase/migrations/202612230001_sync_subjects_and_fixes.sql)). يتبقى عمل `git commit` و `git push` لرفع تعديلات الواجهة إلى GitHub/Vercel.

### المشاكل التي تم اكتشافها في المراجعة
1. **المواد (`Modules`) كانت محلية فقط (`localStorage`):** أي مادة يضيفها أو يعدلها الأدمن في `Semester.jsx` لم تكن تظهر لبقية الطلاب على الأجهزة الأخرى.
2. **تداخل الملفات والتعليقات بين الشعب (`MIP` و `MIPC`):** `getSubjectApprovedResources` و `fetchSubjectComments` كانتا تصفيان بـ `subject_id` فقط دون `specialization_id` و `semester_id`.
3. **روابط البحث المعطّلة لشعب Licence و Master:** نتائج البحث في `Home.jsx` لم تكن تمرر `?cycle=...`، مما كان يعيد المستخدم للصفحة الرئيسية `/` عند فتح شعب أو مواد الإجازة والماستر. كما كان البحث وقائمة التسجيل تعتمدان على مصفوفة `mockSpecializations` الثابتة بدل بيانات Supabase.
4. **صفحة تفاصيل المورد (`ResourceDetail.jsx`) معطّلة مع Supabase:** كانت تقرأ من `localStorage` فقط، وزر التحميل كان بدون رابط.
5. **ثغرات وتحذيرات Supabase Security & Performance Advisors:**
   - دوال `SECURITY DEFINER` (`public.is_admin()` و `public.create_profile_for_user()`) كانت قابلة للاستدعاء عبر PostgREST RPC من `anon` و `authenticated`.
   - 6 تحذيرات `multiple_permissive_policies` على جداول `profiles`, `resources`, `comments`, `filieres`.
   - 2 تحذير `unindexed_foreign_keys` على `comments.user_id` و `resources.reviewed_by`.
   - تشابه `username` عند تسجيل طالب جديد كان يُسقط الـ Trigger برسالة خطأ غامضة.
   - بقاء ملفات يتيمة في Storage عند فشل الحفظ في جدول `resources`.
6. **ملاحظات واجهة:** عدم ظهور سبب رفض الملف للطالب في `Profile.jsx`، خلط العربية والفرنسية في نموذج الرفع وبطاقة التحميل، غياب حقل `modulesCount` في `AdminFilieres.jsx`، وعنوان/أيقونة قديمة في `index.html`.

### الإصلاحات والتعديلات المطبّقة
- **قاعدة البيانات (Supabase Migration `202612230001_sync_subjects_and_fixes.sql` — مطبّقة ومُتحقّق منها):**
  - إنشاء جدول `public.subjects` مرتبط بـ `public.filieres` (`ON DELETE CASCADE`) وتعبئته بـ **83 مادة** للـ DEUST و Licence و Master، مع سياسات RLS للقراءة العامة والإدارة للأدمن فقط.
  - نقل دالة `is_admin()` إلى مخطط خاص غير مكشوف (`private.is_admin()`) وإلغاء صلاحية `EXECUTE` على `public.create_profile_for_user()` من `public/anon/authenticated`.
  - جعل `create_profile_for_user()` آمنة ضد تكرار `username` (إضافة لاحقة قصيرة فريدة تلقائياً عند التعارض).
  - توحيد سياسات RLS لإزالة جميع تحذيرات `multiple_permissive_policies` (من 6 تحذيرات إلى **0**).
  - إضافة فهارس المفاتيح الأجنبية الناقصة `comments_user_id_idx` و `resources_reviewed_by_idx` (من تحذيرين إلى **0**).
  - إضافة عمودي `specialization_id` و `semester_id` وفهرس مركّب لجدول `public.comments`.
  - تحديث سياسة حذف `storage.objects` للسماح بتنظيف الملفات اليتيمة تلقائياً إذا فشل الحفظ في جدول `resources`.
- **طبقة الخدمات (`src/lib/supabaseService.js`):**
  - إضافة CRUD كامل للمواد السحابية (`getAllSubjects`, `getSemesterSubjects`, `createSubject`, `renameSubject`, `removeSubject`).
  - تصفية الموارد والتعليقات بـ `(specialization_id, semester_id, subject_id)`.
  - إضافة `getResourceById(resourceId)` وتنظيف تلقائي للملفات اليتيمة في `uploadResource`.
  - تمرير `emailRedirectTo` في `signUpUser`.
- **الواجهات والمكوّنات:**
  - `src/pages/Semester.jsx`: ربط كامل للمواد بـ Supabase + مزامنة حالة الأدمن عبر `getActiveProfile()`.
  - `src/pages/Subject.jsx`: جلب المادة والموارد والتعليقات السحابية بنطاقها الكامل + توحيد نصوص نموذج الرفع بالفرنسية.
  - `src/pages/Home.jsx`: بحث وإحصائيات ديناميكية من Supabase (`filieres` + `subjects` + `resources`) وإصلاح جميع روابط `?cycle=...` وتصحيح تحديث حالة المستخدم عند انتهاء الجلسة.
  - `src/pages/ResourceDetail.jsx`: جلب تفاصيل المورد من Supabase وتفعيل زر التحميل/فتح الفيديو.
  - `src/components/Navigation.jsx`: جلب أسماء الشعب والمواد ديناميكياً من Supabase لمسار التنقل (Breadcrumbs).
  - `src/components/ResourceCard.jsx`: توحيد زر التحميل (`Télécharger`) مع فتح آمن في تبويب جديد وربط العنوان بصفحة التفاصيل.
  - `src/pages/Auth.jsx`: تحميل قائمة الشعب ديناميكياً من Supabase في نموذج إنشاء الحساب.
  - `src/pages/AdminFilieres.jsx`: إضافة حقل `modulesCount` وتقفيل `cycleId` أثناء تعديل شعبة قائمة.
  - `src/pages/Profile.jsx`: عرض سبب الرفض (`Motif du refus`) للطلاب + عرض اسم الشعبة الفعلي من Supabase.
  - `index.html`: تصحيح الأيقونة إلى `/favicon.svg` واللغة إلى `fr` والعنوان إلى `UniShare`.

---

## [v1.2.0] — 2026-11-02 — فصل الأطوار وإدارة الشعب السحابية

| Commit | الوصف |
| --- | --- |
| `aa62a40` | Fix filiere sync and migrate subject catalog (`202611040001_refresh_filiere_catalog.sql`) |
| `8c636a2` | Separate DEUST and Licence, restrict Licence to S5-S6, add Filière management for Admin |
| `e241444` | Add admin filiere management (`AdminFilieres.jsx` + `202611030001_manage_filieres.sql`) |
| `d5597ad` | Adjust cycle semesters and fix profile policy (`202611020001_fix_profile_role_policy.sql`) |
| `7711ff4` | Improve email recovery and clear lint errors (إعادة تعيين كلمة المرور + إعادة إرسال التفعيل) |
| `bb6768e` | Remove demo learning resources |

### أبرز التغييرات
- فصل طور **DEUST** (`S1–S4`: MIP, MIPC, BCG, GE-GM) عن **Licence LST** (`S5–S6` فقط) و **Master MST**.
- إضافة جدول `public.filieres` وإمكانية إضافة/تعديل/حذف الشعب من داخل الموقع للمشرف.
- إصلاح خطأ التكرار اللانهائي (Recursive RLS) عند تعديل رتب المستخدمين في `profiles`.
- إضافة تدفق استرجاع كلمة المرور وإعادة إرسال رابط تأكيد البريد الإلكتروني في `Auth.jsx`.

---

## [v1.1.0] — 2026-11-02 — الانتقال الكامل إلى السحابة (Supabase + Brevo + Vercel)

| Commit | الوصف |
| --- | --- |
| `91ba1b4` | Connect UniShare to Supabase (`202611010001_initial_schema.sql` + `supabaseService.js`) |

### أبرز التغييرات
- إنشاء قاعدة بيانات Supabase (`profiles`, `resources`, `comments`) وحاوية التخزين الخاصة `unishare-resources` (بحد أقصى 50MB للملف).
- ربط تسجيل الدخول بالبريد الإلكتروني مع خدمة **Brevo SMTP** لإرسال رسائل تأكيد الحساب (بعد تعطيل حظر IP لمفاتيح SMTP واستخدام login الصحيح).
- ربط رفع الملفات، المراجعة الإدارية (`AdminUploads`), إدارة المستخدمين (`AdminUsers`), ومساهمات الملف الشخصي (`Profile`) بسحابة Supabase.
- ربط النشر على **Vercel** بمتغيرات البيئة `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY`.

---

## [v1.0.0] — 2026-06-18 إلى 2026-06-24 — النسخة الأولية (Local MVP)

| Commit | الوصف |
| --- | --- |
| `8ac0008` | Add GitHub link to About page |
| `6526130` | Add dynamic subject management (localStorage) |
| `99ff03f` / `ed95f1c` | Admin panel: user roles & upload deletion |
| `07181bb` | Admin panel added |
| `6b2a9f6` | Fix Vercel SPA routing (`vercel.json`) |
| `af85dfb` | Initial commit: UniShare UI + Search bar |

---

## قائمة تحقق للمستقبل (Backlog)
- [ ] عمل `npm run build` و `git commit` + `git push` لرفع تعديلات `v1.3.0` إلى GitHub/Vercel.
- [ ] (اختياري) حذف الملفات القديمة غير المستخدمة (`src/pages/TeacherLessons.jsx`، صور القالب الافتراضية في `src/assets/`، ومجلد `public/uploads/`، وحزمة `autoplay` من `package.json`).
- [ ] (اختياري) تفعيل **Leaked Password Protection** في Supabase Auth (متاح عند الترقية إلى خطة Pro).
- [ ] (اختياري) تقسيم حزمة البناء (Code Splitting) في Vite لتقليص حجم ملف JS الرئيسي.
