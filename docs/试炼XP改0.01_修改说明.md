# 试炼 XP 改为 0.01 · 修改说明

> 你要的改动在 `js/quiz.js`（答题加分）或 `js/level.js`（经验系统）里。
> 这两个文件你没上传，所以我无法直接改，但按下面步骤 2 分钟就能改好。

---

## 第 1 步：定位加分代码

在 `js/quiz.js`（可能也在 `js/level.js`）里，用编辑器搜索关键词，逐个试：

```
answer correct   /  答对  /  isCorrect  /  correct  /  addXp  /  addXP  /  gainXp  /  addExp  /  addCultivation  /  reward  /  xp +=
```

你会找到类似下面**某一种**写法（这是最常见的几种，找到和你最像的那个）：

### 形态 A：随机 XP（最可能，因为页面上写着"随机 XP / 0.1~0.9"）
```js
// 原代码可能是这样
const gain = Math.random() * 0.8 + 0.1;   // 0.1 ~ 0.9
addXp(gain);
```
**改成：**
```js
const gain = 0.01;   // 每次答对固定 0.01 经验
addXp(gain);
```

### 形态 B：直接给固定值
```js
addXp(0.5);   // 或 addXp(1)、addXp(10) 之类
```
**改成：**
```js
addXp(0.01);
```

### 形态 C：先算分再加
```js
let xp = baseXp * multiplier;
player.xp += xp;
```
**改成：**
```js
let xp = baseXp * multiplier;
player.xp += 0.01;      // 不论怎么算，最终只加 0.01
```

### 形态 D：连击倍率相关
```js
const xp = 0.5 * comboMultiplier;
```
**改成：**
```js
const xp = 0.01;        // 去掉倍率，固定 0.01（若你想保留倍率：0.01 * comboMultiplier）
```

---

## 第 2 步：确认"只有试炼改，其它不变"

如果你只想改**试炼场**答对的经验，不想动签到/运行代码的经验，就**只改 quiz.js 里答对加分那一处**，别碰 level.js 里的通用 addXp。

---

## 第 3 步：验证

1. 打开网站 → 试炼场 → 答对一题
2. 看右上角经验条（`#chipXp`）数字变化
3. 如果显示只涨了 `0.01`（或经验条几乎不动），说明改对了 ✅

---

## 备选：不想改源码？用运行时补丁

如果实在找不到，或你想**可逆**（不想动原文件），把下面这段加到 `index.html` 的 `</body>` 前。它会**拦截经验函数的写入**，把试炼答对的经验强制压到 0.01。

> ⚠️ 前提：你的经验函数挂在一个你能抓到的对象上。下面用了常见的几种猜测，需要一个一个试。**最稳的还是直接改源码。**

```html
<script>
/* 试炼XP压到0.01 —— 运行时补丁（尽力而为，改源码更稳） */
(function(){
  const TARGET = 0.01;
  // 尝试包装常见的经验函数（挂在不同对象上的都试一遍）
  const hosts = [window, window.player, window.state, window.game, window.NG, window.App];
  const names = ['addXp','addXP','gainXp','addExp','addCultivation','addExperience'];
  let patched = 0;
  hosts.forEach(h => {
    if (!h) return;
    names.forEach(n => {
      if (typeof h[n] === 'function') {
        const orig = h[n].bind(h);
        try {
          h[n] = function(amount){
            // 只把"试炼答对"这种小额度压到 0.01，其它（大额、负数）放过
            if (typeof amount === 'number' && amount > 0 && amount < 10) amount = TARGET;
            return orig(amount);
          };
          patched++;
        } catch(e){}
      }
    });
  });
  console.log('[试炼XP补丁] 已包装 ' + patched + ' 个经验函数' + (patched ? '' : '（未找到，请改源码）'));
})();
</script>
```

---

## 一句话

**最靠谱：打开 `js/quiz.js`，搜索"答对加分"那行，把数值或 `Math.random()` 改成 `0.01`。** 找不到就用上面的运行时补丁试，但改源码最稳。
