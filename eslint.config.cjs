// Classic scripts share a browser global scope. Declare only actual peer bindings.
const {files,index,sources} = require("./tools/find.cjs");
const globals = require("globals");
// Catch duplicate lexical bindings across files before the browser reaches them.
new (require("node:vm").Script)(files.map(file=>sources[file]).join("\n;\n"));
module.exports = files.map(file=>({
  files:[file],
  languageOptions:{
    sourceType:"script",
    globals:{...globals.browser,...Object.fromEntries(index.filter(e=>e.file!==file).map(e=>[e.name,e.writable?"writable":"readonly"]))}
  },
  rules:{
    "no-undef":"error","no-redeclare":"error","no-const-assign":"error","no-unreachable":"error",
    "no-dupe-keys":"error","no-dupe-args":"error","no-duplicate-case":"error","no-func-assign":"error",
    "valid-typeof":"error","use-isnan":"error","no-global-assign":"error","no-unexpected-multiline":"error"
  }
}));
