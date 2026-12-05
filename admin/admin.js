(function(){
"use strict";
function init(){
 const $=id=>document.getElementById(id);
 const status=$("status"), authGate=$("authGate"), bootstrapPanel=$("bootstrapPanel"), dashboard=$("dashboard");
 let user=null, role="user", busy=false;
 const QA_BACKUP_KEY="nocturne-admin-qa-backup-v1";
 const QA_KEYS=["yeshen-profile-v2","nocturne_rune_v1","nocturne_shared"];
 function readJson(key,fallback){try{const value=JSON.parse(localStorage.getItem(key));return value&&typeof value==="object"?value:fallback;}catch(_){return fallback;}}
 function qaActive(){return !!localStorage.getItem(QA_BACKUP_KEY);}
 function updateQaControls(){
  const active=qaActive();
  const enter=$("qaEnableBtn"), restore=$("qaRestoreBtn"), state=$("qaState");
  if(enter)enter.hidden=active;
  if(restore)restore.hidden=!active;
  if(state)state.textContent=active?"满级体验档案已启用（仅当前浏览器）":"尚未启用满级体验档案";
 }
 function enableQaProfile(){
  if(role!=="super_admin")throw new Error("只有超级管理员可以启用满级体验档案。");
  if(qaActive())throw new Error("满级体验档案已经启用；请先恢复原档再重新开始。");
  const backup={version:1,createdAt:new Date().toISOString(),keys:{}};
  QA_KEYS.forEach(key=>{const value=localStorage.getItem(key);backup.keys[key]={exists:value!==null,value:value};});
  localStorage.setItem(QA_BACKUP_KEY,JSON.stringify(backup));
  const profile=Object.assign({
   xp:0,visitDays:0,lastVisit:"",lastCheckIn:"",streak:0,checkinDays:[],
   seenLangs:[],runs:0,dailyRuns:0,dailyRunDate:"",sorts:0,dailySorts:0,dailySortDate:"",
   quizzes:0,quizCorrect:0,quizQuestions:0,bestQuiz:0,bestCombo:0,bossFragments:[],bossClears:0,
   dailyQuiz:0,dailyQuizDate:"",dailyDone:"",dailyStreak:0,dailyXp:0,dailyXpDate:"",
   ach:[],ghHandle:"",rankLevel:1
  },readJson("yeshen-profile-v2",{}));
  profile.xp=Math.max(40000,Number(profile.xp)||0);
  profile.rankLevel=10;
  profile.qaExperienceMode=true;
  localStorage.setItem("yeshen-profile-v2",JSON.stringify(profile));

  const game=Object.assign({v:2,cultivation:0,level:1,unlocked:["weave"],best:{},log:[],ach:{}},readJson("nocturne_rune_v1",{}));
  game.level=Math.max(10,Number(game.level)||1);
  game.unlocked=Array.from(new Set([...(Array.isArray(game.unlocked)?game.unlocked:[]),"weave","rhythm","bughunt","hexagram","danmaku","alchemy"]));
  game.best=Object.assign({},game.best||{},{weave:7});
  game.ach=game.ach&&typeof game.ach==="object"?game.ach:{};
  game.qaExperienceMode=true;
  localStorage.setItem("nocturne_rune_v1",JSON.stringify(game));

  const shared=Object.assign({v:1,xp:0,level:1,badges:{},stats:{},fromGame:{cultivation:0,achievements:{},plays:{}}},readJson("nocturne_shared",{}));
  shared.xp=Math.max(40000,Number(shared.xp)||0);
  shared.level=10;
  shared.qaExperienceMode=true;
  localStorage.setItem("nocturne_shared",JSON.stringify(shared));
  updateQaControls();
  return "满级体验档案已启用：主站 Lv.10、符阵六大玩法和七个战役秘境均已开放。原档已备份，可随时恢复。请在新标签页打开主站和游戏大厅。";
 }
 function restoreQaProfile(){
  if(role!=="super_admin")throw new Error("只有超级管理员可以恢复体验前档案。");
  const backup=readJson(QA_BACKUP_KEY,null);
  if(!backup||!backup.keys)throw new Error("没有找到可恢复的体验前档案。");
  QA_KEYS.forEach(key=>{
   const saved=backup.keys[key];
   if(saved&&saved.exists)localStorage.setItem(key,saved.value);
   else localStorage.removeItem(key);
  });
  localStorage.removeItem(QA_BACKUP_KEY);
  updateQaControls();
  return "已恢复体验前的本机档案。请刷新主站与游戏页面。";
 }
 function say(message,kind){status.textContent=message;status.dataset.kind=kind||"info";}
 function fmt(value){if(!value)return "—";const d=new Date(value);return Number.isNaN(d.getTime())?"—":d.toLocaleString("zh-CN");}
 function cell(text,className){const td=document.createElement("td");td.textContent=text==null?"—":String(text);if(className)td.className=className;return td;}
 async function call(action,payload){return window.NGCloud.adminAction(action,payload||{});}
 function metric(label,value){const box=document.createElement("div");box.className="metric";const a=document.createElement("span");a.textContent=label;const b=document.createElement("strong");b.textContent=Number(value||0).toLocaleString();box.append(a,b);return box;}
 async function loadOverview(){
  const data=await call("overview");
  role=data.role||"user";$("identity").textContent=(user.email||"")+" · "+role;
  const m=data.metrics||{};const metrics=$("metrics");metrics.replaceChildren(
   metric("注册用户",m.users),metric("用户资料",m.profiles),metric("学习事件",m.learningEvents),
   metric("编辑器会话",m.editorSessions),metric("运行任务",m.runtimeJobs),metric("授权记录",m.consentRecords));
  const body=$("usersBody");body.replaceChildren();
  (data.users||[]).forEach(u=>{const tr=document.createElement("tr");tr.append(
   cell(u.email),cell(u.role,"role"),cell(u.email_confirmed?"已验证":"未验证"),
   cell(fmt(u.created_at)),cell(fmt(u.last_sign_in_at)));body.append(tr);});
  if(!body.children.length){const tr=document.createElement("tr");tr.append(cell("暂无账号"),cell(""),cell(""),cell(""),cell(""));body.append(tr);}
  $("rolePanel").hidden=role!=="super_admin";$("qaPanel").hidden=role!=="super_admin";$("auditPanel").hidden=!["super_admin","admin"].includes(role);
  if(role==="super_admin")updateQaControls();
  if(!$("auditPanel").hidden)await loadAudit();
  say("管理员身份已由服务端确认，数据已刷新。","success");
 }
 async function loadAudit(){
  const data=await call("audit");const body=$("auditBody");body.replaceChildren();
  (data.entries||[]).forEach(entry=>{const tr=document.createElement("tr");tr.append(
   cell(fmt(entry.created_at)),cell(entry.action),cell(entry.old_role),cell(entry.new_role),cell(entry.target_user_id));body.append(tr);});
  if(!body.children.length){const tr=document.createElement("tr");const td=cell("暂无操作记录");td.colSpan=5;tr.append(td);body.append(tr);}
 }
 async function run(task){if(busy)return;busy=true;document.querySelectorAll("button").forEach(b=>b.disabled=true);try{await task();}catch(e){say(e&&e.message?e.message:"操作失败，请重试。","error");}finally{busy=false;document.querySelectorAll("button").forEach(b=>b.disabled=false);}}
 async function start(){
  if(!window.NGCloud||!window.NGCloud.isConfigured()){say("Supabase 尚未配置。","error");authGate.hidden=false;return;}
  if(!window.NGCloud.hasSession()){say("当前浏览器标签页没有云端登录会话。","warning");authGate.hidden=false;return;}
  try{user=await window.NGCloud.getUser();}catch(e){say(e.message,"error");authGate.hidden=false;return;}
  authGate.hidden=true;
  const confirmed=!!user.email_confirmed_at;
  if(user.app_metadata?.role==="super_admin"||user.app_metadata?.role==="admin"){
   dashboard.hidden=false;await loadOverview();return;
  }
  if(confirmed){
   const eligibility=await call("bootstrap-status");
   if(eligibility.canBootstrap){
    bootstrapPanel.hidden=false;say("邮箱已验证。此账号符合一次性超级管理员初始化条件。","warning");return;
   }
  }
  say(confirmed?"当前账号没有管理员角色。":"请先完成邮箱验证，再返回管理员控制台。","error");
 }
 $("bootstrapBtn").addEventListener("click",()=>run(async()=>{
  const result=await call("bootstrap");say(result.message||"初始化完成。","success");
  bootstrapPanel.hidden=true;
  const note=document.createElement("p");note.textContent="请返回主站退出账号，再重新登录以刷新管理员身份。";bootstrapPanel.append(note);
 }));
 $("refreshBtn").addEventListener("click",()=>run(loadOverview));
 if($("qaEnableBtn"))$("qaEnableBtn").addEventListener("click",()=>run(async()=>say(enableQaProfile(),"success")));
 if($("qaRestoreBtn"))$("qaRestoreBtn").addEventListener("click",()=>run(async()=>say(restoreQaProfile(),"success")));
 $("auditBtn").addEventListener("click",()=>run(loadAudit));
 $("roleForm").addEventListener("submit",event=>{event.preventDefault();run(async()=>{
  const result=await call("set-role",{email:$("targetEmail").value,role:$("targetRole").value});
  say(result.message||"角色已更新。","success");$("targetEmail").value="";await loadOverview();
 });});
 start().catch(e=>say(e.message||"初始化失败。","error"));
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();