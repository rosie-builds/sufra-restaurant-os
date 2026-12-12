/**
 * نقطة الربط بـ Supabase.
 *
 * التطبيق حاليًا شغّال على Dexie (IndexedDB) بالكامل، وكل القراءة/الكتابة بتعدّي
 * من src/db/repo.ts. عشان تنقل لـ Supabase:
 *
 *   1) شغّل supabase/schema.sql في مشروعك.
 *   2) انسخ .env.example لـ .env وحط VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY.
 *   3) npm i @supabase/supabase-js
 *   4) اعمل SupabaseRepo بنفس دوال repo.ts (sendOrder / setOrderStatus / closeTable / callStaff …)
 *      واستخدم supabase.channel('orders').on('postgres_changes', …) بدل liveQuery.
 *
 * ملاحظة: الربط ده لسه مش متجرّب من غير مفاتيح مشروع حقيقي — البناء الحالي
 * محلي بالكامل ومتحقَّق منه في المتصفح.
 */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? ''
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''
export const SUPABASE_CONFIGURED = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
