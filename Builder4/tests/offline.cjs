// 在 Node 内模拟离线缓存事件，校验带版本号的请求、断网回退及缓存隔离。
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const site=process.argv[2];
async function test(fail){
  const listeners={},values=new Map(),deleted=[];
  const scope="http://127.0.0.1:18765/";
  const context=vm.createContext({
    URL,console,
    self:{registration:{scope},addEventListener(k,fn){listeners[k]=fn;},skipWaiting(){},clients:{claim(){}}},
    caches:{
      open:()=>({put:(key,v)=>values.set(key,v),match:key=>values.get(key)}),
      keys:()=>["cloud-builder4-old","other-app"],delete:k=>deleted.push(k)
    },
    fetch:async url=>{
      if(fail&&url.endsWith("meta.json"))return {ok:false};
      const file=path.join(site,new URL(url).pathname);
      return {ok:true,file,clone(){return this;},json:()=>JSON.parse(fs.readFileSync(file,"utf8"))};
    }
  });
  vm.runInContext(fs.readFileSync(path.join(site,"b4-sw.js"),"utf8"),context);
  let p;
  const ev={waitUntil:q=>p=q,respondWith:q=>p=q};
  listeners.install(ev);
  if(fail){await assert.rejects(p); assert.deepEqual(deleted,[]);return;}
  await p;
  listeners.activate(ev);await p;
  assert.deepEqual(deleted,["cloud-builder4-old"]);
  context.fetch=()=>{throw Error("离线状态不应请求网络")};
  for(const name of ["","data/meta.json?v=demo","b4-panel.js?v=demo"]){
    listeners.fetch({...ev,request:{url:scope+name,method:"GET"}});
    assert.ok((await p).ok);
  }
}
test(false).then(()=>test(true)).then(()=>console.log("通过：离线缓存命中、隔离与下载失败")).catch(e=>{console.error(e);process.exitCode=1});
