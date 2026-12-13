<p align="center">
  <a href="http://localhost:21413/?lang=ar"><img src="branding/showcase/cover-ar.svg" width="100%" alt="غيل للمشاريع — المبادرات وإدارة المشاريع"></a>
</p>

<p align="center" dir="rtl"><strong>خطّط للعمل وحدّد أسباب التعطّل.</strong><br>
يحدّد مسؤول التنفيذ المهام المتوقفة في المبادرة ويوضّح سبب بقاء المشروع معرّضًا للخطر رغم اكتمال مهامه.</p>

<p align="center" dir="rtl">
  <a href="http://localhost:21410/login?culture=ar-OM"><strong>افتح التجربة المحلية ←</strong></a> ·
  <a href="docs/ar/quickstart.md"><strong>شغّل التطبيق محليًا ←</strong></a>
</p>

<p align="center" dir="rtl">
  <a href="http://localhost:21413/?lang=ar">موقع التطبيق</a> ·
  <a href="docs/ar/product.md">جولة في التطبيق</a> ·
  <a href="http://localhost:21413/docs/ar/">الدليل المحلي</a> ·
  <a href="DEVELOPMENT.md">دليل المطوّر</a>
</p>

<p align="center">
  <a href="https://github.com/GhaylStack/ghayl-projects/actions/workflows/ci.yml"><img alt="Product CI" src="https://github.com/GhaylStack/ghayl-projects/actions/workflows/ci.yml/badge.svg?branch=codex%2Fprojects-release"></a>
</p>

<p align="center"><strong>العربية</strong> · <a href="README.md">English</a> · <a href="RELEASE-CHECKLIST.md">نسخة تطوير خاصة</a></p>

<div dir="rtl" lang="ar">

## استكشف غيل للمشاريع

[![غيل للمشاريع · المبادرات وإدارة المشاريع](site/showcase/ar.webp)](site/showcase/ar.webp)

<p align="center" dir="rtl">
  <a href="site/showcase/en.webp">English</a> ·
  <a href="site/showcase/ar.webp">العربية</a> ·
  <a href="docs/ar/architecture.md">بنية النظام</a>
</p>

استخدم **لوحة الإدارة** لإعدادات المستأجر و**لوحة المؤسسة** للعمل اليومي. افتح [`/projects`](http://localhost:21410/projects) بعد تسجيل الدخول.

### جرّب التطبيق في المتصفح

تعمل روابط التجربة المحلية أثناء تشغيل خدماتها على هذا الجهاز. سجّل الدخول بحساب اختبار واستخدم بيانات تجريبية فقط.

اربط اعتماد الخطة بإنهاء المسح وتحقّق من رفض الربط العكسي، ثم أتمّ المسح وتأكد من إتاحة الاعتماد.

## ما الذي يمكنك إنجازه؟

| المجال | جرّب بنفسك |
| --- | --- |
| المحافظ | افصل العمل المشترك عن خطط الوحدات المقيّدة |
| التبعيات | تتبّع المهمة المتوقفة إلى متطلبها ومسؤوله |
| المعالم | قارن الموعد المعدّل بالموعد الأصلي |
| حالة المشروع | راجع سجل المخاطر وأصحاب التحديثات مهما بلغت نسبة الإنجاز |
| الأثر | قارن القياس المؤرّخ بالقيمة المستهدفة |

[دليل الاستخدام](docs/ar/product.md) · [القيود الحالية](docs/ar/known-limitations.md) · [خطة التطوير](docs/ar/roadmap.md)

### من المسح إلى اعتماد الخطة

لكل مهمة متطلب سابق واحد في المحفظة نفسها وإتمامها نهائي. لا يمنح اسم المسؤول أو معرّف العضو صلاحيات. تتسع كل محفظة لمئة مبادرة و300 مشروع و1500 مهمة و1000 تحديث و1000 قياس.

![من المسح إلى اعتماد الخطة · المبادرة · المشاريع · المهام · التبعية · التقدّم](branding/showcase/request-ar.svg)

## بنية النظام

![تتصل لوحة الإدارة ولوحة المؤسسة والهاتف الاختياري بواجهة الخادم](branding/showcase/architecture-ar.svg)

تتصل واجهتا الويب بخادم ASP.NET Core 11 الذي يعزل المستأجرين ويتحقق من الصلاحيات. تُحفظ البيانات في PostgreSQL والملفات في RustFS ويُستخدم Valkey للتخزين المؤقت. ينسّق Aspire تشغيل الخدمات محليًا.

[تعرّف على بنية التطبيق](docs/ar/architecture.md)

## ابدأ العمل · غيل للمشاريع

### 1. جهّز بيئة العمل

استخدم نسخة المصدر المجهزة التي تتضمن الحل والترحيل. ثبّت حزمة تطوير ‎.NET بالإصدار 11.0.101 وNode.js بالإصدار 26.14.0 وشغّل Docker بحاويات لينكس.

شغّل Docker أولًا. احتفظ بنسخة احتياطية من البيانات الدائمة والمفاتيح قبل الترقية.

### 2. افحص نسخة المصدر وشغّلها

من جذر المستودع في PowerShell، افحص المتطلبات ثم شغّل Aspire.

~~~powershell
.\run-local.cmd -CheckOnly
if ($LASTEXITCODE) { throw "Preflight" }
.\run-local.cmd
~~~

- Windows · `.\run-local.cmd`
- Bash · `bash run-local.sh`
- رابط لوحة المؤسسة الافتراضي · `http://localhost:5174/projects` · راجع المنفذ المخصص في Aspire.

### 3. اضبط صلاحيات الوصول

تظهر المحفظة الافتراضية لجميع من يملك صلاحية عرض المشاريع في المستأجر. اختر وحدة مصرحًا بها قبل إدخال عمل مقيّد. لكل وحدة صلاحيات ورقم مراجعة مستقلان.

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

## جودة الإصدار والتحقق

[GitHub Actions](https://github.com/GhaylStack/ghayl-projects/actions) · [معايير القبول](docs/ACCEPTANCE.md) · [أدلة الاختبار](docs/TEST-EVIDENCE.md) · [قائمة الإصدار](RELEASE-CHECKLIST.md)

قبل النشر، راجع [القيود المعروفة](KNOWN-LIMITATIONS.md) و[دليل النشر الآمن](docs/DEPLOY-HTTPS.md). تحقّق من إعدادات الأسرار والنسخ الاحتياطي والاستعادة في بيئة التشغيل المستهدفة.

## الأدلة والمجتمع

| المهمة | الدليل |
| --- | --- |
| البدء وحل المشكلات | [المقدمة](docs/ar/introduction.md) · [التشغيل السريع](docs/ar/quickstart.md) · [دليل ويندوز](docs/WINDOWS-LOCAL.md) |
| استخدام التطبيق | [دليل الاستخدام](docs/ar/product.md) · [الدليل المحلي](http://localhost:21413/docs/ar/) |
| التطوير والاختبار | [التطوير](docs/ar/development.md) · [الاختبارات](docs/ar/testing.md) |
| النشر والاستعادة | [النشر](docs/ar/deployment.md) · [التقدّم](PROGRESS.md) |
| الإبلاغ عن مشكلة | [المشكلات](https://github.com/GhaylStack/ghayl-projects/issues) · [الأمان](SECURITY.md) |

لبناء الدليل المحلي استخدم `npm install --ignore-scripts` ثم `npm run docs:build`. افتح `site/index.html`.

[دراسة المنافسين](docs/research/competitors.md) · [حالة التحقق](docs/TEST-EVIDENCE.md) · [GhaylStack 1.1.0](https://github.com/GhaylStack/ghaylstack/tree/8de49efb83121816f5842628946ce6a6096fc94b)

[رخصة MIT](LICENSE) · [NOTICE](NOTICE) · [إشعارات الأطراف الأخرى](THIRD-PARTY-NOTICES.md)

احتفظ بالرخصة الأصلية وملف الإشعارات وإشعارات الأطراف الأخرى وتراخيص الخطوط عند توزيع المصدر.

</div>
