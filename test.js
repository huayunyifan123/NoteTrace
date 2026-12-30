const {test} = require("node:test");
const assert = require("node:assert/strict");
const {split,tokens,build,prompt} = require("./search.js");
const parts = split("课.md","# 课程\r\n## 数据库\r\n回滚事务\r\n撤销写入\r\n\r\n## 日志\r\n重做记录");
const search = build(parts);
test("Chinese bigrams, Latin case and width",()=>assert.deepEqual(tokens("数据库 ＢＭ25"),["数据","据库","bm25"]));
test("heading path and CRLF line range",()=>assert.deepEqual(parts[0],{name:"课.md",title:"课程 / 数据库",start:3,end:4,body:"回滚事务\n撤销写入"}));
test("no inherited sibling heading",()=>assert.equal(parts[1].title,"课程 / 日志"));
test("long line keeps original line number",()=>assert.deepEqual(split("x","文".repeat(843)).map(x=>[x.start,x.body.length]),[[1,420],[1,420],[1,3]]));
test("empty corpus",()=>assert.deepEqual(build([])("测试"),[]));
test("unrelated query",()=>assert.deepEqual(search("海洋生物"),[]));
test("empty query",()=>assert.deepEqual(search("  "),[]));
test("rank and limit",()=>assert.equal(search("日志重做 课程",1)[0].start,7));
test("repeated keywords",()=>assert.deepEqual(search("回滚 回滚"),search("回滚")));
test("no prompt without evidence",()=>assert.equal(prompt("x",[]),""));
test("source in prompt",()=>assert.match(prompt("回滚",search("回滚")),/课.md · 课程 \/ 数据库 L3–4/));
test("boost can change rank",()=>{
  const find=build(split("a","回滚 回滚\n# 回滚\n示例"));
  assert.equal(find("回滚",1,1)[0].start,1);
  assert.equal(find("回滚")[0].start,3);
});
test("disk synonyms in both directions",()=>{
  assert.equal(build(split("x","磁盘损坏"))("硬盘坏了")[0]?.body,"磁盘损坏");
  assert.equal(build(split("x","硬盘容量"))("磁盘")[0]?.body,"硬盘容量");
});
test("preserve exact matches and avoid duplicate credit",()=>{
  const find=build(split("x","硬盘容量\n\n磁盘容量"));
  assert.equal(find("硬盘")[0].body,"硬盘容量");
  assert.deepEqual(find("硬盘 磁盘"),find("硬盘 磁盘 硬盘"));
});
test("boundary phrase only, not a partial match",()=>{
  const find=build(split("x","边界值测试"));
  assert.equal(find("临界点怎么挑").length,1);
  assert.equal(find("临界温度").length,0);
});

test('shared hybrid retrieval benchmark',()=>require('./evaluate.js'));
