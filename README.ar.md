# غيل للمشاريع

[English](README.md) · [GitHub](https://github.com/GhaylStack/ghayl-projects) · [Actions](https://github.com/GhaylStack/ghayl-projects/actions)

يحدّد مسؤول التنفيذ المهام المتوقفة في المبادرة ويوضّح سبب بقاء المشروع معرّضًا للخطر رغم اكتمال مهامه.

**نسخة تطوير خاصة** · المبادرات وإدارة المشاريع · `/projects`

## التشغيل المحلي

استخدم نسخة المصدر المجهزة التي تتضمن الحل والترحيل. ثبّت حزمة تطوير ‎.NET بالإصدار 11.0.101 وNode.js بالإصدار 26.14.0 وشغّل Docker بحاويات لينكس.

- Windows · `.\run-local.cmd`
- Bash · `bash run-local.sh`
- رابط لوحة المؤسسة الافتراضي · `http://localhost:5174/projects` · راجع المنفذ المخصص في Aspire.

تشترك المؤسسة المستأجرة في مساحة عمل واحدة. امنح الصلاحيات لمن يحق له الاطلاع على كامل سجلاتها فقط.

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

## أول تجربة

اربط اعتماد الخطة بإنهاء المسح وتحقّق من رفض الربط العكسي، ثم أتمّ المسح وتأكد من إتاحة الاعتماد.

لكل مهمة متطلب سابق واحد داخل المشروع وإتمامها نهائي. لا يمنح اسم المسؤول صلاحيات. الحد 100 مبادرة و300 مشروع و1500 مهمة و1000 تحديث لكل مستأجر.

## الدليل

[مقدمة](docs/ar/introduction.md) · [التشغيل السريع](docs/ar/quickstart.md) · [دليل الاستخدام](docs/ar/product.md) · [المعمارية](docs/ar/architecture.md) · [التطوير](docs/ar/development.md) · [الاختبارات](docs/ar/testing.md) · [النشر](docs/ar/deployment.md) · [القيود المعروفة](docs/ar/known-limitations.md) · [خطة التطوير](docs/ar/roadmap.md)

لبناء الدليل المحلي استخدم `npm install --ignore-scripts` ثم `npm run docs:build`. افتح `site/index.html`.

[دراسة المنافسين](docs/research/competitors.md) · [حالة التحقق](docs/TEST-EVIDENCE.md) · [GhaylStack 1.1.0](https://github.com/GhaylStack/ghaylstack/tree/8de49efb83121816f5842628946ce6a6096fc94b)

احتفظ بالرخصة الأصلية وملف الإشعارات وإشعارات الأطراف الأخرى وتراخيص الخطوط عند توزيع المصدر.
