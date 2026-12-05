/* 夜神云端公开配置
 * 这里仅允许填写 Supabase Project URL 与 anon/publishable 公钥。
 * service_role、数据库密码、AI API key 绝不能放进浏览器文件。
 * 未配置时云端入口保持关闭，原有本地功能不受影响。
 */
window.NOCTURNE_CLOUD_CONFIG = Object.freeze({
  supabaseUrl: "",
  anonKey: ""
});
