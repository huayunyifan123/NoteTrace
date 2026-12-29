const fs = require("node:fs");
const path = require("node:path");
const {build,split}=require("./search.js");
const sample=fs.readFileSync(path.join(__dirname,"course.md"),"utf8");
const find=build(split("course.md",sample));
const cases=[
  ["转账扣款之后入账失败怎么办","事务回滚"],
  ["磁盘损坏后怎么恢复已提交的事务","故障恢复"],
  ["如何给主管隐藏员工的个人信息","视图"],
  ["只查学号能利用班级索引吗","联合索引"],
  ["读到了未提交的数据","读写冲突"],
  ["分数为0到100如何选测试值","边界值测试"],
  ["父图和子图的输入输出","数据流图"],
  ["优惠券用include还是extend","用例关系"],
  ["首个任务需要多少周期","流水线"],
  ["平均访存时间怎么算","缓存命中"],
  ["按词项找文档列表","倒排索引"],
  ["Hit@3能否判断回答正确","检索评测"],
  ["硬盘坏了怎么办","故障恢复"],
  ["撤销汇款","事务回滚"],
  ["临界点怎么挑","边界值测试"]
];
for (const boost of [1,1.6]) {
  let first=0, top=0;
  for (const [q,expected] of cases) {
    const hits = find(q,3,boost);
    const rank = hits.findIndex(h=>h.title.endsWith(" / "+expected))+1;
    if (rank===1) first++;
    if (rank>0) top++;
    console.log(rank || "未命中",q,"→",expected);
  }
  console.log("标题权重",boost,"Hit@1",first+"/"+cases.length,"Hit@3",top+"/"+cases.length);
}

