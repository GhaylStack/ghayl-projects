# الاختبارات

نفّذ الفحوص على نسخة مصدر واحدة مع تشغيل Docker لاختبارات التكامل.

## الفحوص المحددة

```sh
dotnet build src/GhaylProjects.slnx -c Release -warnaserror
dotnet test src/Tests/Projects.Tests/Projects.Tests.csproj -c Release
dotnet test src/Tests/Architecture.Tests/Architecture.Tests.csproj -c Release
dotnet test src/Tests/Integration.Tests/Integration.Tests.csproj -c Release --filter "FullyQualifiedName~ProjectsWorkspaceHttpTests"
npm ci --prefix clients/dashboard
npm run build --prefix clients/dashboard
npm run lint --prefix clients/dashboard
cd clients/dashboard
npx --no-install playwright install chromium
npm run test:e2e -- --project=chromium tests/projects/workspace.spec.ts
```

يُنفذ الأمران الأخيران داخل مجلد لوحة المؤسسة. تحاكي اختبارات Playwright استجابات الخادم. للتحقق من الحفظ الفعلي شغّل اختبارات التكامل وكرّر الخطوات في [التطبيق المحلي](quickstart.md).

## القبول اليدوي

1. اربط اعتماد الخطة بإنهاء المسح وتحقّق من رفض الربط العكسي، ثم أتمّ المسح وتأكد من إتاحة الاعتماد.
2. سجّل الدخول بمستأجر آخر وتأكد من تعذر قراءة السجل الأول. كرّر الكتابة دون الصلاحية اللازمة وتحقق من الرفض.
3. أعد التحميل بعد إعادة تشغيل الخادم. اختبر اتجاه العربية والإنجليزية والمظهرين وعرض الهاتف ومؤشر التركيز بلوحة المفاتيح.

وثّق معرّف النسخة ورابط التشغيل والنتائج والفحوص المتجاوزة. يعرض الدليل أوامر الاختبار والسلوك المتوقع. تحقّق من النتائج في [GitHub Actions](https://github.com/GhaylStack/ghayl-projects/actions).

## المتصفح مع خادم فعلي

استخدم قاعدة تطوير فارغة ومعزولة. اضبط اتصال القاعدة ومفتاح التوقيع وكلمات مرور تجريبية قوية ومؤقتة خارج Git. شغّل DbMigrator بالأمر `apply --seed` ثم `seed-demo`. شغّل الخادم على `http://127.0.0.1:5098` ولوحة المؤسسة بالأمر `VITE_API_BASE_URL=http://127.0.0.1:5098 npm run dev --prefix clients/dashboard -- --port 5177`. نفّذ من الجذر `node scripts/live-projects.mjs` بقيمة Seed__DemoPassword نفسها. يكتب الاختبار بيانات تجريبية في محفظة Acme الفارغة ويتطلب قاعدة جديدة لكل تشغيل. يتحقق من الدخول وتأجيل مَعلم وحفظ المرشح وتنزيل تقرير وتقريرَي مخاطر وإعادة التحميل بالعربية بعد اكتمال المهام.
