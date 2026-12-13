import {one,Q,transform,eliminate,satisfies} from './math.js';
import {sym,display,seq,opFormula,matrix,val} from './show.js';
import {icon} from './icons.js';
const selectQ=(q,options,right,hint)=>({q,options,right,hint});
const numQ=(q,labels,values,hint,custom)=>({q,labels,values,hint,custom});
export function questions(s){
 if(s.qs)return s.qs;
 const list=[],{t,n,kind}=s;
 if(t==='det')return [numQ('这个行列式的值是多少？',['D'],[s.det],'化为上三角形后，将主对角线元素相乘。注意交换两行会使符号改变。')];
 if(t==='rank')return [numQ('矩阵的秩是多少？',['r(A)'],[s.r],'先化为行阶梯形，再数非零行。零矩阵的秩为 0。'),
   numQ('原矩阵最多有多少个线性无关的列向量？',['个数'],[s.r],'行秩与列秩相等，列秩就是极大线性无关列组所含的向量个数。')];
 if(t==='ind')list.push(selectQ('要根据定义证明线性无关，应该证明什么？',
   ['齐次方程组至少有一个解','齐次方程组只有零解','齐次方程组存在非零解'],1,'零解一定存在，关键是能不能找到一组不全为零的系数。'));
 if(t==='span')list.push(selectQ('已将给定向量按列组成 A，如何判断能否表示 β？',
  ['检验 Ak = β 是否有解','检验 Ak = 0 是否有非零解','只比较向量的个数和维数'],0,'用每个待定系数乘对应的列向量，向量和应当恰好等于目标向量。'));
 if(t==='ind')list.push(numQ('齐次方程组的系数矩阵有几个主元？',['r(A)'],[s.r],'做初等行变换，数出行阶梯形中非零行的数量。'));
 else list.push(numQ('系数矩阵与增广矩阵的秩各是多少？',['r(A)','r([A | '+(t==='span'?'β':'b')+'])'],[s.r,s.ra],'先看竖线左边有几个主元，再判断最后一列有没有额外的主元。'));
 if(t==='ind')list.push(selectQ('这个向量组是否线性无关？',['线性相关','线性无关'],kind==='unique'?1:0,'将系数矩阵的秩和向量的个数比较。存在自由变量时，可以得到非零解。'));
 else list.push(selectQ(t==='sys'?'方程组有多少个解？':'目标向量的表示是否存在且唯一？',t==='sys'?['无解','唯一解','无穷多解']:['不能表示','唯一表示','无穷多种表示'],['none','unique','many'].indexOf(kind),'两秩相等时有解，再判断有无自由变量。'));
 if(kind!=='none'&&(t!=='ind'||kind==='many')){
  list.push(numQ(t==='ind'?'写出一组不全为零的系数，使线性组合为零。':(t==='span'?'请写出一组表示系数。':'请写出方程组的一组解。'),
    Array.from({length:n},(_,j)=>sym(t==='sys'?'x':'k',j)),null,
    kind==='many'?'用自由变量表示主元变量，再给自由变量赋值。证明相关时，至少让一个自由变量非零。':'把增广矩阵化为行最简形，从最后一列读取解。',v=>(t!=='ind'||v.some(q=>!q.zero))&&satisfies(s,v)));
 }
 return list;
}
export function checkAnswer(q,answers) {
 if(q.options)return q.right===Number(answers[0])&&answers[0]!=null;
 const v=answers.map(v=>Q.read(v,{answer:true}));
 return q.custom?q.custom(v):q.values.length===v.length&&v.every((z,i)=>String(z)===String(q.values[i]));
}
export function initPractice(s) {
 return {s,qs:questions(s),index:0,past:[],stack:[{M:s.A,factor:one}],type:s.m===1?'scale':'add',i:Math.min(1,s.m-1),j:0,f:'-1',chosen:null};
}
export function quiz(p) {
 const q=p.qs[p.index];
 let history=p.past.map((v,i)=>`<div class="passed">${icon('check',16)}<span>${p.qs[i].q}</span><strong>${v}</strong></div>`).join('');
 if(!q)return history+`<div class="finished">${icon('check',30)}<h3>本题练习完成</h3><p>已答对全部 ${p.qs.length} 个问题。</p><div class="buttons"><button data-do="explain" class="btn">查看讲解</button><button data-do="shuffle" class="btn primary">换一题</button></div></div>`;
 return history+`<div class="qbox"><div class="tally">问题 ${p.index+1} / ${p.qs.length}</div><h3>${q.q}</h3>
 <form id="answer"><div class="${q.options?'opts':'values'}">${q.options?q.options.map((v,i)=>`<label><input type="radio" name="choice" value="${i}" ${p.chosen===i?'checked':''}>${v}</label>`).join(''):q.labels.map((v,i)=>`<label><span class="math">${v} =</span> <input class="field" aria-label="答案 ${i+1}" name="val" autocomplete="off" spellcheck="false"></label>`).join('')}</div>
 <div class="feedback" role="status" id="feedback"></div>
 <div class="actions"><button class="btn primary" type="submit">检查答案</button><button class="link" data-do="hint" type="button">${icon('bulb',17)}提示</button></div></form></div>`;
}
export function judge(p,form) {
 const q=p.qs[p.index],fd=new FormData(form);
 const values=q.options?fd.getAll('choice'):fd.getAll('val');
 if(!values.length)throw Error('请先选择一个答案');
 if(!checkAnswer(q,values))throw Error('再想一想。'+q.hint);
 p.past.push(q.options?q.options[q.right]:values.map(v=>val(Q.read(v,{answer:true}))).join('，'));
 p.index++;
}
export function operate(p) {
 const last=p.stack.at(-1);
 const {i,j,type}=p,f=type==='swap'?one:Q.read(p.f);
 const op={i,j,type,f},M=transform(last.M,op);
 if(M.some(row=>row.some(q=>String(q).length>180)))throw Error('结果过长，请尝试更简单的倍数');
 const factor=type==='add'?last.factor:type==='scale'?last.factor.mul(f):last.factor.neg();
 p.stack.push({M,factor,op});
}
export function scratch(p){
 const s=p.s,{M,op,factor}=p.stack.at(-1);
 const row=(k,name)=>`<select id="row${k}" aria-label="${name}">${seq(s.m,j=>`<option value="${j}" ${j===p[k]?'selected':''}>第 ${j+1} 行</option>`)}</select>`;
 return `<div class="padtop"><h3>${icon('matrix',18)} 行变换草稿</h3><button class="link" data-do="undo" ${p.stack.length===1?'disabled':''}>${icon('undo',16)} 撤销</button></div>
 <p>${!op?'可在这里手动消元，原题保持不变。':'已执行 '+(p.stack.length-1)+' 步　<span class="math">'+opFormula(op)+'</span>'}</p>
 ${display(matrix(M,s.aug,op,s.t==='det'),'scratchmat')}
 ${s.t==='det'&&op?'<p>当前行列式等于原行列式的 <span class="math">'+val(factor)+'</span> 倍。</p>':''}
 <div class="ops"><select id="optype" aria-label="变换方式">${[['add','倍加'],['swap','换行'],['scale','倍乘']].map(([k,v])=>`<option value="${k}" ${p.type===k?'selected':''} ${s.m===1&&k!=='scale'?'disabled':''}>${v}</option>`).join('')}</select>
 ${row('i','目标行')}${p.type==='swap'?'与':p.type==='add'?'加上':'乘以'}
 ${p.type!=='swap'?'<input aria-label="倍数" id="multiple" class="field" autocomplete="off">':''}
 ${p.type==='add'?'×':''}${p.type!=='scale'?row('j','来源行'):''}
 <button class="btn soft mini" data-do="apply">执行</button></div><div class="feedback" role="status" id="padmsg"></div>
 <div class="actions"><button class="link" data-do="padHint">${icon('bulb',16)}下一步提示</button><button class="link subdued" data-do="padReset">重置草稿</button></div>`;
}
export function padHint(p) {
 const o=eliminate(p.stack.at(-1).M,p.s.aug,p.s.t==='inv'?p.s.n:undefined).steps[0];
 return o?'可以尝试 <span class="math">'+opFormula(o)+'</span>':'已经得到'+(p.s.aug?'行最简形':p.s.t==='det'?'上三角形':'行阶梯形')+'，可以回到问题核对答案。';
}
