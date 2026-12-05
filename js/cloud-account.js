/* 夜神云端账号、授权和进度同步界面 */
(function () {
  "use strict";

  function init() {
    var root = document.getElementById("cloudAccount");
    if (!root || !window.NGCloud) return;

    var $ = function (id) { return document.getElementById(id); };
    var status = $("cloudStatus");
    var email = $("cloudEmail");
    var password = $("cloudPassword");
    var loginBtn = $("cloudLogin");
    var signupBtn = $("cloudSignup");
    var logoutBtn = $("cloudLogout");
    var analytics = $("cloudAnalyticsConsent");
    var progressConsent = $("cloudProgressConsent");
    var saveBtn = $("cloudSync");
    var reportBtn = $("cloudReport");
    var reloadBtn = $("cloudApply");
    var reportText = $("cloudReportText");
    var snapshotText = $("cloudSnapshotText");
    var userLabel = $("cloudUser");
    var adminLink = $("cloudAdminLink");
    var resetRequestBtn = $("cloudResetRequest");
    var recoveryPanel = $("cloudRecoveryPanel");
    var recoveryPassword = $("cloudRecoveryPassword");
    var recoveryConfirm = $("cloudRecoveryConfirm");
    var recoverySaveBtn = $("cloudRecoverySave");
    var currentUser = null;
    var recoveryMode = false;
    var consents = { learning_analytics: false, cloud_progress_sync: false };
    var busy = false;
    var analyticsBound = false;

    function showStatus(text, kind) {
      status.textContent = text;
      status.dataset.kind = kind || "info";
    }

    function setBusy(value) {
      busy = value;
      [loginBtn, signupBtn, logoutBtn, analytics, progressConsent, saveBtn, reportBtn, reloadBtn, resetRequestBtn, recoverySaveBtn].forEach(function (el) {
        if (el) el.disabled = value || !window.NGCloud.isConfigured();
      });
      updateControls();
    }

    function updateControls() {
      var loggedIn = !!currentUser;
      var configured = window.NGCloud.isConfigured();
      if (loginBtn) { loginBtn.hidden = loggedIn || recoveryMode; loginBtn.disabled = loggedIn || recoveryMode || busy || !configured; }
      if (signupBtn) { signupBtn.hidden = loggedIn || recoveryMode; signupBtn.disabled = loggedIn || recoveryMode || busy || !configured; }
      if (resetRequestBtn) { resetRequestBtn.hidden = loggedIn || recoveryMode; resetRequestBtn.disabled = loggedIn || recoveryMode || busy || !configured; }
      if (recoveryPanel) recoveryPanel.hidden = !recoveryMode;
      if (recoverySaveBtn) recoverySaveBtn.disabled = !recoveryMode || busy || !configured;
      if (logoutBtn) { logoutBtn.hidden = !loggedIn; logoutBtn.disabled = !loggedIn || busy; }
      if (email) email.disabled = loggedIn || recoveryMode || busy || !configured;
      if (password) password.disabled = loggedIn || recoveryMode || busy || !configured;
      if (analytics) {
        analytics.disabled = !loggedIn || busy;
        analytics.checked = consents.learning_analytics;
      }
      if (progressConsent) {
        progressConsent.disabled = !loggedIn || busy;
        progressConsent.checked = consents.cloud_progress_sync;
      }
      if (saveBtn) saveBtn.disabled = !loggedIn || !consents.cloud_progress_sync || busy;
      if (reportBtn) reportBtn.disabled = !loggedIn || busy;
      if (reloadBtn) reloadBtn.disabled = !loggedIn || busy;
      if (!loggedIn && reloadBtn) reloadBtn.hidden = true;
      if (userLabel) userLabel.textContent = loggedIn ? ("当前账号：" + (currentUser.email || currentUser.id)) : "当前未登录";
      if (adminLink) adminLink.hidden = !loggedIn || !["super_admin", "admin"].includes(String(currentUser.app_metadata && currentUser.app_metadata.role || "user"));
    }

    function strings(values) {
      return Array.from(new Set((Array.isArray(values) ? values : [])
        .filter(function (v) { return typeof v === "string" && v.length <= 100; }))).slice(-365);
    }

    function toSnapshot() {
      var s = window.NG && window.NG.state ? window.NG.state() : {};
      return {
        xp: Math.max(0, Math.min(100000000, Math.floor(Number(s.xp) || 0))),
        level: Math.max(1, Math.min(10, Number(window.NG && window.NG.getLevel ? window.NG.getLevel() : 1) || 1)),
        badges: strings(s.ach),
        collectedLanguages: strings(s.seenLangs),
        checkins: strings(s.checkinDays),
        daily: {
          lastCheckIn: String(s.lastCheckIn || ""),
          streak: Math.max(0, Number(s.streak) || 0),
          dailyDone: String(s.dailyDone || ""),
          dailyStreak: Math.max(0, Number(s.dailyStreak) || 0),
          dailyXp: Math.max(0, Number(s.dailyXp) || 0),
          dailyXpDate: String(s.dailyXpDate || ""),
          dailyQuiz: Math.max(0, Number(s.dailyQuiz) || 0),
          dailyQuizDate: String(s.dailyQuizDate || "")
        }
      };
    }

    function mergeDaily(local, cloud) {
      local = local || {};
      cloud = cloud || {};
      var out = {};
      ["lastCheckIn", "dailyDone", "dailyXpDate", "dailyQuizDate"].forEach(function (key) {
        out[key] = [String(local[key] || ""), String(cloud[key] || "")].sort().pop();
      });
      ["streak", "dailyStreak"].forEach(function (key) {
        out[key] = Math.max(Number(local[key]) || 0, Number(cloud[key]) || 0);
      });
      ["dailyXp", "dailyQuiz"].forEach(function (key) {
        var dateKey = key === "dailyXp" ? "dailyXpDate" : "dailyQuizDate";
        var localDate = String(local[dateKey] || "");
        var cloudDate = String(cloud[dateKey] || "");
        if (localDate > cloudDate) out[key] = Math.max(0, Number(local[key]) || 0);
        else if (cloudDate > localDate) out[key] = Math.max(0, Number(cloud[key]) || 0);
        else out[key] = Math.max(0, Number(local[key]) || 0, Number(cloud[key]) || 0);
      });
      return out;
    }

    function mergeSnapshots(local, cloud) {
      local = local || toSnapshot();
      cloud = cloud || {};
      return {
        xp: Math.max(Number(local.xp) || 0, Number(cloud.xp) || 0),
        level: Math.max(Number(local.level) || 1, Number(cloud.level) || 1),
        badges: strings((local.badges || []).concat(cloud.badges || [])),
        collectedLanguages: strings((local.collectedLanguages || []).concat(cloud.collectedLanguages || [])),
        checkins: strings((local.checkins || []).concat(cloud.checkins || [])),
        daily: mergeDaily(local.daily, cloud.daily)
      };
    }

    function applySnapshot(snapshot) {
      var state = window.NG && window.NG.state ? window.NG.state() : null;
      if (!state) throw new Error("无法读取本地修行档案。");
      state.xp = snapshot.xp;
      state.ach = snapshot.badges.slice();
      state.seenLangs = snapshot.collectedLanguages.slice();
      state.checkinDays = snapshot.checkins.slice();
      Object.keys(snapshot.daily || {}).forEach(function (key) {
        state[key] = snapshot.daily[key];
      });
      window.localStorage.setItem("yeshen-profile-v2", JSON.stringify(state));
    }

    async function refreshAccount() {
      currentUser = await window.NGCloud.getUser();
      consents = await window.NGCloud.getConsents(currentUser.id);
      updateControls();
      showStatus("云端已连接，账号验证成功。", "success");
      if (!analyticsBound) bindLearningEvents();
      await refreshSnapshotSummary();
    }

    async function refreshSnapshotSummary() {
      if (!currentUser) return;
      var row = await window.NGCloud.getProgressSnapshot(currentUser.id);
      if (row && row.snapshot) {
        snapshotText.textContent = "云端档案已保存 · " + Number(row.snapshot.xp || 0).toLocaleString() +
          " XP · Lv." + Number(row.snapshot.level || 1) + " · " + (row.snapshot.badges || []).length + " 枚徽章";
      } else {
        snapshotText.textContent = "尚无云端存档。开启「跨设备进度同步」后，可将本机档案安全合并到云端。";
      }
    }

    async function withBusy(task) {
      if (busy) return;
      setBusy(true);
      try { await task(); }
      catch (error) { showStatus(friendlyAuthError(error), "error"); }
      finally { setBusy(false); }
    }

    function friendlyAuthError(error) {
      var message = String(error && error.message || error || "");
      var lower = message.toLowerCase();
      if (lower.includes("invalid login credentials") || lower.includes("invalid_credentials")) {
        return "邮箱或密码不正确。请检查邮箱，或点击「忘记密码」重设密码。";
      }
      if (lower.includes("email not confirmed") || lower.includes("email_not_confirmed")) {
        return "邮箱尚未验证。请先查收验证邮件并点击确认链接，再登录。";
      }
      if (lower.includes("over_email_send_rate_limit") || lower.includes("email rate limit exceeded")) {
        return "邮件发送过于频繁，请等待一段时间后再试。请勿连续重复注册或申请邮件。";
      }
      if (lower.includes("user already registered")) {
        return "这个邮箱已经注册，请直接登录；忘记密码可使用密码重置。";
      }
      if (lower.includes("weak_password")) {
        return "新密码强度不足，请使用至少 8 位且不易猜测的密码。";
      }
      if (lower.includes("otp_expired") || lower.includes("token has expired") || lower.includes("invalid token")) {
        return "密码重置链接已过期或已使用，请重新申请重置邮件。";
      }
      if (lower.includes("fetch") || lower.includes("network") || lower.includes("连接云端失败")) {
        return "暂时无法连接认证服务，请检查网络后重试。";
      }
      return message || "操作失败，请稍后重试。";
    }

    function readRecoveryLink() {
      var params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      var type = params.get("type");
      if (params.get("error") || params.get("error_code")) {
        var errorCode = params.get("error_code") || params.get("error_description") || "otp_expired";
        window.history.replaceState(null, "", window.location.pathname + window.location.search + "#cloud-account");
        showStatus(friendlyAuthError(new Error(errorCode)), "error");
        return false;
      }
      if (type !== "recovery") return false;
      try {
        window.NGCloud.beginRecoverySession({
          access_token: params.get("access_token"),
          refresh_token: params.get("refresh_token"),
          expires_in: Number(params.get("expires_in")) || 3600,
          token_type: params.get("token_type") || "bearer"
        });
        window.history.replaceState(null, "", window.location.pathname + window.location.search + "#cloud-account");
        recoveryMode = true;
        showStatus("重置链接验证成功。请设置新的登录密码。", "success");
        return true;
      } catch (error) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search + "#cloud-account");
        showStatus(friendlyAuthError(error), "error");
        return false;
      }
    }

    function bindLearningEvents() {
      analyticsBound = true;
      document.addEventListener("click", function (event) {
        if (!currentUser || !consents.learning_analytics) return;
        var target = event.target;
        if (!target || !target.closest) return;
        var lang = target.closest("#langGrid .lang-card[data-lang]");
        var daily = target.closest("#dailyOpts .opt");
        var quiz = target.closest("#quizOpts .opt");
        var payload = null;
        if (lang) payload = { event_type: "lesson_completed", feature_key: "language:" + lang.dataset.lang };
        else if (daily) payload = { event_type: "quiz_answered", feature_key: "daily-question" };
        else if (quiz) payload = { event_type: "quiz_answered", feature_key: "quiz-session" };
        if (payload) window.NGCloud.insertLearningEvent(payload).catch(function () {});
      }, true);
    }

    var authForm = $("cloudAuthForm");
    if (authForm) authForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (loginBtn && !loginBtn.disabled) loginBtn.click();
    });

    function validCredentials() {
      if (!email.checkValidity()) { email.reportValidity(); return null; }
      if (!password.checkValidity()) { password.reportValidity(); return null; }
      return { email: email.value.trim(), password: password.value };
    }

    if (!window.NGCloud.isConfigured()) {
      showStatus("云端基础已写入项目，但尚未配置 Supabase Project URL 与公开 anon key。当前网站继续使用本地存档，登录与云端同步保持关闭。", "warning");
      updateControls();
      return;
    }

    readRecoveryLink();

    loginBtn.addEventListener("click", function () {
      var credentials = validCredentials();
      if (!credentials) return;
      withBusy(async function () {
        await window.NGCloud.signIn(credentials.email, credentials.password);
        password.value = "";
        await refreshAccount();
      });
    });

    signupBtn.addEventListener("click", function () {
      var credentials = validCredentials();
      if (!credentials) return;
      withBusy(async function () {
        var data = await window.NGCloud.signUp(credentials.email, credentials.password);
        password.value = "";
        if (data && data.access_token) await refreshAccount();
        else showStatus("注册请求已提交。请先检查邮箱并完成验证，再返回此处登录。", "success");
      });
    });

    if (resetRequestBtn) resetRequestBtn.addEventListener("click", function () {
      if (!email.checkValidity()) { email.reportValidity(); return; }
      var address = email.value.trim();
      withBusy(async function () {
        await window.NGCloud.requestPasswordReset(address);
        showStatus("如果该邮箱已注册，密码重置邮件将发送到该邮箱。请检查收件箱和垃圾邮件文件夹。", "success");
      });
    });

    if (recoverySaveBtn) recoverySaveBtn.addEventListener("click", function () {
      var nextPassword = recoveryPassword.value;
      if (nextPassword.length < 8 || nextPassword.length > 128) {
        showStatus("新密码长度需为 8 至 128 个字符。", "error");
        return;
      }
      if (nextPassword !== recoveryConfirm.value) {
        showStatus("两次输入的新密码不一致，请重新检查。", "error");
        return;
      }
      withBusy(async function () {
        await window.NGCloud.updatePassword(nextPassword);
        window.NGCloud.clearLocalSession();
        recoveryPassword.value = "";
        recoveryConfirm.value = "";
        recoveryMode = false;
        updateControls();
        showStatus("密码已成功更新。请使用新密码登录。", "success");
      });
    });

    logoutBtn.addEventListener("click", function () {
      withBusy(async function () {
        await window.NGCloud.signOut();
        currentUser = null;
        consents = { learning_analytics: false, cloud_progress_sync: false };
        updateControls();
        showStatus("已安全退出云端账号。本机修行档案不会被删除。", "success");
      });
    });

    analytics.addEventListener("change", function () {
      withBusy(async function () {
        await window.NGCloud.saveConsent(currentUser.id, "learning_analytics", analytics.checked);
        consents.learning_analytics = analytics.checked;
        showStatus(analytics.checked ? "已授权学习事件分析；只记录功能标识和答题事件，不上传代码正文。" : "已关闭学习分析授权。", "success");
      });
    });

    progressConsent.addEventListener("change", function () {
      withBusy(async function () {
        await window.NGCloud.saveConsent(currentUser.id, "cloud_progress_sync", progressConsent.checked);
        consents.cloud_progress_sync = progressConsent.checked;
        showStatus(progressConsent.checked ? "已授权跨设备修行档案同步。" : "已关闭跨设备同步授权；已有云端档案不会自动删除。", "success");
      });
    });

    saveBtn.addEventListener("click", function () {
      withBusy(async function () {
        var local = toSnapshot();
        var row = await window.NGCloud.getProgressSnapshot(currentUser.id);
        var merged = mergeSnapshots(local, row && row.snapshot);
        await window.NGCloud.saveProgressSnapshot(currentUser.id, merged);
        applySnapshot(merged);
        snapshotText.textContent = "同步成功 · " + merged.xp.toLocaleString() + " XP · Lv." + merged.level;
        reloadBtn.hidden = false;
        showStatus("云端和本机档案已按「只增不减」规则合并。点击「应用合并档案」刷新等级与徽章显示。", "success");
      });
    });

    reloadBtn.addEventListener("click", function () { window.location.reload(); });

    reportBtn.addEventListener("click", function () {
      withBusy(async function () {
        var report = await window.NGCloud.getLatestWeeklyReport(currentUser.id);
        if (!report) {
          reportText.textContent = "暂无周报。虫母每周报告任务部署并运行后，这里会显示你的学习报告。";
          return;
        }
        var data = report.report || {};
        reportText.textContent = "报告周期：" + report.period_start + " 至 " + report.period_end +
          "；学习事件 " + Number(data.learning_event_count || 0) + " 条；活跃 " +
          Number(data.active_days || 0) + " 天；编辑器运行 " + Number(data.runs || 0) +
          " 次，其中成功 " + Number(data.successful_runs || 0) + " 次。";
      });
    });

    updateControls();
    if (recoveryMode) {
      if (recoveryPanel) recoveryPanel.hidden = false;
    } else if (window.NGCloud.hasSession()) {
      withBusy(refreshAccount);
    } else {
      showStatus("云端配置已就绪。登录或创建账号后，可自行选择是否开启学习分析与跨设备同步。", "info");
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
