# UniShare — سجل التغييرات والإصلاحات (Changelog & Project Log)

هذا الملف يوثّق تاريخ تطوير منصة **UniShare**، الإصدارات، أبرز الـ Commits، المشاكل التي تم اكتشافها، والإصلاحات المطبّقة على الكود وقاعدة بيانات **Supabase**.

---

## [v1.3.0] — 2026-12-23 *(قيد الحفظ في Git — التغييرات المحلية + قاعدة البيانات مفعّلة)*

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
