// 运行 node tests/layout.cjs，使用本机 Edge 及临时用户目录，不修改浏览器设置。
const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const edge=process.env.EDGE_PATH||String.raw`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`;
async function test(){
  const errors=[];
  const check=(ok,msg)=>{if(!ok) errors.push(msg)};
  const q=s=>document.querySelector(s);
  const all=s=>Array.from(document.querySelectorAll(s));
  const press=s=>q(s).click();
  const visible=e=>e&&e.getBoundingClientRect().height>0;
  for(let i=0;!q('[data-sclass]')&&i<250;i++)await new Promise(r=>setTimeout(r,50));
  check(loadedFiles.size===CORE_FILES.length,'only core on startup');
  const stats=[];
  const inspect=async detail=>{
    if (!detail) throw Error("缺少详情入口");
    const key=detail.dataset.choiceKey;
    const hash=encodeShareHash();
    const summary=detail.querySelector('summary');
    summary.scrollIntoView({block:'center'});
    const box=summary.getBoundingClientRect();
    const hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
    check(summary.contains(hit),'details hit '+key+' '+box.x+','+box.y+' '+hit?.outerHTML.slice(0,70));
    hit?.click();
    await new Promise(r=>setTimeout(r,25));
    check(detail.open && visible(detail.querySelector('div')),'details '+key);
    check(encodeShareHash()===hash,'unexpected selection '+key);
    check(expandedChoices.has(key),'missing state '+key);
    detail.querySelector('summary').click();
  };
  for(const view of ['setup','mid','ships','late','codex']){
    press('[data-view="'+view+'"]');
    const shown=all('.view.active .collapsible-card');
    if(view==='mid'||view==='late')press('#themeToggle');
    for(const card of shown){
      const head=card.querySelector('.card-head');
      const key=head.dataset.collapseTrigger||head.id;
      const body=card.querySelector('.card-collapse-body')||q('#secondaryHint');
      const click=()=>{
        head.scrollIntoView({block:'center'});
        const box=head.querySelector('.collapse-indicator').getBoundingClientRect();
        const hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
        check(head.contains(hit),'hit '+key);
        hit?.click();
      };
      if(head.getAttribute('aria-expanded')==='true')click();
      for(let n=0;n<2;n++){
        click();
        check(visible(body)&&head.getAttribute('aria-expanded')==='true'&&body.textContent.trim(),'open '+key);
        if(n===0 && ['resolutions','midStructs'].includes(key))await inspect(body.querySelector('.choice-details'));
        click();
        check(!visible(body)&&head.getAttribute('aria-expanded')==='false','close '+key);
      }
      stats.push(key);
    }
    check(document.documentElement.scrollWidth<=innerWidth,view+' overflow');
    if(view==='late'){
      press('#baselineNote summary');
      check(q('#baselineNote').open,'baseline');
      const more=q('[data-toggle-summary-list="mods"]');
      if(more){more.click();check(STATE.expandModSummary,'mods');}
    }
    if(view==='codex'){
      const card=q('.codex-card');
      const firstCount=all('.codex-card').length;
      check(firstCount===CODEX_PAGE_SIZE,'codex first page');
      press('#codexLoadMore');
      check(q('.codex-card')===card&&all('.codex-card').length>firstCount,'append without rebuilding');
      const search=q('#codexSearch');
      search.value='no_such_entry_for_test';
      search.dispatchEvent(new Event('input'));
      await new Promise(r=>setTimeout(r,180));
      check(!q('.codex-card')&&q('#codexLoadMore').hidden&&visible(q('#codexGrid .hint')),'empty result');
      search.value='';
      search.dispatchEvent(new Event('input'));
      q('#categorySearch').value='起源';
      q('#categorySearch').dispatchEvent(new Event('input'));
      check(visible(q('[data-cat=origins]'))&&!visible(q('[data-cat=civics]')),'category filter');
      press('[data-cat=origins]');
      const mods=q('.codex-mods');
      if(mods){mods.querySelector('summary').click();check(mods.open,'extra modifiers');}
      const long=q('.codex-full');
      if(long){long.querySelector('summary').click();check(long.open,'long entry');renderCodex();check(q('.codex-full[open]'),'keep entry');}
    }
    if(view==='ships'){
      for(let i=0;i<200&&!SHIP_FILES.every(isDataReady);i++)await new Promise(r=>setTimeout(r,30));
      check(SHIP_FILES.every(isDataReady),'load ship components on demand');
      press('[data-shipcat=space_fauna]');
      check(visible(q('#shipDesignerMount')),'ship designer');
      press('[data-collapse-trigger=shipComp]');
      check(visible(q('#shipCompGroups')),'component list');
    }
    if(view==='setup'){
      press('#jumpTemplates');
      for(const box of all('.tpl-card')) {
        if(box.open)box.querySelector('summary').click();
        box.querySelector('summary').click();
        check(box.open&&visible(box.querySelector('.tpl-actions')),'template');
      }
      check(!STATE.activeTemplateId,'template preview');
      STATE.origin="origin_syncretic_evolution";
      renderSimulator();
      press('#secondaryCardHead');
      await inspect(q('#secondaryBody .choice-details'));
      press('#secondaryCardHead');
      press('[data-apply-tpl]');
      press('#toggleChips');
      check(q('#selectedChips').classList.contains('show-all'),'chips');
      press('#toggleChips');
      for(const pane of all('.step-pane')){
        const step=pane.dataset.stepPane;
        const tab=q('[data-step="'+step+'"]');
        check(visible(tab),'tab '+step);
        tab.click();
        check(visible(pane)&&pane.querySelector('.choice-card,.policy-card'),'pane '+step);
        if(step!=='core')await inspect(pane.querySelector('.choice-details'));
        if(step==='traditions'){
          press('.trad-detail summary');
          renderTraditions();
          check(q('.trad-detail').open,'keep tradition');
        }
        check(all('.step-pane').filter(visible).length===1,'only '+step);
      }
    }
  }
  check(stats.length===9,"panel count");
  return JSON.stringify({width:innerWidth,stats,errors});
}
const root=path.join(__dirname,'../web');
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const w=Number(url.searchParams.get('w'))||1440;
  if(url.pathname==='/'){
    res.setHeader('Content-Type','text/html;charset=utf-8');
    if(w<600){res.end('<title>pending</title><body style="margin:0"><iframe style="border:0" width="'+w+'" height="900" src="/frame"></iframe>');return;}
  }
  const name=url.pathname==='/'||url.pathname==='/frame'?'index.html':url.pathname.slice(1);
  if(!/^(index\.html|style\.css|(?:conditions|strength|app)\.js|data\/\w+\.json)$/.test(name)){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',({'html':'text/html','css':'text/css','js':'application/javascript','json':'application/json'})[name.split('.').pop()]+'; charset=utf-8');
  let src=fs.readFileSync(path.join(root,name),'utf8');
  if(name==='index.html'){
    const script='('+test.toString()+')().then(s=>parent.document.title=s).catch(e=>parent.document.title="ERROR "+e.stack)';
    src=src.replace('</body>',()=>'<script>window.addEventListener("load",async()=>{'+script+'})</script></body>');
  }
  res.end(src);
});
async function run(width){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'builder-ui-'));
  const args=['--headless','--no-first-run','--disable-gpu','--user-data-dir='+dir,'--window-size='+Math.max(620,width)+',960','--virtual-time-budget=22000','--dump-dom','http://127.0.0.1:'+server.address().port+'/?w='+width];
  const child=spawn(edge,args,{windowsHide:true,stdio:['ignore','pipe','ignore']});
  let out=''; child.stdout.setEncoding('utf8'); child.stdout.on('data',str=>out+=str);
  const timer=setTimeout(()=>child.kill(),60000);
  const code=await new Promise((resolve,reject)=>{
    child.on('error',reject);
    child.on('close',resolve);
  }).finally(()=>clearTimeout(timer));
  if(code)throw Error('Edge exit '+code);
  const result=out.match(/<title>([\s\S]*?)<\/title>/)?.[1];
  console.log(result);
  if(!result?.includes('"errors":[]'))process.exitCode=1;
}
server.listen(0,'127.0.0.1',async()=>{
  try{for(const width of (process.env.WIDTHS||'1440,390').split(','))await run(+width);}
  finally{server.close();}
});
