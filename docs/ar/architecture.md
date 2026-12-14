# المعمارية

تستدعي لوحة المؤسسة مسارات بإصدارات محددة داخل تطبيق واحد مقسّم إلى وحدات ASP.NET Core.

## مسار الطلب

1. `/projects` → `clients/dashboard/src/pages/projects/page.tsx`
2. `GET /api/v1/projects/workspace` · `POST /api/v1/projects/manage`
3. `src/Modules/Projects/Modules.Projects` → `ProjectsDbContext` → PostgreSQL 18.7

استخدم مسار الكتابة الثاني للتحديثات التشغيلية. `POST /api/v1/projects/update`

## الصلاحيات والتخزين

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

تظهر المحفظة الافتراضية لجميع من يملك صلاحية عرض المشاريع في المستأجر. اختر وحدة مصرحًا بها قبل إدخال عمل مقيّد. لكل وحدة صلاحيات ورقم مراجعة مستقلان.

يحفظ صف JSONB بيانات كل محفظة بمفتاح المستأجر والوحدة. يرمز المعرّف الصفري داخليًا للمحفظة المشتركة. يحمي رقم المراجعة الصف كله. عند الخطأ 409 أعد التحميل قبل التعديل حتى لو غيّر المستخدم الآخر سجلًا مختلفًا.

يشترك الخادم وDbMigrator في تسجيل الوحدات. نفّذ الترحيلات عبر DbMigrator واستخدم مشاريع العقود للمراجع بين الوحدات.

[GitHub](https://github.com/GhaylStack/ghayl-projects/tree/codex/ghayl-experience/src/Modules/Projects) · [التطوير](development.md)
