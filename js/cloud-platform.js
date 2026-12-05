/* ============================================================
 * NOCTURNE Cloud Platform
 * 原生 fetch 版 Supabase 适配器：不依赖第三方 CDN。
 * 会话保存在 sessionStorage；云端未配置时不发起任何请求。
 * 禁止上传用户代码正文、密码、键盘记录或私人通信。
 * ============================================================ */
(function (global) {
  "use strict";

  var config = global.NOCTURNE_CLOUD_CONFIG || {};
  var baseUrl = String(config.supabaseUrl || "").replace(/\/+$/, "");
  var anonKey = String(config.anonKey || "");
  var SESSION_KEY = "nocturne-cloud-session-v1";

  function isConfigured() {
    try {
      var url = new URL(baseUrl);
      return url.protocol === "https:" && !!anonKey && !/YOUR_PROJECT|YOUR_PUBLIC|placeholder/i.test(anonKey + baseUrl);
    } catch (e) {
      return false;
    }
  }

  function readSession() {
    try {
      var raw = global.sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeSession(session) {
    try {
      if (!session || !session.access_token || !session.refresh_token) {
        global.sessionStorage.removeItem(SESSION_KEY);
        return;
      }
      var serverExpiry = Number(session.expires_at || 0);
      if (serverExpiry > 0 && serverExpiry < 1000000000000) serverExpiry *= 1000;
      var next = {
        access_token: session.access_token,
        refresh_token: session.refresh_token,
        expires_at: serverExpiry || (Date.now() + Number(session.expires_in || 3600) * 1000),
        token_type: session.token_type || "bearer",
        user: session.user ? { id: session.user.id, email: session.user.email } : null
      };
      global.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } catch (e) {
      throw new Error("浏览器无法保存本次会话，请检查隐私模式或存储权限。");
    }
  }

  function clearSession() {
    try { global.sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
  }

  function messageFrom(data, fallback) {
    if (!data) return fallback;
    return data.msg || data.message || data.error_description || data.error || fallback;
  }

  async function request(path, options) {
    if (!isConfigured()) throw new Error("云端尚未配置 Supabase URL 与公开 anon key。");
    options = options || {};
    var headers = {
      "apikey": anonKey,
      "Accept": "application/json"
    };
    var session = options.auth ? await freshSession() : null;
    headers.Authorization = "Bearer " + (session ? session.access_token : anonKey);
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.prefer) headers.Prefer = options.prefer;

    var response;
    try {
      response = await global.fetch(baseUrl + "/" + path.replace(/^\/+/, ""), {
        method: options.method || "GET",
        headers: headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        cache: "no-store",
        referrerPolicy: "strict-origin-when-cross-origin"
      });
    } catch (e) {
      throw new Error("连接云端失败，请检查网络或 Supabase 配置。");
    }

    var raw = "";
    try { raw = await response.text(); } catch (e) {}
    var data = null;
    if (raw) {
      try { data = JSON.parse(raw); } catch (e) { data = raw; }
    }
    if (!response.ok) {
      var detail = typeof data === "string" ? data : messageFrom(data, "云端请求失败（" + response.status + "）。");
      if (response.status === 401) clearSession();
      throw new Error(String(detail).slice(0, 240));
    }
    return data;
  }

  async function freshSession() {
    var session = readSession();
    if (!session || !session.refresh_token) throw new Error("请先登录夜神云端账号。");
    if (Number(session.expires_at || 0) - Date.now() > 60000) return session;

    var refreshed = await request("auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      body: { refresh_token: session.refresh_token }
    });
    if (!refreshed || !refreshed.access_token || !refreshed.refresh_token) {
      clearSession();
      throw new Error("云端登录已过期，请重新登录。");
    }
    writeSession(refreshed);
    return readSession();
  }

  async function signUp(email, password) {
    var data = await request("auth/v1/signup", {
      method: "POST",
      body: { email: email, password: password }
    });
    if (data && data.access_token) writeSession(data);
    return data;
  }

  async function signIn(email, password) {
    var data = await request("auth/v1/token?grant_type=password", {
      method: "POST",
      body: { email: email, password: password }
    });
    if (!data || !data.access_token) throw new Error("登录未返回有效会话。");
    writeSession(data);
    return data;
  }

  async function signOut() {
    try {
      if (readSession()) await request("auth/v1/logout?scope=local", { method: "POST", auth: true });
    } finally {
      clearSession();
    }
  }

  async function requestPasswordReset(email) {
    return request("auth/v1/recover", {
      method: "POST",
      body: { email: email }
    });
  }

  function beginRecoverySession(session) {
    if (!session || !session.access_token || !session.refresh_token) {
      throw new Error("重置链接无效或已过期，请重新申请密码重置邮件。");
    }
    writeSession(session);
  }

  async function updatePassword(password) {
    return request("auth/v1/user", {
      method: "PUT",
      auth: true,
      body: { password: password }
    });
  }

  function clearLocalSession() {
    clearSession();
  }

  async function getUser() {
    var data = await request("auth/v1/user", { auth: true });
    if (!data || !data.id) throw new Error("无法读取当前账号。");
    return data;
  }

  async function getConsents(userId) {
    var query = "rest/v1/user_consents?select=consent_key,enabled&user_id=eq." + encodeURIComponent(userId);
    var rows = await request(query, { auth: true });
    var result = { learning_analytics: false, cloud_progress_sync: false };
    (Array.isArray(rows) ? rows : []).forEach(function (row) {
      if (row && Object.prototype.hasOwnProperty.call(result, row.consent_key)) {
        result[row.consent_key] = row.enabled === true;
      }
    });
    return result;
  }

  async function saveConsent(userId, key, enabled) {
    if (key !== "learning_analytics" && key !== "cloud_progress_sync") {
      throw new Error("未知的授权类型。");
    }
    return request("rest/v1/user_consents?on_conflict=user_id,consent_key", {
      method: "POST",
      auth: true,
      prefer: "resolution=merge-duplicates,return=minimal",
      body: [{
        user_id: userId,
        consent_key: key,
        enabled: enabled === true,
        policy_version: "1"
      }]
    });
  }

  async function getProgressSnapshot(userId) {
    var query = "rest/v1/progress_snapshots?select=snapshot,updated_at&user_id=eq." +
      encodeURIComponent(userId) + "&limit=1";
    var rows = await request(query, { auth: true });
    return Array.isArray(rows) && rows.length ? rows[0] : null;
  }

  async function saveProgressSnapshot(userId, snapshot) {
    return request("rest/v1/progress_snapshots?on_conflict=user_id", {
      method: "POST",
      auth: true,
      prefer: "resolution=merge-duplicates,return=minimal",
      body: [{
        user_id: userId,
        schema_version: 1,
        snapshot: snapshot,
        updated_at: new Date().toISOString()
      }]
    });
  }

  async function insertLearningEvent(event) {
    var allowed = ["lesson_opened", "lesson_completed", "quiz_answered", "challenge_completed", "algorithm_viewed", "bug_fixed"];
    if (!event || allowed.indexOf(event.event_type) < 0) return;
    var user = await getUser();
    return request("rest/v1/learning_events", {
      method: "POST",
      auth: true,
      prefer: "return=minimal",
      body: [{
        user_id: user.id,
        event_type: event.event_type,
        feature_key: String(event.feature_key || "unknown").slice(0, 80),
        duration_ms: Number.isFinite(event.duration_ms) ? Math.max(0, Math.min(86400000, Math.round(event.duration_ms))) : null,
        score: Number.isFinite(event.score) ? Math.max(0, Math.min(100000, event.score)) : null
      }]
    });
  }

  async function adminAction(action, payload) {
    return request("functions/v1/admin-control", {
      method: "POST",
      auth: true,
      body: Object.assign({}, payload || {}, { action: action })
    });
  }

  async function getLatestWeeklyReport(userId) {
    var query = "rest/v1/weekly_reports?select=period_start,period_end,report,generated_at&user_id=eq." +
      encodeURIComponent(userId) + "&order=period_end.desc&limit=1";
    var rows = await request(query, { auth: true });
    return Array.isArray(rows) && rows.length ? rows[0] : null;
  }

  global.NGCloud = Object.freeze({
    isConfigured: isConfigured,
    hasSession: function () { return !!readSession(); },
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    requestPasswordReset: requestPasswordReset,
    beginRecoverySession: beginRecoverySession,
    updatePassword: updatePassword,
    clearLocalSession: clearLocalSession,
    getUser: getUser,
    getConsents: getConsents,
    saveConsent: saveConsent,
    getProgressSnapshot: getProgressSnapshot,
    saveProgressSnapshot: saveProgressSnapshot,
    insertLearningEvent: insertLearningEvent,
    getLatestWeeklyReport: getLatestWeeklyReport,
    adminAction: adminAction
  });
})(window);
