/* ============================================================
   夜神 NOCTURNE·DEV — 语言图鉴数据（28 语言 · 5 流派）
   ============================================================ */
(function () {
  "use strict";

  const L = function (lines) { return lines.join("\n"); };

  window.LANGS = [
    /* —— 系统级 —— */
    { id: "rust", glyph: "🦀", name: "Rust", tag: "系统 · 无GC", quote: "fearless concurrency", cat: "sys",
      code: L([
        "fn main() {",
        "    let night = vec![\"星\", \"月\", \"码\"];",
        "    for (i, s) in night.iter().enumerate() {",
        "        println!(\"{} → {}\", i, s);",
        "    }",
        "}",
      ]) },
    { id: "cpp", glyph: "⚙️", name: "C++", tag: "性能之王", quote: "zero-cost abstractions", cat: "sys",
      code: L([
        "#include <iostream>",
        "int main() {",
        "    constexpr auto night = 0xDEAD;",
        "    std::cout << std::hex << night",
        "              << std::endl;  // 与神同码",
        "    return 0;",
        "}",
      ]) },
    { id: "go", glyph: "🐹", name: "Go", tag: "并发达人", quote: "less is more", cat: "sys",
      code: L([
        "func main() {",
        "    ch := make(chan string, 3)",
        "    go func() { ch <- \"星辰\" }()",
        "    go func() { ch <- \"大海\" }()",
        "    go func() { ch <- \"代码\" }()",
        "    for i := 0; i < 3; i++ {",
        "        fmt.Println(<-ch)",
        "    }",
        "}",
      ]) },
    { id: "c", glyph: "🎯", name: "C", tag: "万物之母", quote: "dennis ritchie's gift", cat: "sys",
      code: L([
        "#include <stdio.h>",
        "int main(void) {",
        "    puts(\"夜神 · C 的力量\");",
        "    return 0;",
        "}",
      ]) },
    { id: "zig", glyph: "⚡", name: "Zig", tag: "新锐系统", quote: "communicate intent precisely", cat: "sys",
      code: L([
        "const std = @import(\"std\");",
        "pub fn main() void {",
        "    std.debug.print(\"夜神 · Zig 之锋\\n\", .{});",
        "}",
      ]) },
    { id: "asm", glyph: "🧬", name: "Assembly", tag: "底层真言", quote: "speak to the metal", cat: "sys",
      code: L([
        "section .data",
        "    msg db \"夜神\", 10",
        "section .text",
        "    global _start",
        "_start:",
        "    mov rax, 1      ; write",
        "    mov rdi, 1      ; stdout",
        "    mov rsi, msg",
        "    mov rdx, 7",
        "    syscall",
      ]) },
    { id: "nim", glyph: "👑", name: "Nim", tag: "敏捷之蛇", quote: "efficiency meets elegance", cat: "sys",
      code: L([
        "import std/strutils",
        "let night = @[\"星\", \"月\", \"码\"]",
        "echo night.join(\" · \")",
      ]) },

    /* —— 脚本胶水 —— */
    { id: "python", glyph: "🐍", name: "Python", tag: "万物胶水", quote: "simple is better", cat: "glue",
      code: L([
        "class NightGod:",
        "    def __init__(self, soul):",
        "        self.soul = soul",
        "",
        "    def compile(self):",
        "        return f\"{self.soul} 不眠\"",
        "",
        "print(NightGod(\"代码\").compile())",
      ]) },
    { id: "ruby", glyph: "💎", name: "Ruby", tag: "优雅至上", quote: "designed for happiness", cat: "glue",
      code: L([
        "class NightGod",
        "  def initialize(soul) = @soul = soul",
        "  def compile = \"#{@soul} 不眠\"",
        "end",
        "puts NightGod.new(\"代码\").compile",
      ]) },
    { id: "php", glyph: "🐘", name: "PHP", tag: "网页老兵", quote: "the web workhorse", cat: "glue",
      code: L([
        "<?php",
        "class NightGod {",
        "  public function compile(): string {",
        "    return \"代码不眠\";",
        "  }",
        "}",
        "echo (new NightGod)->compile();",
      ]) },
    { id: "lua", glyph: "🌙", name: "Lua", tag: "嵌入式精灵", quote: "small is powerful", cat: "glue",
      code: L([
        "local night = {\"星\", \"月\", \"码\"}",
        "for i, s in ipairs(night) do",
        "  print(i, s)",
        "end",
      ]) },
    { id: "bash", glyph: "🐚", name: "Bash", tag: "终端咒语", quote: "glue of the unix gods", cat: "glue",
      code: L([
        "#!/usr/bin/env bash",
        "for s in 星 月 码; do",
        "  echo \"$s 光\"",
        "done",
      ]) },
    { id: "perl", glyph: "🐪", name: "Perl", tag: "文本法师", quote: "there's more than one way", cat: "glue",
      code: L([
        "my @night = qw(星 月 码);",
        "print join(\" · \", @night), \"\\n\";",
      ]) },

    /* —— 函数教派 —— */
    { id: "haskell", glyph: "λ", name: "Haskell", tag: "纯函数教派", quote: "avoid success at all costs", cat: "fn",
      code: L([
        "nightGod :: [Soul] -> [Star]",
        "nightGod = map illuminate",
        "  where",
        "    illuminate s = Star s",
        "",
        "main = print (nightGod souls)",
      ]) },
    { id: "elixir", glyph: "🧪", name: "Elixir", tag: "灵药魔语", quote: "let it crash", cat: "fn",
      code: L([
        "defmodule NightGod do",
        "  def compile(soul), do: \"#{soul} 不眠\"",
        "end",
        "IO.puts NightGod.compile(\"代码\")",
      ]) },
    { id: "clojure", glyph: "🔮", name: "Clojure", tag: "Lisp 现身", quote: "code as data", cat: "fn",
      code: L([
        "(def night [\"星\" \"月\" \"码\"])",
        "(doseq [s night] (println s))",
      ]) },
    { id: "fsharp", glyph: "ƒ", name: "F#", tag: ".NET 函数派", quote: "functional first", cat: "fn",
      code: L([
        "let night = [\"星\"; \"月\"; \"码\"]",
        "List.iter (printfn \"%s\") night",
      ]) },
    { id: "ocaml", glyph: "🐫", name: "OCaml", tag: "ML 后裔", quote: "fast & safe", cat: "fn",
      code: L([
        "let night = [\"星\"; \"月\"; \"码\"]",
        "let () = List.iter print_endline night",
      ]) },
    { id: "scala", glyph: "∑", name: "Scala", tag: "并发交响", quote: "scalable language", cat: "fn",
      code: L([
        "object NightGod extends App {",
        "  val stars = List(\"星\", \"月\", \"码\")",
        "  stars.foreach(println)",
        "}",
      ]) },

    /* —— 前端 & 移动 —— */
    { id: "ts", glyph: "🔷", name: "TypeScript", tag: "类型神谕", quote: "types are tests", cat: "web",
      code: L([
        "interface Night {",
        "  soul: string;",
        "  passion: number;",
        "}",
        "",
        "const night: Night = {",
        "  soul: \"代码\",",
        "  passion: Infinity,",
        "};",
      ]) },
    { id: "javascript", glyph: "🟨", name: "JavaScript", tag: "万维网之魂", quote: "the language of the web", cat: "web",
      code: L([
        "const night = [\"星\", \"月\", \"码\"];",
        "night.map(s => s + \"·光\")",
        "     .forEach(console.log);",
      ]) },
    { id: "dart", glyph: "🎯", name: "Dart", tag: "跨平台飞镖", quote: "dart to fly", cat: "web",
      code: L([
        "void main() {",
        "  final night = ['星', '月', '码'];",
        "  print(night.join(' · '));",
        "}",
      ]) },
    { id: "swift", glyph: "🕊️", name: "Swift", tag: "苹果之灵", quote: "safe, fast, expressive", cat: "web",
      code: L([
        "struct NightGod {",
        "    let soul = \"代码\"",
        "    func compile() -> String {",
        "        \"\\(soul) 不眠\"",
        "    }",
        "}",
        "print(NightGod().compile())",
      ]) },
    { id: "kotlin", glyph: "🏰", name: "Kotlin", tag: "安卓新王", quote: "concise and safe", cat: "web",
      code: L([
        "data class Night(val soul: String)",
        "fun main() {",
        "    val n = Night(\"代码\")",
        "    println(\"${n.soul} 不眠\")",
        "}",
      ]) },
    { id: "java", glyph: "☕", name: "Java", tag: "企业霸主", quote: "write once, run anywhere", cat: "web",
      code: L([
        "public class NightGod {",
        "    public static void main(String[] args) {",
        "        System.out.println(\"夜神不眠\");",
        "    }",
        "}",
      ]) },

    /* —— 数据圣所 —— */
    { id: "sql", glyph: "🗄️", name: "SQL", tag: "数据之门", quote: "ask the data", cat: "data",
      code: L([
        "SELECT star, wish",
        "FROM night_sky",
        "WHERE brightness > 0.8",
        "ORDER BY wish DESC;",
      ]) },
    { id: "r", glyph: "📊", name: "R", tag: "数据之眼", quote: "statistics as language", cat: "data",
      code: L([
        "night <- c(\"星\", \"月\", \"码\")",
        "cat(paste(night, collapse = \" · \"))",
      ]) },
    { id: "julia", glyph: "🎛️", name: "Julia", tag: "科学计算", quote: "walks like python, runs like C", cat: "data",
      code: L([
        "function nightgod(soul)",
        "    println(\"$soul 不眠\")",
        "end",
        "nightgod(\"代码\")",
      ]) },
  ];

  window.CATS = [
    { id: "all", name: "全部 · 28" },
    { id: "sys", name: "系统级" },
    { id: "glue", name: "脚本胶水" },
    { id: "fn", name: "函数教派" },
    { id: "web", name: "前端&移动" },
    { id: "data", name: "数据圣所" },
  ];
})();
