# بوابة البرامج

موقع مستقل لبرامج الدراسات العليا — معهد الدراسات والبحوث البيئية.

- `index.html` — البوابة: الدخول برمز، وفيها رابط «دخول الإدارة».
- `admin/` — الإدارة في صفحة واحدة: ظهور البوابة، الملفات، التقارير، المسموح لهم، سجل النشاط.
- `mirsad/` — مرصد الخريج الزراعي. بعد تعديل `mirsad/src` شغّل `python3 mirsad/src/build.py`.
- `survey/` — تحويل إلى استبيان الإدارة البيئية المستدامة: https://mohammadelshennawy-bit.github.io/surveys-portal/sema/ (مستودع `surveys-portal`)
- `supabase/programs_portal.sql` — مخطط قاعدة البيانات (مشروع `mishkatapps-budget`)، مطبّق بالفعل.

يحتاج دخول الإدارة أن يكون عنوان الموقع مضافاً في Supabase: Authentication ← URL Configuration ← Redirect URLs:
`https://mohammadelshennawy-bit.github.io/programs-portal/**`
