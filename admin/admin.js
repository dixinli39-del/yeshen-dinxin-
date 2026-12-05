(function(){
"use strict";
function init(){
 const $=id=>document.getElementById(id);
 const status=$("status"), authGate=$("authGate"), bootstrapPanel=$("bootstrapPanel"), dashboard=$("dashboard");
 let user=null, role="user", busy=false;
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
  $("rolePanel").hidden=role!=="super_admin";$("auditPanel").hidden=!["super_admin","admin"].includes(role);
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
  if(String(user.email||"").toLowerCase()==="18172629825@163.com"&&confirmed&&user.app_metadata?.role!=="super_admin"){
   bootstrapPanel.hidden=false;say("邮箱已验证。可以执行一次性超级管理员初始化。","warning");return;
  }
  if(user.app_metadata?.role==="super_admin"||["admin","moderator","reviewer"].includes(user.app_metadata?.role)){
   dashboard.hidden=false;await loadOverview();return;
  }
  say(confirmed?"当前账号没有管理员角色。":"请先完成邮箱验证，再返回管理员控制台。","error");
 }
 $("bootstrapBtn").addEventListener("click",()=>run(async()=>{
  const result=await call("bootstrap");say(result.message||"初始化完成。","success");
  bootstrapPanel.hidden=true;
  const note=document.createElement("p");note.textContent="请返回主站退出账号，再重新登录以刷新管理员身份。";bootstrapPanel.append(note);
 }));
 $("refreshBtn").addEventListener("click",()=>run(loadOverview));
 $("auditBtn").addEventListener("click",()=>run(loadAudit));
 $("roleForm").addEventListener("submit",event=>{event.preventDefault();run(async()=>{
  const result=await call("set-role",{email:$("targetEmail").value,role:$("targetRole").value});
  say(result.message||"角色已更新。","success");$("targetEmail").value="";await loadOverview();
 });});
 start().catch(e=>say(e.message||"初始化失败。","error"));
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();