# بوابة البرامج

موقع مستقل لبرامج الدراسات العليا — معهد الدراسات والبحوث البيئية.

- `index.html` — البوابة: الدخول برمز، وفيها رابط «دخول الإدارة».
- `admin/` — الإدارة في صفحة واحدة: ظهور البوابة، الملفات، التقارير، المسموح لهم، سجل النشاط.
- `mirsad/` — مرصد الخريج الزراعي. بعد تعديل `mirsad/src` شغّل `python3 mirsad/src/build.py`.
- `survey/` — بوابة الاستبيانات: مجلد قائم بذاته لا يعتمد على بقية الموقع (`?p=agro|sema` و`?f=emp|stu`)، والأسئلة الأصلية في `questions.js`، وتصحيحات المدير تُحفظ في القاعدة (`survey_programs.content`).
- `survey/admin/` — اختيار البرامج المعروضة، وتعديل الأسئلة، والنتائج والمتابعة. يحتاج تشغيل `supabase/program_survey.sql` مرة واحدة.
- `supabase/programs_portal.sql` — مخطط قاعدة البيانات (مشروع `mishkatapps-budget`)، مطبّق بالفعل.

يحتاج دخول الإدارة أن يكون عنوان الموقع مضافاً في Supabase: Authentication ← URL Configuration ← Redirect URLs:
`https://mohammadelshennawy-bit.github.io/programs-portal/**`
