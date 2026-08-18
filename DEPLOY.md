# نشر الباك-اند الحقيقي (Node.js + PostgreSQL)

اتبنى واتفحص فعليًا (شغّلت PostgreSQL حقيقي وسجلت دخول وعملت CRUD كامل قبل ما أديهولك). اللي فاضل بس إنك تنشره على استضافة حقيقية — ده محتاج حسابك إنت.

## الخطوات (Render + Neon — كلاهما ليهم باقة مجانية)

### 1. قاعدة البيانات (Neon)
1. روح https://neon.tech → اعمل حساب → **New Project**.
2. هتاخد **Connection string** جاهز (يبدأ بـ `postgres://...`). خزّنه.
3. من أي جهاز عندك فيه `psql` أو من الـ SQL editor بتاع Neon نفسه، شغّل ملف `schema.sql` المرفق (انسخ محتواه والصقه ونفّذه، أو `psql "$DATABASE_URL" -f schema.sql`).

### 2. رفع الكود على GitHub
1. اعمل repo جديد على GitHub.
2. ارفع المجلد ده كله (فيه `.gitignore` جاهز يستثني `node_modules` و `.env`).

### 3. الاستضافة (Render)
1. https://render.com → **New → Web Service** → اربطه بالـ repo بتاعك.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. في **Environment Variables** ضيف:
   - `DATABASE_URL` = نفس اللي جبته من Neon
   - `SESSION_SECRET` = قيمة عشوائية طويلة (نفّذ محليًا: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
   - `NODE_ENV` = `production`
5. Deploy.

### 4. تعبئة البيانات الأولية (مرة واحدة بس)
بعد أول Deploy ناجح، شغّل seed مرة واحدة (من Render Shell أو من جهازك مع نفس `DATABASE_URL`):
```
DATABASE_URL="..." SESSION_SECRET="..." SEED_ADMIN_USERNAME="mohamed.ia" SEED_ADMIN_PASSWORD="220419@" node seed.js
```
ده هيعمل حساب الأدمن (بباسورد مشفرة بـ bcrypt، مش نص صريح) ويزرع بيانات الـCV الحقيقية.

**مهم:** غيّر الباسورد من لوحة الأدمن نفسها (زرار "Change password") بعد أول تسجيل دخول، وامسح متغيرات `SEED_ADMIN_*` من إعدادات الاستضافة بعد كده.

### 5. جرّب
- افتح رابط الموقع اللي هيديهولك Render → المفروض تلاقي البورتفوليو شغال عادي من غير تسجيل دخول.
- دوس **Admin** → سجّل دخول بـ `mohamed.ia` / كلمة المرور بتاعتك → جرّب تضيف/تعدّل حاجة.

## اللي اتعمل وانفحص فعليًا قبل التسليم
- شغّلت PostgreSQL حقيقي جوه بيئة الاختبار وطبّقت `schema.sql` عليه.
- شغّلت `seed.js` فعليًا وعمل حساب أدمن (bcrypt hash حقيقي) وزرع كل بيانات الـCV.
- شغّلت السيرفر واختبرت:
  - القراءة العامة من غير تسجيل دخول ✅
  - محاولة كتابة من غير تسجيل دخول → 401 مرفوضة ✅
  - تسجيل دخول ببيانات غلط → 401 ✅
  - تسجيل دخول صح → session cookie حقيقي HTTP-only ✅
  - إضافة/تعديل/نشر/إلغاء نشر/حذف عنصر → كل حاجة بترجع فورًا في الـAPI العام أو بتختفي ✅
  - رفع ملف (صورة) وتخزينه والوصول له ✅
  - تغيير إعدادات الموقع (زي رابط الـCV) ✅
  - سجل النشاطات (activity log) بيتسجل صح ✅
  - إعادة الترتيب (reorder) ✅
  - تسجيل الخروج → الجلسة بتتقفل فعليًا ✅
- لقيت وصلحت باگين حقيقيين أثناء الاختبار (ترتيب الـroutes في Express كان بيخلي `/admin/upload` و `/admin/settings/:key` و `/admin/activity` تتلخبط مع الـ route العام `/admin/:collection`) — اتصلحوا واتأكد إنهم شغالين صح بعد الإصلاح.

## اللي اتضاف في الجولة دي (Licenses / Dashboards / Datasets)
- قسم **Licenses** كامل (عام + إدارة) بجانب الشهادات.
- قسم **Dashboard Portfolio** عام، وكل Dashboard بيفتح "Dashboard Detail Modal" فيه الوصف، الهدف، السياق، الأدوات، فترة/مصدر البيانات، Power BI embed (لو موجود) أو الصور، Aspects، KPIs، Insights، Business Value، والمهارات — كل ده بيانات حقيقية من قاعدة البيانات مش hardcoded.
- **Dashboard Aspects / KPIs / Insights**: مرتبطة بالـ Dashboard بتاعها عن طريق `parent_id` حقيقي في الداتابيز (مش تكرار للسجل)، ولها CRUD كامل من جوه نفس مودال الداشبورد.
- **Datasets**: قسم خاص بالأدمن بس، وأثناء الاختبار لقيت وصلحت ثغرة حقيقية — كان ممكن يتحفظ Dataset بحالة "منشور" افتراضيًا لو حقل النشر متبعتش أصلًا في الطلب، وكمان الـ API العام كان بيقدر يوصله نظريًا. اتصلحت من طبقتين: (1) أي Dataset بيتعمل بيتفرض عليه `published=false` من السيرفر نفسه بغض النظر عما يُرسل، (2) الـ endpoint العام `/api/public/datasets` بقى مرفوض تمامًا (404) بصرف النظر عن حالة النشر — يعني الـ Datasets مش هتظهر عالعامة تحت أي ظرف.

## اختبار حقيقي اتعمل على الجزء ده (مش مجرد وصف)
- زائر مجهول: لا يقدر يضيف/يعدّل/يحذف License أو Dashboard أو أي حاجة تانية (401 اتأكد فعليًا).
- تسجيل دخول أدمن حقيقي → إضافة License، Dashboard، Aspect، KPI، Insight، Dataset، تعديلهم، نشر/إلغاء نشر، حذف.
- تأكدت إن حذف Dashboard بيمسح الـ Aspects/KPIs/Insights بتاعته تلقائيًا (cascade delete حقيقي في قاعدة البيانات، مفيش سجلات يتيمة).
- تأكدت إن كل الأقسام القديمة (Experience, Certifications, Skills, Projects, Education, Achievements, Contact Links, Settings, Activity Log) لسه شغالة زي ما هي.

- تعمل حساب Neon و Render (مجانيين) وتربط الكود — دي خطوة لازم تتم من عندك، مقدرش أعملها من هنا.
- بعد أول نشر، تشغّل `seed.js` مرة واحدة، وتغيّر الباسورد من الأدمن بانل.
- لو عايز أضيف واجهات مخصصة زيادة (زي Licenses / Dashboards / KPIs / Insights بشكل مودالات خاصة بدل المحرر العام) — الـ API بتاعهم شغال فعليًا دلوقتي (نفس النظام العام)، بس مفيش لسه فورم مخصص ليهم في الواجهة؛ قولي لو عايزهم وهضيفهم.
