# التطوير

ابنِ المنتج في نسخة مصدر مكتملة وطابق قواعد الخادم مع لغتَي لوحة المؤسسة.

## مرجع المصدر

[GhaylStack 1.1.0](https://github.com/GhaylStack/ghaylstack/tree/8de49efb83121816f5842628946ce6a6096fc94b) · `8de49efb83121816f5842628946ce6a6096fc94b`

تولّد مرحلة التجهيز الحل المستقل وتطبّق سكربت دمج المنتج وتوثّق مرجع المصدر في `.ghayl-foundation.json`. اعمل في فرع منفصل واحتفظ بالمصدر المولّد وإشعارات الرخص.

```sh
dotnet restore src/GhaylProjects.slnx
dotnet build src/GhaylProjects.slnx -c Release -warnaserror
npm ci --prefix clients/dashboard
npm run build --prefix clients/dashboard
npm run lint --prefix clients/dashboard
```

## إجراء تعديل

1. ابدأ بحالة اختبار تكشف المشكلة في `src/Tests/Projects.Tests`.
2. اجعل التحقق من صلاحيات المستأجر وصحة البيانات داخل وحدة الخادم `Modules.Projects`. يحفظ صف JSONB بيانات كل محفظة بمفتاح المستأجر والوحدة. يرمز المعرّف الصفري داخليًا للمحفظة المشتركة. يحمي رقم المراجعة الصف كله. عند الخطأ 409 أعد التحميل قبل التعديل حتى لو غيّر المستخدم الآخر سجلًا مختلفًا.
3. حدّث الصفحة ونصوص اللغتين معًا واختبر التنقل بلوحة المفاتيح بعرض شاشة هاتف. `clients/dashboard/src/pages/projects/page.tsx`
4. اربط اعتماد الخطة بإنهاء المسح وتحقّق من رفض الربط العكسي، ثم أتمّ المسح وتأكد من إتاحة الاعتماد.

## بناء هذا الدليل

```sh
npm install --ignore-scripts
npm run docs:build
```

ينشئ التثبيت الأول ملف قفل الحزم في الجذر. عند توفره استخدم npm ci --ignore-scripts. يستعمل المولّد marked 17.0.5 والأصول المحلية وينسخ خط تجوّل مع رخصة OFL عند توفره وإلا يستخدم خط النظام. افتح site/index.html واختبر البحث وتبديل اللغة والمظهر.
