/* =============================================================
 * 夜神主站 · 功能补丁 JS
 * 用法：把本文件放到主站目录，在 index.html 的 </body> 前加一行：
 *       <script src="yeshen-patch.js"></script>
 *
 * 提供两个能力（不依赖你原有 langs.js / main.js 的内部实现）：
 *   ① 语言圣殿：点任意语言卡 → 弹出「代码演练场」，看/写/试跑该语言代码
 *   ② 算法神域：下方新增「手动排序挑战」小游戏（点击交换柱子，计步计时）
 *
 * 说明：纯 DOM 注入 + 事件委托，不改你任何原文件，删掉本脚本即还原。
 * ============================================================= */
(function () {
  'use strict';

  /* ================= 语言起始代码库 ================= */
  // 名称匹配用「包含」判断，兼容卡片里的多种写法
  const LANG_SNIPPETS = [
    { keys: ['rust'], name: 'Rust', runnable: false, code:
`fn main() {
    // Rust：所有权与借用
    let s = String::from("夜神");
    println!("你好，{}", s);
    for i in 0..5 {
        println!("修行第 {} 天", i);
    }
}` },
    { keys: ['golang', 'go'], name: 'Go', runnable: false, code:
`package main

import "fmt"

func main() {
    fmt.Println("你好，夜神")
    for i := 0; i < 5; i++ {
        fmt.Printf("修行第 %d 天\\n", i)
    }
}` },
    { keys: ['python', 'py'], name: 'Python', runnable: false, code:
`# Python：简洁优雅
name = "夜神"
print(f"你好，{name}")
for i in range(5):
    print(f"修行第 {i} 天")` },
    { keys: ['java'], name: 'Java', runnable: false, code:
`public class Main {
    public static void main(String[] args) {
        System.out.println("你好，夜神");
        for (int i = 0; i < 5; i++) {
            System.out.println("修行第 " + i + " 天");
        }
    }
}` },
    { keys: ['typescript', 'ts'], name: 'TypeScript', runnable: true, lang: 'js', code:
`// TypeScript 思路（浏览器内以 JS 运行示意）
interface Cultivator { name: string; level: number; }
const me: Cultivator = { name: "夜神", level: 1 };
console.log("你好，" + me.name);
for (let i = 0; i < 5; i++) console.log("修行第 " + i + " 天");` },
    { keys: ['javascript', 'ecmascript', 'js'], name: 'JavaScript', runnable: true, lang: 'js', code:
`// JavaScript：一次真正的运行
const name = "夜神";
console.log("你好，" + name);
for (let i = 0; i < 5; i++) {
  console.log("修行第 " + i + " 天");
}
console.log("1 + 1 =", 1 + 1);` },
    { keys: ['html'], name: 'HTML', runnable: true, lang: 'html', code:
`<div style="font-family:system-ui;padding:20px;color:#333">
  <h2>你好，夜神 🌙</h2>
  <p>这是一段真正的 HTML，可以在右侧渲染。</p>
  <button onclick="alert('点击成功！')">点我</button>
</div>` },
    { keys: ['css'], name: 'CSS', runnable: true, lang: 'html', code:
`<style>
  .moon { width:100px;height:100px;border-radius:50%;
    background:radial-gradient(circle at 35% 35%,#fff,#7c6cff);
    box-shadow:0 0 40px #7c6cff; margin:40px auto; animation:pulse 2s infinite; }
  @keyframes pulse { 50% { transform:scale(1.1); } }
</style>
<div class="moon"></div>` },
    { keys: ['cpp', 'c++'], name: 'C++', runnable: false, code:
`#include <iostream>
using namespace std;
int main() {
    cout << "你好，夜神" << endl;
    for (int i = 0; i < 5; i++) cout << "修行第 " << i << " 天" << endl;
    return 0;
}` },
    { keys: ['csharp', 'c#'], name: 'C#', runnable: false, code:
`using System;
class Program {
    static void Main() {
        Console.WriteLine("你好，夜神");
        for (int i = 0; i < 5; i++) Console.WriteLine($"修行第 {i} 天");
    }
}` },
    { keys: ['c语言', 'clang', 'c'], name: 'C', runnable: false, code:
`#include <stdio.h>
int main() {
    printf("你好，夜神\\n");
    for (int i = 0; i < 5; i++) printf("修行第 %d 天\\n", i);
    return 0;
}` },
    { keys: ['mysql', 'sql'], name: 'SQL', runnable: false, code:
`-- SQL：查询修行榜
SELECT name, level, xp
FROM cultivators
WHERE level >= 5
ORDER BY xp DESC
LIMIT 10;` },
    { keys: ['swift'], name: 'Swift', runnable: false, code:
`let name = "夜神"
print("你好，\\(name)")
for i in 0..<5 { print("修行第 \\(i) 天") }` },
    { keys: ['kotlin'], name: 'Kotlin', runnable: false, code:
`fun main() {
    val name = "夜神"
    println("你好，$name")
    for (i in 0 until 5) println("修行第 $i 天")
}` },
    { keys: ['ruby'], name: 'Ruby', runnable: false, code:
`name = "夜神"
puts "你好，#{name}"
5.times { |i| puts "修行第 #{i} 天" }` },
    { keys: ['php'], name: 'PHP', runnable: false, code:
`<?php
$name = "夜神";
echo "你好，$name\\n";
for ($i = 0; $i < 5; $i++) echo "修行第 $i 天\\n";` },
    { keys: ['lua'], name: 'Lua', runnable: false, code:
`local name = "夜神"
print("你好，" .. name)
for i = 0, 4 do print("修行第 " .. i .. " 天") end` },
    { keys: ['shell', 'bash'], name: 'Shell', runnable: false, code:
`#!/bin/bash
name="夜神"
echo "你好，$name"
for i in {0..4}; do echo "修行第 $i 天"; done` },
    { keys: ['scala'], name: 'Scala', runnable: false, code:
`object Main extends App {
  val name = "夜神"
  println(s"你好，$name")
  (0 until 5).foreach(i => println(s"修行第 $i 天"))
}` },
    { keys: ['dart'], name: 'Dart', runnable: false, code:
`void main() {
  final name = "夜神";
  print("你好，$name");
  for (var i = 0; i < 5; i++) print("修行第 $i 天");
}` },
    { keys: ['haskell'], name: 'Haskell', runnable: false, code:
`main :: IO ()
main = do
  putStrLn "你好，夜神"
  mapM_ (\\i -> putStrLn ("修行第 " ++ show i ++ " 天")) [0..4]` },
    { keys: ['elixir'], name: 'Elixir', runnable: false, code:
`name = "夜神"
IO.puts("你好，#{name}")
Enum.each(0..4, fn i -> IO.puts("修行第 #{i} 天") end)` },
    { keys: ['julia'], name: 'Julia', runnable: false, code:
`name = "夜神"
println("你好，$name")
for i in 0:4
    println("修行第 $i 天")
end` },
    { keys: ['r语言', 'rstudio', 'r'], name: 'R', runnable: false, code:
`name <- "夜神"
cat("你好，", name, "\\n")
for (i in 0:4) cat("修行第", i, "天\\n")` },
    { keys: ['perl'], name: 'Perl', runnable: false, code:
`my $name = "夜神";
print "你好，$name\\n";
for my $i (0..4) { print "修行第 $i 天\\n"; }` },
    { keys: ['erlang'], name: 'Erlang', runnable: false, code:
`-module(main).
-export([main/0]).
main() ->
    io:format("你好，夜神~n"),
    [io:format("修行第 ~p 天~n", [I]) || I <- lists:seq(0,4)].` }
  ];
  const DEFAULT_SNIPPET = { name: '代码', runnable: false, code: '// 这个语言的示例代码\n// 在这里开始你的修行吧' };

  function findSnippet(cardText) {
    const t = (cardText || '').toLowerCase();
    if (!t) return null;
    // 边界正则 + 最长匹配优先：避免 JavaScript 被误判成 Java、C 语言匹配不上等问题
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let best = null, bestLen = 0;
    for (const s of LANG_SNIPPETS) {
      for (const k of s.keys) {
        const re = new RegExp('(^|[^a-z0-9+#])' + esc(k) + '([^a-z0-9+#]|$)');
        if (re.test(t) && k.length > bestLen) { best = s; bestLen = k.length; }
      }
    }
    return best;
  }

  /* ================= 代码演练场弹窗 ================= */
  let modal = null;
  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'yeshen-playground';
    modal.innerHTML = `
      <div class="ypg-backdrop"></div>
      <div class="ypg-panel">
        <div class="ypg-head">
          <span class="ypg-title">⚗ 代码演练场</span>
          <span class="ypg-lang"></span>
          <button class="ypg-close" title="关闭">✕</button>
        </div>
        <div class="ypg-body">
          <textarea class="ypg-code" spellcheck="false"></textarea>
          <div class="ypg-right">
            <div class="ypg-preview-label">✦ 显形</div>
            <iframe class="ypg-frame" sandbox="allow-scripts allow-modals"></iframe>
            <div class="ypg-console"></div>
          </div>
        </div>
        <div class="ypg-foot">
          <span class="ypg-hint"></span>
          <div class="ypg-actions">
            <button class="ypg-copy">复制代码</button>
            <button class="ypg-run">运行 ⚡</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);

    modal.querySelector('.ypg-close').addEventListener('click', closeModal);
    modal.querySelector('.ypg-backdrop').addEventListener('click', closeModal);
    modal.querySelector('.ypg-run').addEventListener('click', () => runCurrent());
    modal.querySelector('.ypg-copy').addEventListener('click', () => {
      const ta = modal.querySelector('.ypg-code');
      ta.select(); document.execCommand && document.execCommand('copy');
      toast('已复制到剪贴板');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal && modal.classList.contains('open')) closeModal();
    });
    return modal;
  }

  let curSnippet = null;
  function openPlayground(snippet) {
    ensureModal();
    curSnippet = snippet;
    const m = modal;
    m.querySelector('.ypg-lang').textContent = snippet.name;
    m.querySelector('.ypg-code').value = snippet.code;
    m.querySelector('.ypg-frame').srcdoc = '';
    m.querySelector('.ypg-console').textContent = '';
    const hint = snippet.runnable
      ? (snippet.lang === 'js' ? '改代码后点「运行」，console 输出会显示在下方' : '改代码后点「运行」，右侧实时渲染')
      : '⚠️ 该语言无法在浏览器内直接运行，可编辑与复制到本地运行';
    m.querySelector('.ypg-hint').textContent = hint;
    m.querySelector('.ypg-run').style.display = snippet.runnable ? '' : 'none';
    m.classList.add('open');
  }
  function closeModal() { if (modal) modal.classList.remove('open'); }

  function runCurrent() {
    if (!curSnippet || !curSnippet.runnable) return;
    const code = modal.querySelector('.ypg-code').value;
    const frame = modal.querySelector('.ypg-frame');
    const out = modal.querySelector('.ypg-console');
    if (curSnippet.lang === 'html') {
      frame.srcdoc = code;
      out.textContent = '';
    } else {
      // JS：在 sandbox iframe 内运行，捕获 console
      const esc = code.replace(/<\/script>/gi, '<\\/script>');
      frame.srcdoc = `<!DOCTYPE html><html><body><script>
        (function(){
          var send=function(t){parent.postMessage({__ypg:t},'*');};
          var _log=console.log; console.log=function(){send(Array.prototype.map.call(arguments,function(x){
            try{return typeof x==='object'?JSON.stringify(x):String(x);}catch(e){return String(x);}}).join(' '));_log.apply(console,arguments);};
          window.onerror=function(m){send('❌ '+m);};
          try{ ${esc} }catch(e){ send('❌ '+e.message); }
        })();
      <\/script></body></html>`;
      out.textContent = '';
    }
  }
  // 接收 iframe 回传
  window.addEventListener('message', function (e) {
    if (e.data && typeof e.data.__ypg === 'string' && modal) {
      const out = modal.querySelector('.ypg-console');
      out.textContent += e.data.__ypg + '\n';
      out.scrollTop = out.scrollHeight;
    }
  });

  /* ================= 语言卡片：点击唤起演练场 ================= */
  function bindLangCards() {
    const grid = document.getElementById('langGrid');
    if (!grid) return;
    /* 语言卡已统一接入主工作区；在冒泡阶段切换标签，不再打开旧版临时弹窗，
       这样卡片自己的收录事件也会正常执行。 */
    grid.addEventListener('click', function (e) {
      let el = e.target;
      while (el && el.parentElement !== grid) el = el.parentElement;
      if (!el || el === grid) return;
      const language = el.dataset && el.dataset.lang;
      if (!['python', 'javascript', 'cpp'].includes(language)) return;
      const tab = document.querySelector('.tab[data-pane="' + language + '"]');
      if (tab) tab.click();
      const section = document.getElementById('playground');
      if (section) section.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start'
      });
    });
  }

  /* ================= 算法区：手动排序挑战小游戏 ================= */
  function injectSortGame() {
    const lab = document.querySelector('.algo-lab');
    if (!lab || document.getElementById('ypg-sortgame')) return;
    const box = document.createElement('div');
    box.id = 'ypg-sortgame';
    box.innerHTML = `
      <div class="ypg-sg-head">
        <span>🎮 手动排序挑战</span>
        <span class="ypg-sg-stat">步数 <b class="sg-moves">0</b> · 用时 <b class="sg-time">0.0s</b></span>
        <button class="sg-reset">重新开始</button>
      </div>
      <p class="ypg-sg-tip">点击两根柱子交换它们，把柱子排成从左低到右高即获胜！</p>
      <div class="ypg-sg-bars"></div>`;
    lab.appendChild(box);

    const bars = box.querySelector('.ypg-sg-bars');
    const movesEl = box.querySelector('.sg-moves');
    const timeEl = box.querySelector('.sg-time');
    let arr = [], sel = -1, moves = 0, startT = 0, timer = null, won = false;
    const N = 10;

    function shuffle() {
      arr = Array.from({ length: N }, (_, i) => i + 1);
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
      sel = -1; moves = 0; won = false; movesEl.textContent = '0'; startT = performance.now();
      if (timer) clearInterval(timer);
      timer = setInterval(() => { if (!won) timeEl.textContent = ((performance.now() - startT) / 1000).toFixed(1) + 's'; }, 100);
      render();
    }
    function render() {
      bars.innerHTML = '';
      arr.forEach((v, i) => {
        const b = document.createElement('div');
        b.className = 'sg-bar' + (i === sel ? ' sel' : '');
        b.style.height = (v / N * 100) + '%';
        b.title = '数值 ' + v;
        b.addEventListener('click', () => onBar(i));
        bars.appendChild(b);
      });
    }
    function onBar(i) {
      if (won) return;
      if (sel === -1) { sel = i; render(); return; }
      if (sel === i) { sel = -1; render(); return; }
      // 交换
      [arr[sel], arr[i]] = [arr[i], arr[sel]];
      moves++; movesEl.textContent = moves; sel = -1; render();
      checkWin();
    }
    function checkWin() {
      for (let i = 1; i < arr.length; i++) if (arr[i] < arr[i - 1]) return;
      won = true;
      clearInterval(timer);
      toast(`🎉 排序成功！用了 ${moves} 步，耗时 ${((performance.now() - startT) / 1000).toFixed(1)} 秒`);
    }
    box.querySelector('.sg-reset').addEventListener('click', shuffle);
    shuffle();
  }

  /* ================= 轻提示 ================= */
  function toast(msg) {
    let t = document.getElementById('ypg-toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'ypg-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  /* ================= 启动（等 langs.js 渲染完卡片再绑定）================= */
  function boot() {
    bindLangCards();
    injectSortGame();
    // 若卡片是异步渲染的，用 MutationObserver 兜底重新注入排序游戏
    const grid = document.getElementById('langGrid');
    if (grid) {
      const mo = new MutationObserver(() => { bindLangCards(); });
      mo.observe(grid, { childList: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})();
