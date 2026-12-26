// 逻辑层测试，模拟原站的少量 DOM 接口，不启动浏览器。
"use strict";
const vm=require("node:vm");
const fs=require("node:fs");
const assert=require("node:assert/strict");
const path=require("node:path");
const root=process.argv[2];
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const next=()=>new Promise(resolve=>setImmediate(resolve));
async function run(blocked=false) {
  const nodes=new Map();
  function node(sel){
    if(!nodes.has(sel)){
      const listeners={};
      nodes.set(sel,{textContent:"",innerHTML:"",value:"",dataset:{},children:[],
        querySelector:node,querySelectorAll:()=>[],addEventListener(k,fn){listeners[k]=fn;},
        emit(type,ev){return listeners[type]?.(ev)},contains:()=>false,
        closest:()=>null,scrollIntoView(){},replaceChildren(){},classList:{toggle(){}},
        setAttribute(){},append(){},prepend(){},after(){},hasAttribute:()=>false});
    }
    return nodes.get(sel);
  }
  const document=node("document");
  const sample={textContent:"科研 A 研发",querySelector:s=>s===".diag-name"?{textContent:"科研"}:{textContent:"A"}};
  document.querySelectorAll=s=>s==="#strengthDiagnosis .diagnosis-row"?[sample]:[];
  document.createElement=()=>node("created");
  document.body=node("body");
  const store={};
  const context=vm.createContext({
    window:null,console,document,navigator:{},addEventListener(){},MutationObserver:class{observe(){}},
    queueMicrotask,setTimeout,clearTimeout,
    localStorage:{getItem:k=>{if(blocked)throw Error("blocked");return store[k]},setItem:(k,v)=>store[k]=v}
  });
  context.window=context;
  for (const name of ["app.js","b4-info.js","b4-core.js","b4-panel.js"])
    await vm.runInContext(read(name),context,{filename:name});
  const host=node("#builder4");
  const page=node("#b4-content");
  const click=async(b4,arg="")=>{
    host.emit("click",{target:{closest:()=>({dataset:{b4,arg}})}});
    await next();
    assert.doesNotMatch(node("#b4-message").textContent,/操作未完成/);
  };
  assert.match(host.innerHTML,/构筑库/);
  assert.match(node("created").innerHTML,/实时结算/);
  const state=()=>vm.runInContext("STATE",context);
  await click("tab","library");
  node("#b4-name").value="接口存档";
  await click("save");
  assert.match(page.innerHTML,/接口存档/);
  node("#pick").onclick();document.emit("change",{target:node("#pick")});await next();
  assert.equal(state().civics.length,1);
  await click("undo");assert.equal(state().civics.length,0);
  await click("redo");assert.equal(state().civics.length,1);
  sample.textContent="科研 B 研发";
  await click("compare","0");assert.match(page.innerHTML,/测试理念/);
  assert.match(page.innerHTML,/A 研发/);
  assert.match(page.innerHTML,/B 研发/);
  await click("load","0");assert.equal(state().civics.length,0);
  await click("tab","suggest");assert.match(page.innerHTML,/测试理念/);
  await click("tab","route");await click("seed");assert.match(page.innerHTML,/测试起源/);
  await click("tab","fleet");
  node("#b4-weapon").value="w";node("#b4-count").value="2";node("#b4-slots").value="3";
  await click("addLine");assert.match(page.innerHTML,/12\.00/);
  await click("tab","search");
  await new Promise(resolve=>setTimeout(resolve,40));
  assert.match(node("#b4-hits").innerHTML,/波谱测试/);
  await click("hit","1");assert.match(node("#b4-detail").innerHTML,/光学试验/);
  await click("planTech","1");
  await click("tab","route");assert.match(page.innerHTML,/光学试验/);
  await click("tab","tools");assert.match(page.innerHTML,/下载离线数据/);
  if(blocked)assert.deepEqual(store,{});
  else assert.equal(JSON.parse(store["cloud-builder-v1"]).saved.length,1);
}
run().then(()=>run(true)).then(()=>console.log("通过：扩展 7 个面板、读写、撤销重做、路线与存储受限")).catch(e=>{console.error(e);process.exitCode=1});
