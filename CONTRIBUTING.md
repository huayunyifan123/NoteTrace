# 第一次修改 · 让“硬盘”也能搜到“磁盘”

**复现。** 打开 index.html，输入“硬盘坏了怎么办”。初版搜不到故障恢复。换成“磁盘损坏”再搜一次，观察差异。可以先写下自己的判断。

**补测试。** 在 test.js 末尾加入下面的回归测试。运行 node test.js，确认新测试失败，已有 12 项仍通过。

    test("保留硬盘原词并补充磁盘",()=>{
      const find=build(split("示例.md","磁盘损坏后先还原备份。\n\n硬盘容量按需选择。"));
      const hits=find("硬盘");
      assert.equal(hits.length,2);
      assert(hits.some(h=>h.body.includes("磁盘损坏")));
      assert(hits.some(h=>h.body.includes("硬盘容量")));
    });

**修改。** 在 search.js 的 search 函数中找到 const q = [...new Set(tokens(query))], hits = []; 这一行。在它下面加一行，保留用户原词，再追加检索词。

    if (q.includes("硬盘") && !q.includes("磁盘")) q.push("磁盘");

**验证。** 再运行 node test.js 与 node eval.js。检查新测试、原有测试和“硬盘坏了怎么办”的命中名次。刷新项目里的 index.html 后重试。独立演示版 HTML 内嵌了旧代码，修改源码时请用项目目录里的 index.html。

**提交。** 建议提交说明为 fix: expand 硬盘 queries to include 磁盘 with regression test。记录真实的命中数变化。这个修复只覆盖一种表达，还可能让“硬盘容量”带出无关的故障段落。请自己再选一个例子检查这种副作用。

贡献其他仓库时，请先读对方的贡献指南，确认是否接受 AI 辅助代码。提交最小变更并说明复现方式、测试结果和局限。
