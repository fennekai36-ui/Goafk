// Rebuild the index in memory so edits never leave stale line numbers.
const fs = require("node:fs");
const acorn = require("acorn");
const files = [...fs.readFileSync("index.html","utf8").matchAll(/<script src="([\w.-]+\.js)/g)].map(m=>m[1]);
const index = [];
const sources = {};
for(const file of files) {
  const src = sources[file] = fs.readFileSync(file,"utf8");
  const ast = acorn.parse(src,{ecmaVersion:"latest",locations:true});
  for(const node of ast.body){
    const entries = node.type==="VariableDeclaration" ? node.declarations : [node];
    for(const entry of entries){
      if(entry.id?.name) index.push({name:entry.id.name,file,start:node.loc.start.line,end:node.loc.end.line,
        writable:node.kind==="let"||node.kind==="var"});
    }
  }
}
module.exports={files,index,sources};
if(require.main===module){
  const [query,mode]=process.argv.slice(2);
  if(!query || !/^[\w$.-]+$/.test(query)){
    console.error("node tools/find.cjs idleReward [--body|--refs]"); process.exit(2);
  }
  const exact=index.filter(e=>e.name===query);
  const hits=exact.length?exact:index.filter(e=>(e.file+" "+e.name).toLowerCase().includes(query.toLowerCase()));
  if(mode==="--refs"){
    const re=new RegExp("(?<![\\w$])"+query.replace(/[.$]/g,"\\$&")+"(?![\\w$])");
    for(const file of files){
      const lines=sources[file].split("\n").flatMap((line,i)=>re.test(line)?[i+1]:[]);
      if(lines.length)console.log(file+":"+lines.join(","));
    }
  }else{
    for(const e of hits.slice(0,30)){
      console.log(e.file+":"+e.start+"-"+e.end+" "+e.name);
      if(mode==="--body"&&exact.length)console.log(sources[e.file].split("\n").slice(e.start-1,e.end).join("\n"));
    }
    if(!hits.length)process.exitCode=1;
    if(hits.length>30)console.log("Ещё "+(hits.length-30)+". Уточните запрос.");
  }
}
