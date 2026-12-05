/* =============================================================
 * 数据层 data.js —— 符文 / 敌人 / 关卡 / 材料 / 卦象
 * 「代码即肉身」：每个敌人是一段可被"阅读"的代码实体
 * ============================================================= */
(function (global) {
  'use strict';
  const NG = global.NG = global.NG || {};
  const D = NG.data = {};

  /* ============ 符文（玩家编排的"程序原子"）============ */
  // cost: 灵力消耗；power: 基础威力；elem: 属性
  D.RUNES = {
    slash:  { id: 'slash',  name: '斩', icon: '⚔', cost: 1, power: 8,  color: '#7c9cff', desc: '单体斩击，稳定输出', elem: 'blade' },
    guard:  { id: 'guard',  name: '御', icon: '🛡', cost: 1, power: 0,  color: '#6cffb0', desc: '本回合减伤 60%', elem: 'guard' },
    burst:  { id: 'burst',  name: '爆', icon: '💥', cost: 2, power: 16, color: '#ff7c6c', desc: '高威力，但消耗灵力多', elem: 'fire' },
    heal:   { id: 'heal',   name: '愈', icon: '🌿', cost: 2, power: 0,  color: '#9cff6c', desc: '恢复 20 点道心', elem: 'life' },
    pierce: { id: 'pierce', name: '贯', icon: '➤', cost: 2, power: 11, color: '#ffcf5c', desc: '无视敌方防御', elem: 'pierce' },
    echo:   { id: 'echo',   name: '回', icon: '↺', cost: 3, power: 0,  color: '#c58cff', desc: '复制上一个符文的威力×2', elem: 'echo' },
    freeze: { id: 'freeze', name: '封', icon: '❄', cost: 2, power: 5,  color: '#6cf0ff', desc: '造成伤害并冻结敌方一回合', elem: 'ice' },
    drain:  { id: 'drain',  name: '噬', icon: '🌀', cost: 2, power: 6,  color: '#ff6cc0', desc: '造成伤害并吸取等量道心', elem: 'void' }
  };

  /* ============ 敌人（代码实体：有"源码"可读）============ */
  // source 数组：敌人每回合按此"程序"行动，玩家可提前阅读预判
  // 这是核心创新：读敌方源码 -> 决定自己的符文序列
  D.ENEMIES = {
    bug       : { id: 'bug',    name: '空指针·蠹', hp: 30, color: '#8b5cf6', skin: 'bug',
                  source: ['atk', 'atk'], intent: '连续普通攻击 ×2' },
    loopbeast : { id: 'loop',   name: '死循环·螣', hp: 48, color: '#ef4444', skin: 'loop',
                  source: ['atk', 'atk', 'atk', 'charge'], intent: '三连击后蓄力大招' },
    shieldbug : { id: 'shield', name: '防御壳·龟', hp: 56, color: '#10b981', skin: 'shield',
                  source: ['guard', 'atk'], intent: '先加防再反击' },
    drainer   : { id: 'drain',  name: '内存泄漏·泽', hp: 42, color: '#ec4899', skin: 'drain',
                  source: ['drain', 'atk'], intent: '吸取生命并反击' },
    boss      : { id: 'boss',   name: '夜神·残念', hp: 120, color: '#a855f7', skin: 'boss',
                  source: ['atk', 'charge', 'atk', 'atk', 'guard'], intent: '循环：攻击→蓄力→连击→防御' },
    // 扩充敌人：丰富战术变化
    mirror    : { id: 'mirror', name: '镜像·蜃楼', hp: 44, color: '#6cf0ff', skin: 'loop',
                  source: ['guard', 'drain', 'atk'], intent: '防御后吸取，再反击' },
    stack     : { id: 'stack',  name: '栈溢出·渊', hp: 70, color: '#ffa94d', skin: 'shield',
                  source: ['atk', 'atk', 'guard', 'charge'], intent: '连击→防御→蓄力大招' },
    recursion : { id: 'recursion', name: '无限递归·环', hp: 88, color: '#f06595', skin: 'boss',
                  source: ['atk', 'drain', 'charge', 'atk'], intent: '攻击→吸取→蓄力→重击' },
    bounds    : { id: 'bounds', name: '越界·狰', hp: 74, color: '#ff6b6b', skin: 'shield',
                  source: ['atk', 'charge', 'atk'], intent: '越界突袭后蓄力重击' },
    guardian  : { id: 'guardian', name: '断点守门人', hp: 132, color: '#ffc857', skin: 'boss',
                  source: ['guard', 'atk', 'charge', 'atk'], intent: '防御、攻击、蓄力后反击' },
    deadlock  : { id: 'deadlock', name: '并发死锁·锁魇', hp: 176, color: '#9b7bff', skin: 'boss',
                  source: ['guard', 'drain', 'charge', 'atk', 'guard'], intent: '锁定、防御、吸取与循环攻击' },
    legacyDragon: { id: 'legacyDragon', name: '祖传代码·古龙', hp: 260, color: '#ff6b6b', skin: 'boss',
                  source: ['guard', 'atk', 'drain', 'charge', 'atk', 'atk'], intent: '古老分支交错，阶段性蓄力与连击' }
  };

  /* 敌人"意图"符号映射（给 UI 显示敌方下一步） */
  D.ACTION_LABEL = {
    atk: { icon: '⚔', color: '#ff7c6c', label: '攻击' },
    charge: { icon: '⚡', color: '#ffcf5c', label: '蓄力' },
    guard: { icon: '🛡', color: '#6cffb0', label: '防御' },
    drain: { icon: '🌀', color: '#ff6cc0', label: '吸取' }
  };

  /* ============ 关卡（秘境）============ */
  // 每个秘境是一串敌人；通关解锁下一个
  D.REALMS_WEAVE = [
    { chapter: 1, name: '初心院', enemies: ['bug', 'bug'], reward: 40, boss: false },
    { chapter: 1, name: '回廊', enemies: ['bug', 'loopbeast'], reward: 60, boss: false },
    { chapter: 1, name: '镜阶', enemies: ['shieldbug', 'drainer'], reward: 90, boss: false },
    { chapter: 1, name: '断点守门人', enemies: ['guardian'], reward: 160, boss: true },
    { chapter: 2, name: '蜃楼界', enemies: ['mirror', 'mirror'], reward: 140, boss: false },
    { chapter: 2, name: '深渊栈', enemies: ['stack', 'drainer', 'stack'], reward: 190, boss: false },
    { chapter: 2, name: '越界荒原', enemies: ['bounds', 'mirror'], reward: 220, boss: false },
    { chapter: 2, name: '并发死锁', enemies: ['deadlock'], reward: 300, boss: true },
    { chapter: 3, name: '递归回廊', enemies: ['recursion', 'loopbeast'], reward: 250, boss: false },
    { chapter: 3, name: '指针迷宫', enemies: ['bounds', 'drainer', 'mirror'], reward: 280, boss: false },
    { chapter: 3, name: '内存深渊', enemies: ['drainer', 'stack', 'recursion'], reward: 320, boss: false },
    { chapter: 3, name: '祖传代码·古龙', enemies: ['legacyDragon'], reward: 500, boss: true }
  ];

  D.validateWeaveRealms = function () {
    return D.REALMS_WEAVE.length === 12 &&
      D.REALMS_WEAVE.filter(r => r.boss).length === 3 &&
      D.REALMS_WEAVE.every((r, i) => r.chapter === Math.floor(i / 4) + 1 && r.enemies.every(id => !!D.ENEMIES[id]));
  };
  D.weaveRealmsValid = D.validateWeaveRealms();
  if (!D.weaveRealmsValid) throw new Error('[夜神] 符文织阵 3 章 12 关配置校验失败。');

  /* ============ 心流节奏：判定窗口 ============ */
  D.RHYTHM = {
    perfect: 45, great: 70, good: 90, notes: 24, bpm: 120,
    songs: [
      { id: 'calm', name: '舒缓 · 月下', bpm: 90, pattern: [0,1,2,1,0,2,3,2] },
      { id: 'bright', name: '轻快 · 灯河', bpm: 120, pattern: [0,2,1,3,0,1,2,3] },
      { id: 'intense', name: '激昂 · 星潮', bpm: 150, pattern: [0,1,3,2,1,0,2,3] }
    ],
    difficulties: [
      { id: 'easy', name: '初阶', speed: 220, notes: 20 },
      { id: 'normal', name: '进阶', speed: 260, notes: 24 },
      { id: 'hard', name: '高阶', speed: 320, notes: 32 }
    ]
  };

  /* ============ Bug 猎杀：代码样本（含植入 bug 行）============ */
  /* Bug 猎杀题库：4 种语言 × 3 档难度 × 每档 5 题，共 60 题。 */
  const BUG_BANK = [
    ["js-e-01","JavaScript","easy",["const score = 10;","score = 12;","console.log(score);"],1,"const 常量被重新赋值","score = 12; → 改用 let，或不要重新赋值","const 绑定不可重新赋值；需要变化的值应使用 let。","会变用 let，不变用 const。"],
    ["js-e-02","JavaScript","easy",["const nums = [1, 2, 3];","for (let i = 0; i <= nums.length; i++) {","  console.log(nums[i]);","}"],1,"数组循环越界","i <= nums.length → i < nums.length","数组最后一个有效索引是 length - 1。","索引从零起，条件小于 length。"],
    ["js-e-03","JavaScript","easy",["let count = 0;","if (count = 5) {","  console.log('满员');","}"],1,"条件判断误用赋值","if (count === 5) {","单等号会把 5 赋给 count；比较应使用严格相等。","判断用 ===，赋值才用 =。"],
    ["js-e-04","JavaScript","easy",["const user = { name: '夜神' };","console.log(user.name());"],1,"把字符串属性当函数调用","console.log(user.name);","name 的值是字符串，不是函数，不能加括号调用。","属性直接取，函数才加括号。"],
    ["js-e-05","JavaScript","easy",["const playerName = '小夜';","console.log(playerNmae);"],1,"变量名拼写错误","console.log(playerName);","声明名与使用名必须完全一致。","变量名一个字母也不能错。"],
    ["js-m-01","JavaScript","medium",["const doubled = [1, 2, 3].map(n => {","  n * 2;","});"],1,"箭头函数块体漏写 return","  return n * 2;","使用花括号的箭头函数不会自动返回表达式。","有花括号，记得 return。"],
    ["js-m-02","JavaScript","medium",["async function load(url) {","  const response = " + "fetch" + "(url);","  return response.json();","}"],1,"异步请求结果缺少 await","  const response = await " + "fetch" + "(url);","fetch 返回 Promise；未等待就调用 json 会得到错误对象。","Promise 先 await，再读取结果。"],
    ["js-m-03","JavaScript","medium",["const scores = [20, 3, 100];","scores.sort();","console.log(scores);"],1,"数字排序使用默认字典序","scores.sort((a, b) => a - b);","默认 sort 按字符串顺序比较数字。","数字排序要给比较函数。"],
    ["js-m-04","JavaScript","medium",["const profile = null;","console.log(profile.name);"],1,"直接读取 null 属性","console.log(profile?.name);","null 没有属性；可先判空或使用可选链。","访问属性前先确认对象存在。"],
    ["js-m-05","JavaScript","medium",["function save() { console.log('saved'); }","button.addEventListener('click', save);","button.removeEventListener('click', () => save());"],2,"移除监听时传入了不同函数","button.removeEventListener('click', save);","removeEventListener 要求事件类型和函数引用都相同。","监听与移除必须用同一个函数引用。"],
    ["js-h-01","JavaScript","hard",["const items = [1, 2, 3, 4];","for (let i = 0; i < items.length; i++) {","  if (items[i] % 2 === 0) items.splice(i, 1);","}"],2,"遍历时删除元素导致跳过后续项","倒序遍历，或用 filter 创建新数组","splice 会改变数组长度，后续元素左移，索引递增会跳过元素。","边遍历边删除，优先倒序或 filter。"],
    ["js-h-02","JavaScript","hard",["function total(values) {","  return values.reduce((sum, n) => sum + n);","}"],1,"reduce 缺少初始值，空数组会抛错","  return values.reduce((sum, n) => sum + n, 0);","空数组没有首元素可作为累加器时会抛出 TypeError。","reduce 累加数字，通常从 0 开始。"],
    ["js-h-03","JavaScript","hard",["const counter = { value: 0,","  start() { setTimeout(function () {","    this.value++;","  }, 0); }","};"],2,"普通回调中的 this 指向发生变化","    counter.value++;","普通函数回调的 this 不再指向 counter。","回调里的 this 要确认绑定来源。"],
    ["js-h-04","JavaScript","hard",["async function saveAll(items) {","  items.forEach(async item => await save(item));","  console.log('全部保存完成');","}"],1,"forEach 不会等待异步回调","  for (const item of items) await save(item);","forEach 不会等待回调中的 Promise，完成提示可能提前执行。","需要顺序等待时用 for...of。"],
    ["js-h-05","JavaScript","hard",["function parse(input) {","  try { return JSON.parse(input); }","  catch (error) { return {}; }","}"],2,"解析失败被静默吞掉，调用方无法区分错误","  catch (error) { throw new Error('JSON 格式错误', { cause: error }); }","返回空对象会把无效输入伪装成合法数据。","错误要反馈，别把失败伪装成成功。"],

    ["py-e-01","Python","easy",["items = [1, 2, 3]","print(items[3])"],1,"列表索引越界","print(items[2])","三个元素的有效索引是 0、1、2。","列表索引从 0 开始。"],
    ["py-e-02","Python","easy",["score = 10","if score = 10:","    print('满分')"],1,"条件语句误用赋值符号","if score == 10:","Python 的 if 比较要用 ==，单等号只用于赋值。","Python 判断用 ==。"],
    ["py-e-03","Python","easy",["player_name = '小夜'","print(player_nmae)"],1,"变量名拼写错误","print(player_name)","变量名必须与定义处完全一致。","复制变量名，别凭记忆拼。"],
    ["py-e-04","Python","easy",["items = [1, 2]","items.append[3]"],1,"把 append 方法写成下标访问","items.append(3)","append 是函数方法，需要使用圆括号调用。","方法调用用圆括号。"],
    ["py-e-05","Python","easy",["for number in [1, 2, 3]","    print(number)"],0,"for 语句末尾缺少冒号","for number in [1, 2, 3]:","Python 复合语句头部必须以冒号结束。","Python 代码块入口要写冒号。"],
    ["py-m-01","Python","medium",["items = ['a', 'b', 'c']","for i in range(len(items) + 1):","    print(items[i])"],1,"range 上界多加一导致越界","for i in range(len(items)):","range 的终点不包含在范围内，len(items)+1 会多访问一次。","range 终点不包含。"],
    ["py-m-02","Python","medium",["with open('note.txt', encoding='utf-8') as f:","    text = f.read","print(text)"],1,"读取文件时漏掉方法调用括号","    text = f.read()","f.read 是方法对象，调用 f.read() 才会读取内容。","读文件要调用 read()。"],
    ["py-m-03","Python","medium",["profile = {'hp': 100}","print(profile['mp'])"],1,"读取不存在的字典键","print(profile.get('mp', 0))","直接索引不存在的键会触发 KeyError。","不确定键存在，用 get。"],
    ["py-m-04","Python","medium",["def add_item(item, items=[]):","    items.append(item)","    return items"],0,"可变列表被用作默认参数","def add_item(item, items=None):","默认参数对象只创建一次，多次调用会共享同一个列表。","默认参数用 None，再在函数内创建。"],
    ["py-m-05","Python","medium",["name = ''.join(['夜', '神'])","if name is '夜神':","    print('欢迎')"],1,"用 is 比较字符串内容","if name == '夜神':","is 判断对象身份，不保证比较字符串内容。","内容比较用 ==，身份判断才用 is。"],
    ["py-h-01","Python","hard",["def total(values):","    result = 0","    for value in values: result += value","    return result","    print('done')"],4,"return 后的语句永远无法执行","    print('done')\n    return result","return 会立即结束当前函数，后续语句不可达。","return 是函数出口。"],
    ["py-h-02","Python","hard",["rows = (x * 2 for x in range(3))","first = list(rows)","second = list(rows)"],2,"生成器被消费后不能再次遍历","second = list(x * 2 for x in range(3))","生成器是一次性迭代器，第一次转换为列表后已经耗尽。","生成器只能消费一次，需要复用就保存列表。"],
    ["py-h-03","Python","hard",["values = [1, 2, 3, 4]","for value in values:","    if value % 2 == 0: values.remove(value)"],2,"遍历列表时原地删除导致漏项","values = [value for value in values if value % 2 != 0]","删除元素会改变列表索引，迭代器可能跳过下一个元素。","过滤列表优先用推导式。"],
    ["py-h-04","Python","hard",["matrix = [[1, 2], [3, 4]]","copy = matrix.copy()","copy[0][0] = 9"],1,"嵌套列表浅拷贝仍共享内层列表","copy = [row[:] for row in matrix]","copy 只复制外层，内层列表仍引用同一对象。","二维列表复制要逐行复制。"],
    ["py-h-05","Python","hard",["async def main():","    tasks = [asyncio.create_task(work(i)) for i in range(3)]","    print('完成')"],2,"任务创建后未等待完成","    await asyncio.gather(*tasks)\n    print('完成')","create_task 只启动任务，不代表任务已完成。","并发任务要 gather 或逐个 await。"],

    ["java-e-01","Java","easy",["int age = 18;",'age = "18";',"System.out.println(age);"],1,"把字符串赋给 int","age = 18;","Java 的 int 不能接收 String。","数值类型与字符串类型不能混用。"],
    ["java-e-02","Java","easy",["int[] nums = {1, 2, 3};","System.out.println(nums[3]);"],1,"数组索引越界","System.out.println(nums[2]);","长度为 3 的数组最大索引是 2。","数组最后索引等于 length - 1。"],
    ["java-e-03","Java","easy",["int score = 100;","if (score = 100) {",'    System.out.println("满分");',"}"],1,"Java 条件中不能用赋值表达式作布尔判断","if (score == 100) {","Java 的 if 条件必须是 boolean，赋值表达式返回 int。","比较用 ==，条件必须是 boolean。"],
    ["java-e-04","Java","easy",['String name = "夜神";',"System.out.println(name.lenght());"],1,"方法名拼写错误","System.out.println(name.length());","String 的长度方法是 length。","length 拼写要完整。"],
    ["java-e-05","Java","easy",["String name = null;","System.out.println(name.length());"],1,"对 null 调用方法触发空指针异常","if (name != null) System.out.println(name.length());","null 引用不能调用实例方法。","调用对象方法前先判空。"],
    ["java-m-01","Java","medium",["List<Integer> values = List.of(1, 2);","values.add(3);"],1,"不可变 List 被修改","List<Integer> values = new ArrayList<>(List.of(1, 2));","List.of 创建不可变列表，add 会抛出 UnsupportedOperationException。","需要修改时用 ArrayList。"],
    ["java-m-02","Java","medium",["int[] nums = {1, 2, 3};","for (int i = 0; i <= nums.length; i++) {","    System.out.println(nums[i]);","}"],1,"循环条件多访问一次数组末尾","i < nums.length","数组长度不是最后一个有效索引。","循环索引小于 length。"],
    ["java-m-03","Java","medium",["Map<String, Integer> hp = new HashMap<>();",'hp.put("player", 100);','int mana = hp.get("mana");'],2,"不存在的 Map 键返回 null，拆箱时触发异常",'int mana = hp.getOrDefault("mana", 0);',"get 对不存在的键返回 null，赋给 int 时会拆箱报错。","Map 取值可用 getOrDefault。"],
    ["java-m-04","Java","medium",['String role = new String("admin");','if (role == "admin") {',"    openPanel();","}"],1,"用 == 比较字符串内容",'if (role.equals("admin")) {',"== 比较引用是否相同，equals 比较字符串内容。","Java 字符串内容比较用 equals。"],
    ["java-m-05","Java","medium",["try {","    save();","} catch (IOException error) {","    // ignore","}"],3,"捕获异常后静默忽略","    throw new UncheckedIOException(error);","吞掉异常会让调用方误以为保存成功。","异常要记录、处理或继续抛出。"],
    ["java-h-01","Java","hard",["static int factorial(int n) {","    return n * factorial(n - 1);","}"],1,"递归缺少终止条件","if (n <= 1) return 1;\n    return n * factorial(n - 1);","递归没有基线条件会持续调用直至栈溢出。","递归必须先写终止条件。"],
    ["java-h-02","Java","hard",["for (String item : items) {","    if (item.isEmpty()) items.remove(item);","}"],1,"增强 for 循环中直接修改集合","items.removeIf(String::isEmpty);","遍历期间结构性修改集合可能触发 ConcurrentModificationException。","过滤集合用 removeIf 或迭代器。"],
    ["java-h-03","Java","hard",["BufferedReader reader = new BufferedReader(new FileReader(path));","String line = reader.readLine();","System.out.println(line);"],0,"资源没有关闭，可能泄漏文件句柄","try (BufferedReader reader = new BufferedReader(new FileReader(path))) { ... }","文件读取完成后应关闭资源，推荐 try-with-resources。","资源用完要关闭，优先 try-with-resources。"],
    ["java-h-04","Java","hard",["class User { String id;","  public boolean equals(Object o) { return o instanceof User && id.equals(((User)o).id); }","}"],1,"重写 equals 却没有同步重写 hashCode","同时实现 hashCode，并基于 id 计算","相等对象必须具有相同 hashCode，否则 HashMap/HashSet 行为异常。","重写 equals，就一起重写 hashCode。"],
    ["java-h-05","Java","hard",["int a = 2_000_000_000;","int b = 1_000_000_000;","int total = a + b;"],2,"大整数相加发生 int 溢出","long total = (long) a + b;","int 只有 32 位范围，超出后会溢出。","大范围数值用 long，并在运算前提升类型。"],

    ["c-e-01","C","easy",["int nums[3] = {1, 2, 3};",'printf("%d", nums[3]);'],1,"数组索引越界",'printf("%d", nums[2]);',"数组三个元素的有效索引是 0 到 2。","C 数组索引从 0 到 n-1。"],
    ["c-e-02","C","easy",["int *value = NULL;",'printf("%d", *value);'],1,"解引用空指针",'if (value != NULL) printf("%d", *value);',"NULL 不指向有效对象，解引用会产生未定义行为。","解引用前检查指针。"],
    ["c-e-03","C","easy",["char name[4];",'strcpy(name, "night");'],1,"目标缓冲区空间不足",'char name[6];\nstrcpy(name, "night");',"night 需要 6 字节，包含结尾的空字符。","字符串数组要给 \\0 留位置。"],
    ["c-e-04","C","easy",["int count = 0;","if (count = 5) {",'    puts("满员");',"}"],1,"条件中误用赋值","if (count == 5) {","单等号会修改 count，而不是比较值。","判断相等用 ==。"],
    ["c-e-05","C","easy",["int age = 18;",'printf("%s", age);'],1,"printf 格式符与参数类型不匹配",'printf("%d", age);',"%s 要求 char*，age 是 int，类型不匹配会导致未定义行为。","格式说明符必须匹配参数类型。"],
    ["c-m-01","C","medium",["int *value = malloc(sizeof(int));","*value = 7;","free(value);",'printf("%d", *value);'],3,"释放内存后继续读取","printf 前不要释放；使用结束后再 free(value);","free 后指针不再指向可用对象，读取属于 use-after-free。","free 之后不能再访问。"],
    ["c-m-02","C","medium",['FILE *file = fopen("data.txt", "r");',"char line[80];","fgets(line, sizeof line, file);"],2,"未检查 fopen 是否成功","if (file != NULL) fgets(line, sizeof line, file);","文件打开失败会返回 NULL，传给 fgets 会出错。","文件操作前检查文件指针。"],
    ["c-m-03","C","medium",['char *word = "night";',"word[0] = 'N';"],1,"修改字符串字面量导致未定义行为",'char word[] = "night";\nword[0] = \'N\';',"字符串字面量通常存储在只读区域，应复制到可写数组。","要修改字符串，使用字符数组。"],
    ["c-m-04","C","medium",["int total;","if (ready) total = 10;",'printf("%d", total);'],2,"变量可能未初始化就被读取","int total = 0;","ready 为假时 total 未赋值，读取其不确定值。","局部变量先初始化再使用。"],
    ["c-m-05","C","medium",["int *items = malloc(count * sizeof(int*));","for (size_t i = 0; i < count; ++i) items[i] = 0;"],0,"为 int 数组分配了指针大小","int *items = malloc(count * sizeof *items);","分配大小应使用元素类型大小，而不是指针大小。","malloc 用 sizeof *pointer。"],
    ["c-h-01","C","hard",["int *value = malloc(sizeof *value);","*value = 9;","free(value);","free(value);"],3,"同一块内存被重复释放","free(value);\nvalue = NULL;","对同一指针重复 free 属于未定义行为。","释放后置 NULL，避免二次释放。"],
    ["c-h-02","C","hard",["char *copy = malloc(strlen(source));","strcpy(copy, source);"],0,"分配长度没有包含字符串结尾的空字符","char *copy = malloc(strlen(source) + 1);","strlen 不包含结尾的 \0，缓冲区至少要多分配一个字节。","字符串长度再加一。"],
    ["c-h-03","C","hard",["int value = 3;","int *ptr = &value;","free(ptr);"],2,"释放了栈上变量的地址","不要对栈变量调用 free(ptr);","free 只能释放动态分配且尚未释放的内存。","谁 malloc，谁负责 free。"],
    ["c-h-04","C","hard",["int values[4] = {1,2,3,4};","int *ptr = values;",'printf("%d", *(ptr + sizeof(int)));'],2,"指针加法把字节数误当元素偏移",'printf("%d", *(ptr + 1));',"指针加法单位是所指元素，不是字节。","指针加 1 就前进一个元素。"],
    ["c-h-05","C","hard",["size_t i = count - 1;","while (i >= 0) {","    use(items[i]);","    --i;","}"],1,"无符号索引永远不会小于零","for (size_t i = count; i-- > 0;) use(items[i]);","size_t 是无符号类型，i >= 0 恒为真，递减会回绕。","无符号倒序用 i-- > 0。"]
  ];
  D.BUG_SAMPLES = BUG_BANK.map((q, index) => ({
    id: q[0], lang: q[1], difficulty: q[2], code: q[3], bugLine: q[4],
    answer: q[5], fix: q[6], explanation: q[7], mnemonic: q[8],
    boss: (index + 1) % 5 === 0
  }));
  D.validateBugSamples = function () {
    if (D.BUG_SAMPLES.length < 60) return false;
    const ids = new Set(), counts = {};
    for (const q of D.BUG_SAMPLES) {
      const key = q.lang + ':' + q.difficulty;
      counts[key] = (counts[key] || 0) + 1;
      if (!q.id || ids.has(q.id) || !Array.isArray(q.code) || q.bugLine < 0 || q.bugLine >= q.code.length) return false;
      if (!q.answer || !q.fix || !q.explanation || !q.mnemonic) return false;
      ids.add(q.id);
    }
    return ids.size === D.BUG_SAMPLES.length &&
      ['JavaScript','Python','Java','C'].every(lang =>
        ['easy','medium','hard'].every(diff => counts[lang + ':' + diff] >= 5)
      );
  };
  D.bugSamplesValid = D.validateBugSamples();
  if (!D.bugSamplesValid) throw new Error('[夜神] Bug 猎杀题库校验失败。');

  /* ============ 卦象推演（每日谜题，日期种子）============ */
  // 规则：给出 3 条线索，推断卦象对应的数字/属性
  D.HEXAGRAMS = [
    { name: '乾', lines: [1,1,1], hint: '天行健，君子以自强不息', meaning: '像天空一样持续运转，保持主动与韧性。', analogy: '像稳定运行的主循环：持续推进，但要有节奏。', answer: '乾', options: ['乾', '坤', '震', '坎'] },
    { name: '兑', lines: [0,1,1], hint: '丽泽，兑；君子以朋友讲习', meaning: '两泽相连，交流、分享与协作会带来成长。', analogy: '像代码评审与结对编程：知识在交流中变清晰。', answer: '兑', options: ['兑', '艮', '乾', '坤'] },
    { name: '离', lines: [1,0,1], hint: '明两作，离；大人以继明照于四方', meaning: '光明相续，保持清晰判断，让问题显现。', analogy: '像可观测性与日志：让系统内部状态变得可见。', answer: '离', options: ['离', '坎', '震', '艮'] },
    { name: '震', lines: [0,0,1], hint: '洊雷，震；君子以恐惧修省', meaning: '雷声提醒人警醒，变化来临时先检查自身。', analogy: '像告警触发后的故障排查：先止损，再定位原因。', answer: '震', options: ['震', '巽', '坎', '兑'] },
    { name: '巽', lines: [1,1,0], hint: '随风，巽；君子以申命行事', meaning: '风能进入细微之处，强调沟通、适应与渐进执行。', analogy: '像配置与特性开关：小步调整，逐层生效。', answer: '巽', options: ['巽', '震', '坎', '离'] },
    { name: '坎', lines: [0,1,0], hint: '水洊至，习坎；君子以常德行', meaning: '水流遇险仍持续前进，强调面对复杂问题保持稳定。', analogy: '像重试与容错机制：失败后恢复，但要设置边界。', answer: '坎', options: ['坎', '离', '乾', '坤'] },
    { name: '艮', lines: [1,0,0], hint: '兼山，艮；君子以思不出其位', meaning: '山与山相叠，知道何时停下，守住边界。', analogy: '像权限与模块边界：不越权、不让状态随意扩散。', answer: '艮', options: ['艮', '兑', '巽', '震'] },
    { name: '坤', lines: [0,0,0], hint: '地势坤，君子以厚德载物', meaning: '大地承载万物，强调基础、包容与稳定支撑。', analogy: '像数据库与基础设施：默默承载上层功能。', answer: '坤', options: ['坤', '乾', '艮', '离'] }
  ];

  /* 每次加载自动核验八卦：lines 严格按用户界面约定的「从上到下」存储。 */
  D.HEXAGRAM_PATTERN_MAP = {
    '乾': '111', '兑': '011', '离': '101', '震': '001',
    '巽': '110', '坎': '010', '艮': '100', '坤': '000'
  };
  D.validateHexagrams = function () {
    const expected = D.HEXAGRAM_PATTERN_MAP;
    const seen = new Set();
    if (D.HEXAGRAMS.length !== 8) return false;
    for (const hex of D.HEXAGRAMS) {
      if (!hex || !Array.isArray(hex.lines) || hex.lines.length !== 3) return false;
      const pattern = hex.lines.map(v => v === 1 ? '1' : v === 0 ? '0' : '?').join('');
      if (expected[hex.name] !== pattern || hex.answer !== hex.name || seen.has(pattern)) return false;
      if (!Array.isArray(hex.options) || !hex.options.includes(hex.answer)) return false;
      seen.add(pattern);
    }
    return seen.size === 8 && Object.keys(expected).length === 8;
  };
  D.hexagramDataValid = D.validateHexagrams();
  if (!D.hexagramDataValid) throw new Error('[夜神] 八卦数据自动校验失败，请检查爻序与卦名映射。');

  /* ============ 星轨弹幕：敌人弹幕图案 ============ */
  D.BULLET_PATTERNS = ['ring', 'spiral', 'aimed', 'wall'];

  /* ============ 代码炼金：合成表 ============ */
  // 两两合成，得到更高阶的"道纹"
  const alchemyRecipe = (a, b, out, rarity, icon, desc, code) => ({ a, b, out, rarity, icon, desc, code });
  D.ALCHEMY = {
    base: ['变量', '循环', '条件', '函数'],
    recipes: [
      alchemyRecipe('变量','变量','数组','普通','▦','把多个值按顺序收进一个容器。',['const items = [1, 2, 3];','items.push(4);','console.log(items.length);']),
      alchemyRecipe('数组','循环','遍历','普通','↻','用循环依次访问集合中的元素。',['for (const item of items) {','  console.log(item);','}']),
      alchemyRecipe('数组','条件','过滤','精良','⌁','按条件保留符合要求的元素。',['const active = users.filter(u =>','  u.enabled',' );']),
      alchemyRecipe('变量','函数','闭包','精良','❖','函数记住创建时的词法环境。',['function makeCounter() {','  let n = 0;','  return () => ++n;']),
      alchemyRecipe('函数','条件','递归','精良','⟳','函数根据条件调用自身并逐步收敛。',['function walk(n) {','  if (n <= 0) return;','  walk(n - 1);']),
      alchemyRecipe('循环','函数','高阶函数','精良','ƒ','把函数作为参数或返回值进行组合。',['const run = fn => {','  for (const x of data) fn(x);','};']),
      alchemyRecipe('数组','递归','算法','稀有','✧','把问题拆成可重复处理的步骤。',['function sum(a) {','  if (!a.length) return 0;','  return a[0] + sum(a.slice(1));']),
      alchemyRecipe('闭包','算法','架构','史诗','♜','把职责、状态与算法组织成清晰结构。',['const service = createService();','const result = service.run(input);','service.dispose();']),
      alchemyRecipe('数组','函数','映射','普通','⇢','把集合中的每个元素转换成新值。',['const doubled = nums.map(n =>','  n * 2',' );']),
      alchemyRecipe('数组','数组','矩阵','精良','▦','用二维结构表示行与列。',['const matrix = [[1, 2],','                 [3, 4]];','console.log(matrix[1][0]);']),
      alchemyRecipe('矩阵','循环','矩阵遍历','精良','⌗','使用嵌套循环访问二维数据。',['for (const row of matrix) {','  for (const cell of row) use(cell);','}']),
      alchemyRecipe('函数','函数','组合函数','精良','⨉','把多个小函数组合成一个处理流程。',['const compose = (f, g) => x =>','  f(g(x));','const result = compose(a, b)(v);']),
      alchemyRecipe('变量','条件','状态','普通','◈','用布尔值或枚举描述程序当前状态。',['let isReady = false;','if (loaded) isReady = true;','console.log(isReady);']),
      alchemyRecipe('状态','函数','状态更新','精良','⇧','通过受控函数更新状态，避免散落修改。',['function setReady(state, value) {','  return { ...state, ready: value };','}']),
      alchemyRecipe('闭包','数组','缓存','稀有','▤','在闭包中保存已计算结果以便复用。',['function memoStore() {','  const cache = new Map();','  return key => cache.get(key);']),
      alchemyRecipe('缓存','条件','记忆化','稀有','✺','计算前先查缓存，减少重复工作。',['if (cache.has(key)) return cache.get(key);','const value = compute(key);','cache.set(key, value);']),
      alchemyRecipe('算法','条件','回溯','稀有','⌘','尝试选择，失败时撤销并探索其他分支。',['choose(option);','if (!valid()) undo(option);','else searchNext();']),
      alchemyRecipe('算法','函数','迭代器','精良','⇥','把逐步产出值的过程封装成统一接口。',['function* ids() {','  yield 1;','  yield 2;']),
      alchemyRecipe('循环','条件','守卫循环','普通','⛨','在循环体入口检查退出条件与边界。',['while (running) {','  if (shouldStop()) break;','  tick();']),
      alchemyRecipe('数组','过滤','数据管道','稀有','⋈','把过滤与后续处理串成数据流。',['const output = input','  .filter(isValid)','  .map(normalize);']),
      alchemyRecipe('映射','过滤','转换管道','稀有','⤳','先转换再筛选，形成可组合管线。',['const output = rows','  .map(toViewModel)','  .filter(isVisible);']),
      alchemyRecipe('回调','变量','事件','精良','⚑','用事件名与回调函数描述一次通知。',['button.addEventListener(','  "click", onClick',' );']),
      alchemyRecipe('事件','函数','回调','普通','↪','把稍后执行的函数交给调用方。',['function load(done) {','  readFile(done);','}']),
      alchemyRecipe('回调','函数','Promise','稀有','◇','用 Promise 表达未来完成或失败的结果。',['return new Promise((resolve) => {','  resolve(value);','});']),
      alchemyRecipe('Promise','函数','异步函数','稀有','⌁','用 async/await 编排异步步骤。',['async function load() {','  const data = await read();','  return data;']),
      alchemyRecipe('异步函数','循环','并发任务','史诗','✣','并发启动多个任务，再统一等待结果。',['const tasks = ids.map(loadOne);','const results = await Promise.all(tasks);','return results;']),
      alchemyRecipe('数组','异步函数','批量请求','史诗','⇶','把集合映射为并发请求并汇总响应。',['const jobs = urls.map(fetchOne);','const responses = await Promise.all(jobs);','return responses;']),
      alchemyRecipe('矩阵','函数','张量','史诗','▧','用多维数组表达更高维的数据结构。',['const tensor = [[[1, 2]],','                 [[3, 4]]];','console.log(tensor[1][0][1]);']),
      alchemyRecipe('张量','循环','向量化','史诗','⟷','把逐元素操作转成批量数据运算。',['const result = values.map(v =>','  v * scale',' );']),
      alchemyRecipe('缓存','映射','索引','稀有','⌕','用键值结构快速定位目标数据。',['const index = new Map();','index.set(user.id, user);','const found = index.get(id);']),
      alchemyRecipe('架构','索引','框架','传说','♛','将模块、索引和约定组合为可扩展框架。',['const app = createApp({ routes });','app.use(plugin);','app.listen(port);'])
    ],
    maxSteps: 12
  };
  D.ALCHEMY.knowledge = Object.fromEntries(D.ALCHEMY.recipes.map(r => [r.out, r]));
  D.validateAlchemy = function () {
    const pairs = new Set();
    if (D.ALCHEMY.recipes.length < 30) return false;
    for (const r of D.ALCHEMY.recipes) {
      const pair = [r.a, r.b].sort().join('|');
      if (pairs.has(pair) || !r.out || !r.rarity || !r.icon || !r.desc || !Array.isArray(r.code) || r.code.length !== 3) return false;
      pairs.add(pair);
    }
    return pairs.size === D.ALCHEMY.recipes.length;
  };
  D.alchemyDataValid = D.validateAlchemy();
  if (!D.alchemyDataValid) throw new Error('[夜神] 代码炼金配方表校验失败。');

  /* ============ 秘境总览（主菜单）============ */
  D.REALMS = [
    { id: 'weave',   name: '符文织阵', sub: '代码即肉身 · 读敌源码编排反制', icon: '⚔', color: '#7c9cff', unlockLv: 1 },
    { id: 'rhythm',  name: '心流节奏', sub: '合拍落符，连击入定', icon: '♪', color: '#6cf0ff', unlockLv: 1 },
    { id: 'bughunt', name: 'Bug 猎杀', sub: '限时找出代码中的妖兽', icon: '🐛', color: '#ff7c6c', unlockLv: 2 },
    { id: 'hexagram',name: '卦象推演', sub: '每日一卦，参悟天机', icon: '☯', color: '#c58cff', unlockLv: 3 },
    { id: 'danmaku', name: '星轨弹幕', sub: '躲弹幕、收星尘', icon: '✦', color: '#ffcf5c', unlockLv: 4 },
    { id: 'alchemy', name: '代码炼金', sub: '两两合成道纹', icon: '⚗', color: '#9cff6c', unlockLv: 5 }
  ];

})(window);
