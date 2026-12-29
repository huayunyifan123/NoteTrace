const fs=require("node:fs");
const path=require("node:path");
const sample=fs.readFileSync(path.join(__dirname,"course.md"),"utf8");
fs.writeFileSync(path.join(__dirname,"example.js"),"window.sampleNotes="+JSON.stringify(sample)+";");
