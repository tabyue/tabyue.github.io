/* 访问统计配置 —— 只放公开值，不放任何密钥
 * Supabase 的 anon key 本来就设计成可下发到浏览器；读取权限由
 * tools/stats_schema.sql 里的 RLS 策略在数据库层挡住，不是靠这里藏。
 * 填好 url / anonKey 两行即可生效，未填时埋点静默不报错、不影响站点。
 */
window.EAI_STATS = {
  url: '',       // 例：https://abcdefghijklmno.supabase.co
  anonKey: ''    // Project Settings → API → anon public
};
