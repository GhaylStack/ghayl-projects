# التشغيل السريع

شغّل الخدمات محليًا وافتح لوحة المؤسسة باستخدام مستأجر تجريبي.

## المتطلبات

.NET SDK 11.0.101 · Node.js 26.14.0 · Docker (Linux) · Git

```sh
git clone --branch codex/projects-release https://github.com/GhaylStack/ghayl-projects.git
cd ghayl-projects
dotnet --version
node --version
docker info
```

تحقّق من وجود ملف الحل `src/GhaylProjects.slnx` والترحيل `InitialProjects`. إذا غاب أحدهما فاستخدم نسخة المصدر المكتملة بعد نجاح سير العمل Prepare foundation قبل التشغيل.

## اختر طريقة تشغيل واحدة

- Windows PowerShell · `.\run-local.cmd`
- Linux / macOS · `bash run-local.sh`

افتح رابط لوحة Aspire الظاهر في الطرفية وانتظر اكتمال DbMigrator ثم افتح رابطَي لوحة المؤسسة وواجهة البرمجة من قائمة الموارد. اعتمد المنافذ الفعلية هناك قبل القيم الافتراضية التالية.

| المورد | مثال محلي |
| --- | --- |
| Dashboard | `http://localhost:5174/projects` |
| Admin | `http://localhost:5173` |
| API (HTTPS) | `https://localhost:7030/api/v1/projects/workspace` |
| API (HTTP) | `http://localhost:5030/api/v1/projects/workspace` |

## التحقق من الوصول

تظهر المحفظة الافتراضية لجميع من يملك صلاحية عرض المشاريع في المستأجر. اختر وحدة مصرحًا بها قبل إدخال عمل مقيّد. لكل وحدة صلاحيات ورقم مراجعة مستقلان.

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

افتح لوحة المؤسسة بعد تسجيل الدخول. قد يعيد رابط الواجهة المباشر 401 عند غياب الرمز. عند ظهور 403 راجع صلاحيات المستأجر الحالي. عند غياب الجداول راجع سجل DbMigrator. أوقف المشغّل بمفاتيح Ctrl+C.

[دليل الاستخدام](product.md)
