export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const seq=(n,f,sep='')=>Array.from({length:n},(_,k)=>f(k)).join(sep);
export const sym=(name,i)=>`<var>${name}</var>${i==null?'':'<sub>'+(i+1)+'</sub>'}`;
export const val=q=>(q.n<0n?'−':'')+(q.d===1n?q.abs().toString():`<span class="frac"><span>${q.abs().n}</span><span>${q.d}</span></span>`);
const paren=q=>q.n<0n?'('+val(q)+')':val(q);
export const vec=arr=>'('+arr.map(val).join(', ')+')<sup>T</sup>';
export const display=(content,cn='')=>`<div class="display scroll ${cn}"><div class="math">${content}</div></div>`;
export function poly(list,x){
 let out='';
 list.forEach((q,i)=>{
   if(q.zero)return;
   out+=q.n<0n?(out?' − ':'−'):(out?' + ':'');
   out+=(q.abs().one?'':val(q.abs()))+sym(x,i);
 });
 return out||'0';
}
export function matrix(M,aug=false,op=null,det=false,piv=[]){
 return `<span class="mat ${det?'det':''}"><table><tbody>${M.map((r,i)=>`<tr class="${op?.i===i||op?.type==='swap'&&op?.j===i?'changed':''}">${r.map((q,j)=>`<td class="${aug&&j===(typeof aug==='number'?aug:r.length-1)?'rhs ':''}${piv[i]===j?'pivot':''}">${val(q)}</td>`).join('')}</tr>`).join('')}</tbody></table></span>`;
}
export function equations(s){
 const x=s.t==='sys'?'x':'k';
 return `<span class="eqset"><svg viewBox="0 0 16 100" preserveAspectRatio="none" width="16" aria-hidden="true"><path d="M15 1Q5 1 5 15V39Q5 49 0 50Q5 51 5 61V85Q5 99 15 99L15 98Q8 97 8 85V61Q8 51 2 50Q8 49 8 39V15Q8 3 15 2Z"/></svg><table><tbody>${s.A.map(row=>`<tr><td>${poly(row.slice(0,-1),x)}</td><td>=</td><td>${val(row[s.n])}</td></tr>`).join('')}</tbody></table></span>`;
}
export function opFormula(o){
 const a=sym('R',o.i),b=sym('R',o.j);
 if(o.type==='swap')return a+' ↔ '+b;
 if(o.type==='scale')return a+' ← '+paren(o.f)+a;
 return a+' ← '+a+(o.f.n<0n?' − ':' + ')+(o.f.abs().one?'':val(o.f.abs()))+b;
}
function opNote(o,d){
 if(o.type==='swap')return `第 ${o.c+1} 列当前主元位置是 0，交换第 ${o.i+1}、${o.j+1} 行。`+(d?'行列式变号。':'');
 if(o.type==='scale')return `把第 ${o.i+1} 行的主元化为 1。`;
 return `利用第 ${o.j+1} 行，消去第 ${o.i+1} 行第 ${o.c+1} 列的元素。`+(d?'行列式不变。':'');
}
export function frame(s,k){
 const o=s.steps[k], prev=k?s.steps[k-1].M:s.A;
 return `<div class="frame"><div class="frameinfo"><strong>第 ${k+1} / ${s.steps.length} 步</strong><span>${opNote(o,s.t==='det')}</span></div>${display(matrix(prev,s.aug)+`<span class="operator"><span>${opFormula(o)}</span><i></i></span>`+matrix(o.M,s.aug,o),'calc')}</div>`;
}
export function player(s,k=0,all=false){
 if(!s.steps.length)return `<p>当前矩阵已经满足要求，无需进行行变换。</p>`+display(matrix(s.M,s.aug,null,false,s.pivots));
 return `<div class="playbox">${all?s.steps.map((_,i)=>frame(s,i)).join(''):frame(s,k)}
 <div class="playctrl"><button data-do="all" class="link">${all?'逐步查看':'展开全部 '+s.steps.length+' 步'}</button>
 ${all?'':`<button class="btn mini" data-do="prev" ${k===0?'disabled':''}>上一步</button><button class="btn mini soft" data-do="next" ${k===s.steps.length-1?'disabled':''}>下一步</button>`}</div></div>`;
}
const stage=(i,name,body)=>`<article class="stage"><span class="num">${i}</span><h3>${name}</h3>${body}</article>`;
function elimination(s,i){
 const goal=s.t==='det'?'上三角形':s.t==='rank'?'行阶梯形':'行最简形';
 return stage(i,'初等行变换',`<p>将${s.aug?'增广':''}矩阵化为${goal}，高亮部分为发生变化的行。</p><div id="player">${player(s)}</div>`);
}
function classify(s){
 const {r,ra,n,kind,t}=s;
 const plural=kind==='many',bad=kind==='none';
 const str=bad?'两秩不同，出现矛盾方程 0 = 1，方程组无解。':plural?`两秩相等且小于未知数个数，方程组有无穷多解，共有 ${n-r} 个自由变量。`:'两秩相等且等于未知数个数，方程组有唯一解。';
 return display(matrix(s.M,true,null,false,s.pivots),'finalmat')+
 `<p>系数矩阵的秩为 ${r}，增广矩阵的秩为 ${ra}，未知数个数为 ${n}。</p>`+
 display(bad?`r(A) = ${r} &lt; r([A | ${t==='span'?'β':'b'}]) = ${ra}`:`r(A) = r([A | ${t==='span'?'β':'b'}]) = ${r} ${plural?'&lt; n = '+n:'= n'}`,'strip')+`<p>${str}</p>`;
}
function answer(s){
 const {kind,part,basis,free,t}=s;
 const v=t==='sys'?'x':'k';
 if(kind==='none')return `<div class="verdict">${t==='sys'?'该方程组无解。':'目标向量 β 不能由给定向量组线性表示。'}</div>`;
 let body='';
 if(!basis.length)body+=display(sym(v)+' = '+vec(part),'strip');
 else {
   body+=`<p>令 <span class="math">${free.map((j,i)=>sym(v,j)+' = '+sym('t',i)).join('，')} </span>，每个参数可取任意实数。${s.r?'把主元变量用自由变量表示。':'所有未知数都是自由变量。'}</p>`;
   if(s.pivots.length)body+=display(`<span class="lines">${s.pivots.map((j,i)=>{
     const terms=basis.map(b=>b[j]),p=poly(terms,'t');
     return '<span>'+sym(v,j)+' = '+(p==='0'?val(part[j]):part[j].zero?p:val(part[j])+(p.startsWith('−')?' − '+p.slice(1):' + '+p))+'</span>';
   }).join('')}</span>`);
   body+=`<p>把特解和齐次方程组的基础解系合并，得到通解。</p>`+display(sym(v)+' = '+vec(part)+basis.map((b,i)=>' + '+sym('t',i)+vec(b)).join(''),'strip');
 }
 if(t==='span')body+=`<p>${basis.length?'将所有自由变量取 0，得到其中一种表示。':'因此目标向量的唯一表示为'}</p>`+display('β = '+poly(part,'α'),'strip');
 return body;
}
function proof(s){
 let body=display(matrix(s.M,true,null,false,s.pivots),'finalmat')+`<p>系数矩阵的秩为 ${s.r}，未知数有 ${s.n} 个。`;
 if(s.kind==='unique')return body+'系数矩阵的每一列都有主元，没有自由变量，故齐次方程组只有零解。</p>'+display(seq(s.n,i=>sym('k',i),' = ')+' = 0','strip')+'<div class="verdict">由线性无关的定义可知，该向量组线性无关。</div>';
 return body+`自由变量有 ${s.free.length} 个，齐次方程组存在非零解。</p>`+display('k = '+s.basis.map((b,i)=>sym('t',i)+vec(b)).join(' + '),'strip')+
 `<p>各参数可取任意实数。取第一个参数为 1，其余参数为 0，得到一组不全为零的系数。</p>`+
 display('k = '+vec(s.basis[0]))+display(poly(s.basis[0],'α')+' = <b>0</b>','strip')+'<div class="verdict">存在非零系数组合使向量和为零，故该向量组线性相关。</div>';
}
function expansion(s){
 const terms=seq(s.n,i=>sym('k',i)+matrix(s.A.map(row=>[row[i]])),' + ');
 const right=matrix(s.A.map(row=>[row[s.n]]));
 const rows=s.A.map((row,i)=>'<tr><td>'+poly(row.slice(0,s.n),'k')+'</td></tr>').join('');
 return '<details class="expand"><summary>方程组是怎样列出来的？</summary>'+
  '<p>把每个向量写成列向量，乘上各自的待定系数。</p>'+display(terms+' = '+right)+
  '<p>同一行的分量相加，再与右边的对应分量相等。每一行就给出一个方程。</p>'+
  display('<span class="mat"><table><tbody>'+rows+'</tbody></table></span> = '+right)+
  '<p>例如，取第 1 行就得到 <span class="math">'+poly(s.A[0].slice(0,s.n),'k')+' = '+val(s.A[0][s.n])+'</span>。</p></details>';
}
export function explain(s){
 const {t,n,A,M,det,r,pivots}=s;
 if(t==='det'){
   const prod=M.map((row,i)=>paren(row[i])).join(' × ');
   return stage(1,'写出原行列式',display('D = '+matrix(A,false,null,true))+'<p>用一行的倍数加到另一行，逐列消去主对角线下方的元素。每交换两行，行列式变号一次。</p>')+
   elimination(s,2)+stage(3,'计算对角线元素之积',display(matrix(M,false,null,true))+`<p>共交换 ${s.swaps} 次行，乘回符号因子后得到</p>`+
   display('D = (−1)<sup>'+s.swaps+'</sup> × '+prod+' = '+val(det),'strip')+
   `<div class="verdict">${det.zero?'行列式为 0，矩阵不可逆。':'行列式非零，矩阵可逆。'}</div>`);
 }
 if(t==='rank')return stage(1,'写出矩阵',display('A = '+matrix(A))+'<p>从左向右寻找主元。若某列在当前行及下方全为 0，就跳过这一列。</p>')+
 elimination(s,2)+stage(3,'数出非零行',display(matrix(M,false,null,false,pivots))+`<p>${r?'高亮的主元依次位于第 '+pivots.map(i=>i+1).join('、')+' 列。':'矩阵中没有非零元素。'}阶梯形中有 ${r} 个非零行，初等行变换不改变矩阵的秩。</p>`+display('r(A) = '+r,'strip')+`<div class="verdict">${r===s.m&&r===n?'方阵满秩，可逆。':r===s.m?'矩阵行满秩。':r===n?'矩阵列满秩。':'矩阵不满秩。'}</div>`);
 const ind=t==='ind',span=t==='span';
 let body='';
 if(ind||span){
   body+=stage(1,ind?'根据定义，构造线性组合':'设出线性表示的系数',
    `<p>设实数 <span class="math">${seq(n,i=>sym('k',i),'，')}</span> 满足</p>`+
    display(seq(n,i=>sym('k',i)+sym('α',i),' + ')+' = '+(ind?'<b>0</b>':'β'),'strip first')+
    (ind?'<p>若上式仅在所有系数都为 0 时成立，则该向量组线性无关。</p>':'<p>判断是否存在这样的系数，就可以确定 β 能否由向量组线性表示。</p>'));
 }
 body+=stage(ind||span?2:1,ind?'建立齐次线性方程组':span?'按分量列出方程组':'写出方程组与增广矩阵',
   `<p>${ind?'将向量按列排列，让线性组合的每个分量都等于 0。':span?'把向量组按列排成矩阵 A，将 β 放在增广矩阵的最后一列。':'竖线左边是未知数的系数，右边是方程组的常数项。'}</p>`+
   display(equations(s)+'<span class="equiv">⇔</span>'+matrix(A,true),'setup')+
   (ind||span?expansion(s):''));
 body+=elimination(s,ind||span?3:2);
 if(ind)return body+stage(4,'根据齐次方程组的解得出结论',proof(s));
 return body+stage(span?4:3,'比较两个矩阵的秩',classify(s))+stage(span?5:4,span?'判断能否线性表示':'写出求解结果',answer(s));
}
