import {Q,grid,solve,parseBlock} from './math.js';
import {topics as basic} from './topics.js';
import {more,advanced} from './advanced.js';
const topics={...basic,...more};
const example=(t,i)=>topics[t].examples[i][1].split(';').map(row=>row.split(' '));
const calculate=(t,data)=>more[t]?advanced(t,data):solve(t,data);
const square=()=>['det','inv','quad'].includes(t);
import {icon} from './icons.js';
import {esc,sym,seq,display,matrix,explain,player} from './show.js';
import {initPractice,quiz,judge,scratch,padHint,operate} from './practice.js';
const $=id=>document.getElementById(id);
const keys=Object.keys(topics),storeKey='linroom.history.v1';
let t='ind', mode='explain', current, solution, paper, page=0, expanded=false, pool='ind',timer;
const drafts={}, cached={};
const vector=()=>t==='ind'||t==='span'||t==='gram',extra=()=>Number(t==='sys'||t==='span');
const readLocal=()=>{try{const arr=JSON.parse(localStorage.getItem(storeKey)||'[]');return Array.isArray(arr)?arr:[]}catch{return []}};
let recent=readLocal(),saved=true;
function persist(){
 try{localStorage.setItem(storeKey,JSON.stringify(recent));saved=true}catch{saved=false}
}
function addRecord(done=false){
 const key=JSON.stringify([t,current.data]);
 const entry={t,data:current.data.map(row=>row.slice()),idx:current.idx,time:Date.now(),done:done||recent.find(x=>JSON.stringify([x.t,x.data])===key)?.done};
 recent=[entry,...recent.filter(x=>JSON.stringify([x.t,x.data])!==key)].slice(0,50);
 persist();
}
function notify(str){$('toast').textContent=str;$('toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),2200)}
document.querySelectorAll('i[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon,el.closest('h2')?23:el.closest('.switch')?17:21));
function loadTopic(key,model,save=false){
 if(t&&current)cached[t]={solution,paper,page,expanded};
 t=key;
 if(model){drafts[t]=model;delete cached[t]}
 current=drafts[t]??={data:example(t,0),idx:0,dirty:false};
 const old=cached[t];paper=old?.paper;page=old?.page||0;expanded=old?.expanded||false;
 solution=current.dirty?null:(old?.solution||calculate(t,current.data));
 if(save)addRecord();
 const topic=topics[t];
 $('title').textContent=topic.title;
 $('subtitle').textContent=topic.desc;
 $('topics').innerHTML=keys.map(k=>`<button data-do="topic" data-key="${k}" aria-pressed="${k===t}">${icon(k,24)}<span>${topics[k].name}</span></button>`).join('');

 drawInput();render();
}
function choose(k,i,goTop=true){
 loadTopic(k,{data:example(k,i),idx:i,dirty:false},true);
 if(goTop)window.scrollTo({top:0,behavior:'instant'});
}
function edit(){
 current.idx=-1;current.dirty=true;
 if(solution){solution=paper=null;render()}
 $('inputerr').textContent='';
}
function dim(id,name,value){
 return `<div class="dim"><span>${name}</span><div class="counter"><button data-do="size" data-dim="${id}" data-by="-1" aria-label="减少${name}" ${value===1?'disabled':''}>${icon('minus',16)}</button><strong>${value}</strong><button data-do="size" data-dim="${id}" data-by="1" aria-label="增加${name}" ${value===8?'disabled':''}>${icon('plus',16)}</button></div></div>`;
}
function drawInput(){
 const D=current.data,m=D.length,n=D[0].length-extra();
 const col=(j,label)=>`<div class="col ${j===n?'last':''}">${label?'<span class="math colLabel">'+label+'</span>':''}<div class="entries">${seq(m,i=>`<input class="entry" id="e${i}-${j}" data-row="${i}" data-col="${j}" value="${esc(D[i][j])}" placeholder="·" aria-label="第 ${i+1} 行第 ${j+1} 列" autocomplete="off" spellcheck="false">`)}</div></div>`;
 const inputs=vector()?seq(n,j=>col(j,sym('α',j)))+(t==='span'?col(n,'<var>β</var>'):''):seq(n,j=>col(j,t==='sys'?sym('x',j):''))+(t==='sys'?col(n,'<var>b</var>'):'');
 $('editor').innerHTML=`<div class="cardtop"><h2>${icon('matrix',22)}${topics[t].input}</h2><button data-do="shuffle" class="link">${icon('shuffle',17)}换一题</button></div>
 <div class="inside"><div class="dims">${t==='eig'?'<span class="dim">矩阵阶数　2 × 2</span>':square()?dim('m','矩阵阶数',m):dim('m',vector()?'向量维数':t==='sys'?'方程个数':'行数',m)+dim('n',vector()?'向量个数':t==='sys'?'未知数个数':'列数',n)}</div>
 <div class="editgrid scroll"><div class="columns ${vector()?'vectors':'array'} ${t==='det'?'bars':''} ${t==='sys'?'sys':''}" style="--cols:${n+extra()}">${inputs}</div></div>
 <div class="under"><span>支持整数、分数和小数</span><button class="link" data-do="paste">${icon('paste',16)}粘贴输入</button></div>
 <div id="inputerr" role="alert"></div>
 <div class="solvebar"><button data-do="solve" class="btn primary" id="solve">${icon('play',17)}${mode==='practice'?'开始练习':'开始求解'}</button><button data-do="clear" class="btn">${icon('clear',18)}清空</button></div></div>`;
}
function size(id,by){
 const D=current.data, oldN=D[0].length-extra();
 const m=D.length+(id==='m'?by:0),n=oldN+(id==='n'||square()?by:0);
 if(Math.min(m,n)<1||Math.max(m,n)>8)return;
 current.data=grid(m,n+extra(),(i,j)=>j===n?D[i]?.[oldN]??'0':j<oldN?D[i]?.[j]??'0':'0');edit();drawInput();
}
function useBlock(txt){
 const parsed=parseBlock(square()?'det':t,txt);
 if(t==='eig'&&(parsed.length!==2||parsed[0].length!==2))throw Error('请输入 2 行 2 列的矩阵');
 current.data=parsed;edit();drawInput();
}
function solveNow(){
 for(const row of current.data.keys()){
  for(const col of current.data[row].keys()){
   const input=$('e'+row+'-'+col);
   try{Q.read(input.value)}
   catch(e){$('inputerr').textContent='第 '+(row+1)+' 行第 '+(col+1)+' 列，'+e.message+'。';input.classList.add('invalid');input.focus();return}
  }
 }
 solution=calculate(t,current.data);current.dirty=false;page=0;expanded=false;paper=null;addRecord();render();
 const el=$('result');
 if(matchMedia('(max-width: 850px)').matches||el.getBoundingClientRect().top<0)el.scrollIntoView({behavior:'smooth',block:'start'});
 else{el.classList.remove('fresh');void el.offsetWidth;el.classList.add('fresh');notify(mode==='practice'?'练习已就绪':'求解完成')}
}
function render(){
 const train=mode==='practice';
 const tip=`<p>${topics[t].tip}</p>`;
 $('tip').innerHTML=train?`<details><summary>展开知识提示</summary>${tip}</details>`:`<h3>${icon('bulb',20)}知识提示</h3>${tip}`;
 $('righttitle').textContent=train?'练习区':'解题过程';
 document.querySelectorAll('.switch button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.do===mode));
 $('solve').innerHTML=icon('play',17)+(train?'开始练习':'开始求解');
 if(!solution){
  $('solution').innerHTML=`<div class="waiting">${icon('matrix',38)}<h3>题目已修改</h3><p>补全输入后，点击“${train?'开始练习':'开始求解'}”。</p></div>`;return;
 }
 if(!train){
  $('solution').innerHTML='<div class="stages">'+(solution.html||explain(solution))+'</div>';
  if(page||expanded)updatePlayer();
 }else{
  paper??=initPractice(solution);
  $('solution').innerHTML='<div class="training"><div id="quiz">'+quiz(paper)+'</div><div id="pad"></div></div>';
  if(more[t]&&t!=='inv')$('pad').remove();else drawPad();
 }
}
function updatePlayer(){$('player').innerHTML=player(solution,page,expanded)}
function drawPad(){$('pad').innerHTML=scratch(paper);if($('multiple'))$('multiple').value=paper.f}
function modal(title,html){
 $('modal').innerHTML=`<div class="modalhead"><h2 id="dlgtitle">${title}</h2><button data-do="close" aria-label="关闭">${icon('close',21)}</button></div><div class="modalcontent">${html}</div>`;
 if(!$('dialog').open)$('dialog').showModal();
 $('dialog').scrollTop=0;
}
function examples(){
 const examples=topics[pool].examples;
 modal('例题库',`<div class="filters">${keys.map(k=>`<button data-do="pool" data-key="${k}" aria-pressed="${pool===k}">${topics[k].name}</button>`).join('')}</div>
 <p>共 ${keys.reduce((v,k)=>v+topics[k].examples.length,0)} 道已核验例题。选择题目后，将在当前模式下打开。</p>
 <div class="exlist">${examples.map(([name],i)=>{
 const s={input:example(pool,i).map(r=>r.map(Q.read))};return `<button data-do="example" data-i="${i}"><b>${name}</b>${display(matrix(s.input,['span','sys'].includes(pool),null,pool==='det'))}<span class="link">载入例题</span></button>`;
 }).join('')}</div>`);
}
function history(){
 modal('学习记录',`<div class="histintro"><p>${saved?'仅在当前浏览器保存最近 50 道题。':'浏览器未允许持久保存，本次记录暂存于当前页面。'}</p>${recent.length?'<button class="link" data-do="clearHistory">清除记录</button>':''}</div>
 ${recent.length?recent.map((x,i)=>`<button class="history" data-do="resume" data-i="${i}"><div><b>${topics[x.t].name} · ${x.idx<0?'自定义题目':topics[x.t].examples[x.idx][0]}</b><small>${new Date(x.time).toLocaleString('zh-CN')} ${x.done?' · 练习已完成':''}</small><code>${esc(x.data.map(row=>row.join('  ')).join('  /  '))}</code></div><span class="link">重新打开</span></button>`).join(''):'<div class="waiting">'+icon('clock',36)+'<h3>还没有学习记录</h3><p>载入例题或提交求解后，可在这里再次打开。</p></div>'}`);
}
function reference(){
 const f={
 det:'det(A) = (−1)<sup>s</sup> · u₁₁ ··· uₙₙ',
 rank:'r(A) = r(A<sup>T</sup>) ≤ min(m, n)',
 sys:'r(A) = r([A | b]) = r　⇒　自由变量有 n − r 个',
 span:'β = k₁α₁ + ⋯ + kₙαₙ　⇔　Ak = β',
 ind:'Ak = 0 仅有零解　⇔　r(A) = n'
 };
 modal('公式速查','<div class="reference">'+[t,...keys.filter(k=>k!==t)].map(k=>`<section><h3>${icon(k,20)}${topics[k].name}</h3>${display(f[k]||more[k].formula,'strip')}<p>${topics[k].tip}${k==='det'?'上式中 U 由 A 仅通过倍加与 s 次换行得到。某行乘以非零数 c 时行列式也要乘以 c。':k==='ind'?'这里 n 表示列向量个数。':''}</p></section>`).join('')+'</div>');
}
function help(){
 modal('使用帮助',`<div class="reference">
 <section><h3>输入题目</h3><p>特征值专题使用二阶实矩阵，其余专题每个维度可设为 1 至 8。矩阵运算专题会计算转置、AᵀA 及 A² 或 AAᵀ。每个数最多 28 个字符，可输入 −2、3/5、0.75 等。空格需补全，分母不能为 0。</p>
 <p>每个 α 是一列向量。线性表示的最后一列是目标向量 β，方程组的最后一列是常数项 b。判定线性无关时，系统会自动补零列。</p></section>
 <section><h3>粘贴与快捷键</h3><p>可从表格直接粘贴到任一输入格。按行排布数据，用空格或逗号分列，用换行或分号分行。用方向键移动，按 Enter 提交。</p></section>
 <section><h3>查看每一步</h3><p>“详细讲解”中可逐步查看或一次展开行变换。Rᵢ 表示第 i 行，R₂ ← R₂ − 2R₁ 表示从第 2 行减去第 1 行的两倍。</p></section>
 <section><h3>自己动手做</h3><p>“自行练习”中，涉及消元的专题可先在草稿区做行变换，再提交答案。系统按精确分数核对。切回讲解可查看完整推导，重新提交题目会重置练习。</p></section>
 <section><h3>隐私与记录</h3><p>所有计算都在本机浏览器中完成。学习记录只保存题目和完成标记，可随时清除。</p></section></div>`);
}
function paste(){
 modal('粘贴输入',`<p>每行对应矩阵的一行，用空格或逗号分列，用换行或分号分行。${vector()?'每个向量占一列。':''}${extra()?'把'+(t==='sys'?'常数项 b':'目标向量 β')+'放在最后一列。':''}粘贴后会自动调整维数。</p>
 <textarea autofocus id="bulk" spellcheck="false" aria-label="矩阵数据" placeholder="${example(t,0).map(r=>r.join('  ')).join('\n')}"></textarea>
 <div class="feedback" id="pasteerr" role="alert"></div><div class="buttons"><button class="btn" data-do="close">取消</button><button class="btn primary" data-do="import">填入题目</button></div>`);
}
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog'))$('dialog').close()});
document.addEventListener('input',e=>{
 const a=e.target;
 if(a.matches('.entry')){current.data[a.dataset.row][a.dataset.col]=a.value;a.classList.remove('invalid');edit()}
 if(a.id==='multiple'&&paper)paper.f=a.value;
});
document.addEventListener('focusin',e=>{if(e.target.matches('.entry'))e.target.select()});
document.addEventListener('paste',e=>{
 if(!e.target.matches('.entry'))return;
 const s=e.clipboardData.getData('text').trim();
 if(!/[,，;；|\s]/.test(s.replace(/\s*[/／]\s*/g,'/')))return;
 e.preventDefault();try{useBlock(s)}catch(err){$('inputerr').textContent=err.message}
});
document.addEventListener('keydown',e=>{
 if(!e.target.matches('.entry')||e.isComposing)return;
 if(e.key==='Enter'){e.preventDefault();solveNow();return}
 const move={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];
 if(move&&!e.shiftKey&&!e.ctrlKey){
  const a=e.target.dataset,cell=$('e'+(+a.row+move[0])+'-'+(+a.col+move[1]));
  if(cell){e.preventDefault();cell.focus()}
 }
});
document.addEventListener('change',e=>{
 const a=e.target;
 if(a.id==='optype'){paper.type=a.value;drawPad()}
 if(a.id==='rowi'||a.id==='rowj')paper[a.id.slice(-1)]=+a.value;
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='answer')return;
 e.preventDefault();
 try{
  judge(paper,e.target);
  const done=paper.index===paper.qs.length;
  $('quiz').innerHTML=quiz(paper);addRecord(done);notify(done?'练习完成':'回答正确');
  if($('quiz').getBoundingClientRect().top<0)$('result').scrollIntoView({block:'start'});
 }catch(err){$('feedback').textContent=err.message;$('feedback').classList.remove('hint')}
});
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-do]');if(!button)return;
 const {do:a,key,dim,by,i}=button.dataset;
 switch(a){
 case 'home':window.scrollTo({top:0,behavior:'smooth'});break;
 case 'topic':if(key!==t)loadTopic(key);break;
 case 'size':size(dim,+by);break;
 case 'solve':solveNow();break;
 case 'clear':current.data=current.data.map(r=>r.map(()=>''));edit();drawInput();$('e0-0').focus();break;
 case 'shuffle':choose(t,(current.idx+1)%topics[t].examples.length,false);notify('已载入新例题');break;
 case 'practice':case 'explain':if(a!==mode){mode=a;render();if(a==='practice'&&solution)addRecord();if($('result').getBoundingClientRect().top<0)$('result').scrollIntoView()}break;
 case 'prev':case 'next':page+=a==='next'?1:-1;updatePlayer();break;
 case 'all':expanded=!expanded;updatePlayer();if(!expanded&&$('player').getBoundingClientRect().top<0)$('player').scrollIntoView({block:'center'});break;
 case 'paste':paste();break;
 case 'import':try{useBlock($('bulk').value);$('dialog').close()}catch(err){$('pasteerr').textContent=err.message}break;
 case 'examples':pool=t;examples();break;
 case 'pool':pool=key;examples();break;
 case 'example':$('dialog').close();choose(pool,+i);break;
 case 'history':history();break;
 case 'resume':{const x=recent[+i];$('dialog').close();loadTopic(x.t,{data:x.data.map(r=>r.slice()),idx:x.idx,dirty:false},true);window.scrollTo(0,0);break}
 case 'clearHistory':modal('清除学习记录','<p>确定清除当前浏览器的全部学习记录吗？此操作无法撤销。</p><div class="buttons"><button class="btn" data-do="history">取消</button><button class="btn primary" data-do="confirmClear">确认清除</button></div>');break;
 case 'confirmClear':recent=[];persist();history();break;
 case 'help':help();break;
 case 'reference':reference();break;
 case 'close':$('dialog').close();break;
 case 'hint':$('feedback').textContent=paper.qs[paper.index].hint;$('feedback').classList.add('hint');break;
 case 'apply':try{operate(paper);drawPad()}catch(err){$('padmsg').textContent=err.message;$('padmsg').classList.remove('hint')}break;
 case 'undo':if(paper.stack.length>1)paper.stack.pop();drawPad();break;
 case 'padReset':paper.stack.length=1;drawPad();break;
 case 'padHint':$('padmsg').innerHTML=padHint(paper);$('padmsg').classList.add('hint');break;
 }
});
loadTopic('ind');
