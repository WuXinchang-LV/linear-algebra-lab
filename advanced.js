import {Q,zero,one,grid,eliminate,solve} from './math.js';
import {display as eq,matrix as mat,val,vec,sym,seq,poly,player} from './show.js';
export const more={
 ops:{name:'矩阵运算',title:'矩阵转置与乘法',desc:'从行与列的对应关系入手，计算转置、矩阵乘积与方阵的平方。',input:'矩阵输入',tip:'两个矩阵相乘，左边的列数必须等于右边的行数。乘积的第 i 行第 j 列元素等于左矩阵第 i 行与右矩阵第 j 列的内积。',formula:'(AB)ᵢⱼ = ∑ₖ aᵢₖ bₖⱼ',examples:[['长方矩阵的转置与乘积','1 2 0;0 -1 3'],['区分平方和逐项平方','1 2;3 4'],['正交矩阵的检验','3/5 -4/5;4/5 3/5']]},
 inv:{name:'逆矩阵',title:'用初等行变换求逆',desc:'把单位矩阵拼在右侧，跟踪两侧同步变换，再把求得的逆矩阵乘回去验证。',input:'方阵输入',tip:'只有满秩方阵才可逆。对整个增广矩阵做行变换，左侧化为单位矩阵时，右侧就是逆矩阵。',formula:'[A | I] ∼ [I | A⁻¹]',examples:[['三阶方阵求逆','1 2 1;0 1 1;1 0 1'],['首行需要交换','0 2;1 3'],['不可逆的情形','1 2;2 4']]},
 eig:{name:'特征值',title:'特征值与特征向量',desc:'从二阶实矩阵的特征方程出发，求特征向量并判断能否在实数域上对角化。',input:'二阶方阵输入',tip:'若 Av = λv 且 v 非零，λ 就是特征值。二阶矩阵有两个不同的实特征值时，一定可以在实数域上对角化。重根时还要看特征空间的维数。',formula:'det(λI − A) = λ² − tr(A)λ + det(A)',examples:[['两个不同的特征值','2 1;1 2'],['重根与对角化','3 1;0 3'],['二重根的标量矩阵','2 0;0 2'],['保留根式','1 1;1 0'],['旋转与共轭复根','0 -1;1 0']]},
 gram:{name:'正交化',title:'施密特正交化',desc:'逐列减去已有方向上的投影，构造正交基，再把每个基向量化为单位向量。',input:'向量组输入',tip:'每一步都从原向量中减去它在已有正交基各方向上的投影。结果若为零，说明该列没有提供新方向，直接跳过。',formula:'uⱼ = αⱼ − ∑ᵢ (αⱼᵀuᵢ / uᵢᵀuᵢ) uᵢ',examples:[['三个方向的正交化','1 1 0;1 0 1;0 1 1'],['跳过相关向量','1 2 0;1 2 1;0 0 1'],['含零向量','0 1;0 2']]},
 quad:{name:'二次型',title:'二次型的标准形与正定性',desc:'输入二次型的矩阵，用配方法消去交叉项，计算正负惯性指数并判断正定性。',input:'二次型矩阵',tip:'对称矩阵的非对角元是对应交叉项系数的一半。可逆线性替换保持正、负惯性指数不变。标准形的系数全部为正时，二次型正定。',formula:'f(x) = xᵀAx = yᵀ(PᵀAP)y，x = Py',examples:[['含交叉项的正定型','2 1;1 2'],['只有交叉项','0 1;1 0'],['秩不足的半正定型','1 1 0;1 1 0;0 0 2'],['负定型','-2 1;1 -2']]}
};
const trans=A=>A[0].map((_,j)=>A.map(r=>r[j]));
const dot=(a,b)=>a.reduce((z,v,i)=>z.add(v.mul(b[i])),zero);
const times=(A,B)=>{const T=trans(B);return A.map(r=>T.map(c=>dot(r,c)))};
const eye=n=>grid(n,n,(i,j)=>i===j?one:zero);
const par=x=>x.n<0n?'('+val(x)+')':val(x);
const strip=x=>eq(x,'strip');
const msg=x=>'<div class="verdict">'+x+'</div>';
const para=x=>'<p>'+x+'</p>';
function sqrtInt(n){
 if(n<2n)return n;
 let a=n,b=(a+1n)/2n;
 while(b<a){a=b;b=(a+n/a)/2n}return a;
}
function root(r){
 const a=sqrtInt(r.n),b=sqrtInt(r.d);
 return a*a===r.n&&b*b===r.d?new Q(a,b):null;
}
function radical(r){return root(r)?val(root(r)):'√('+val(r)+')'}
const two=Q.read(2);
export function advanced(t,D){
 const A=D.map(row=>row.map(Q.read)),m=A.length,n=A[0].length;
 if(['inv','eig','quad'].includes(t)&&m!==n)throw Error('行数和列数需要相等');
 if(t==='eig'&&n!==2)throw Error('特征值专题请输入二阶方阵');
 const s={input:A,A,t,m,n,aug:false,qs:[],html:''};
 let step=0;
 const stage=(title,body)=>s.html+='<article class="stage"><span class="num">'+(++step)+'</span><h3>'+title+'</h3>'+body+'</article>';
 const ask=(q,labels,values,hint)=>s.qs.push({q,labels,values,hint});
 const pick=(q,options,right,hint)=>s.qs.push({q,options,right,hint});
 if(t==='ops'){
  const T=trans(A),C=times(T,A);s.C=C;
  stage('把原矩阵的行写成列',para('原矩阵有 '+m+' 行 '+n+' 列，转置后有 '+n+' 行 '+m+' 列。')+eq('A = '+mat(A)+'　　 Aᵀ = '+mat(T)));
  const product=(X,Y,Z,name)=>{
   const cols=trans(Y);
   const cell=(i,j)=>eq('c<sub>'+(i+1)+(j+1)+'</sub> = '+X[i].map((v,k)=>par(v)+' × '+par(cols[j][k])).join(' + ')+' = '+val(Z[i][j]));
   return para('用左矩阵的第 1 行乘右矩阵的第 1 列，对应元素相乘后相加。')+cell(0,0)+(Z.length*Z[0].length>1?'<details class="expand"><summary>查看其余各项的计算</summary>'+seq(Z.length,i=>seq(Z[0].length,j=>i||j?cell(i,j):''))+'</details>':'')+strip(name+' = '+mat(Z));
  };
  stage('计算列向量的内积矩阵',product(T,A,C,'AᵀA')+para('AᵀA 总是对称的，对角元是各列的长度平方。'));
  if(m===n)stage('计算方阵的平方',product(A,A,times(A,A),'A²'));
  else stage('交换相乘顺序',product(A,T,times(A,T),'AAᵀ'));
  ask('转置后有几行、几列？',['行数','列数'],[n,m],'行列互换。');
  ask('求 AᵀA 的第一行。',C[0].map((_,i)=>'c<sub>1'+(i+1)+'</sub>'),C[0],'原矩阵的第一列分别与每一列做内积。');
 }
 if(t==='inv'){
  const d=solve('det',D).det;s.det=d;
  s.A=A.map((r,i)=>r.concat(eye(n)[i]));s.aug=n;
  Object.assign(s,eliminate(s.A,true,n));
  stage('拼接单位矩阵',eq('[A | I] = '+mat(s.A,n))+para('以左侧各列为主元列进行消元，行变换同时作用于右侧。'));
  stage('把左侧化为行最简形','<div id="player">'+player(s)+'</div>');
  if(d.zero)stage('判断可逆性',eq(mat(s.M,n))+msg('左侧只有 '+s.pivots.length+' 个主元，小于矩阵阶数 '+n+'，因此矩阵不可逆。'));
  else {
   const B=s.M.map(r=>r.slice(n));s.inverse=B;
   stage('读取右侧并验证',eq(mat(s.M,n))+strip('A⁻¹ = '+mat(B))+eq('AA⁻¹ = '+mat(times(A,B)))+msg('乘积是单位矩阵，验证通过。'));
  }
  ask('先求原矩阵的行列式。',['det(A)'],[d],'化成上三角形，换行后要变号。');
  pick('这个矩阵是否可逆？',['可逆','不可逆'],d.zero?1:0,'行列式非零是方阵可逆的充要条件。');
  if(s.inverse)ask('写出逆矩阵的第一行。',A.map((_,i)=>'b<sub>1'+(i+1)+'</sub>'),s.inverse[0],'把左边化为单位矩阵，再读取右半部分的第一行。');
 }
 if(t==='eig'){
  const [[a,b],[c,d]]=A,tr=a.add(d),det=a.mul(d).add(b.mul(c).neg()),delta=tr.mul(tr).add(Q.read(-4).mul(det));
  const scalar=b.zero&&c.zero&&a.eq(d),real=delta.n>=0n,diag=real&&(!delta.zero||scalar);
  Object.assign(s,{tr,det,delta,diag});
  stage('列出特征方程',para('把主对角线上的数相加得到迹，再计算行列式。')+eq('tr(A) = '+val(tr)+'， det(A) = '+val(det))+strip('det(λI − A) = λ² − '+parenQ(tr)+'λ + '+parenQ(det)+' = 0'));
  const mid=tr.div(two),rad=delta.abs().div(Q.read(4)),u=root(rad);
  const roots=delta.zero?[val(mid)]:[1,-1].map(sign=>real&&u?val(mid.add(sign>0?u:u.neg())):(mid.zero?'':val(mid))+(sign>0?(mid.zero?'':' + '):' − ')+(real?'':'i · ')+radical(rad));
  stage('解一元二次方程',eq('Δ = tr(A)² − 4 det(A) = '+val(delta))+strip(roots.map((v,i)=>sym('λ',i)+' = '+v).join('，　'))+para(delta.zero?'两个根相同，代数重数为 2。':real?'得到两个不同的实根。':'没有实特征值，两个复根互为共轭。'));
  let method=scalar?'此时 A 是标量矩阵，任意非零向量都是特征向量。':!b.zero?'从第一行方程取 v = (b, λ − a)ᵀ，其中 a、b 是第一行的两个元素。':!c.zero?'从第二行方程取 v = (λ − d, c)ᵀ，其中 c、d 是第二行的两个元素。':'矩阵已经是对角形，取对应坐标轴上的单位向量。';
  let body=para('对每个 λ 解 (A − λI)v = 0，保留非零解。'+method);
  if(scalar)body+=eq('v₁ = (1, 0)ᵀ， v₂ = (0, 1)ᵀ');
  else roots.forEach((v,i)=>{
   const l=real&&u?mid.add(i?u.neg():u):null;
   const diff=q=>l?val(l.add(q.neg())):'('+v+') − '+par(q);
   const coords=!b.zero?[val(b),diff(a)]:!c.zero?[diff(d),val(c)]:l.eq(a)?['1','0']:['0','1'];
   body+=eq('λ = '+v+'　　'+sym('v',i)+' = ('+coords.join(', ')+')ᵀ');
  });
  stage('求特征向量',body);
  stage('判断实对角化',msg(!real?'没有实特征值，不能在实数域上对角化。':diag?'有两个线性无关的特征向量，可以在实数域上对角化。':'重根只对应一个线性无关的特征向量，不能对角化。'));
  ask('求矩阵的迹与行列式。',['tr(A)','det(A)'],[tr,det],'迹为对角元之和，行列式为 ad − bc。');
  ask('特征方程的判别式是多少？',['Δ'],[delta],'使用迹的平方减去行列式的四倍。');
  pick('能否在实数域上对角化？',['能','不能'],diag?0:1,'检查有没有两个线性无关的实特征向量。');
 }
 if(t==='gram'){
  const U=[];s.U=U;
  trans(A).forEach((a,i)=>{
   let v=a,body=eq(sym('α',i)+' = '+vec(a));
   const coeff=U.map(u=>dot(a,u).div(dot(u,u)));
   U.forEach((u,j)=>{
    body+=eq(sym('c',j)+' = '+parenQ(dot(a,u))+' / '+parenQ(dot(u,u))+' = '+val(coeff[j]));
    v=v.map((x,k)=>x.add(coeff[j].mul(u[k]).neg()));
   });
   if(U.length)body=para('逐个计算投影系数 cᵢ = (αᵀuᵢ) / (uᵢᵀuᵢ)，减去对应投影。')+body+eq(sym('α',i)+' − ('+poly(coeff,'u')+') = '+vec(v));
   if(v.every(x=>x.zero))body+=para('剩余向量为零，跳过这一列。');
   else {U.push(v);body+=strip(sym('u',U.length-1)+' = '+vec(v))}
   stage('处理第 '+(i+1)+' 个向量',body);
  });
  stage('单位化并确定维数',U.map((u,j)=>eq(sym('e',j)+' = '+vec(u)+' / '+radical(dot(u,u)))).join('')+msg('得到 '+U.length+' 个单位正交向量，原向量组张成的空间维数为 '+U.length+'。'));
  if(n>1)ask('前两列的内积是多少？',['α₁ᵀα₂'],[dot(...trans(A).slice(0,2))],'对应分量相乘再求和。');
  ask('正交化后保留多少个非零向量？',['个数'],[U.length],'数一数每次减去投影后剩下的非零向量。');
 }
 if(t==='quad'){
  const B=grid(n,n,(i,j)=>A[i][j].add(A[j][i]).div(two));
  let P=eye(n),M=B;
  const apply=T=>{P=times(P,T);M=times(trans(T),times(M,T))};
  stage('写出对称矩阵',para('取 S = (A + Aᵀ)/2，二次型的值保持不变。交叉项 xᵢxⱼ 的系数为 2sᵢⱼ。')+eq('S = '+mat(B)));
  for(let k=0;k<n;k++){
   let note='',pre=eye(n);
   if(M[k][k].zero){
    const j=M[k].findIndex((v,i)=>i>k&&!v.zero);
    if(j<0)continue;
    const E=eye(n);E[j][k]=M[j][j].add(two.mul(M[k][j])).zero?one.neg():one;
    note='对角元为零，先用第 '+(k+1)+' 个基向量'+(E[j][k].one?'加上':'减去')+'第 '+(j+1)+' 个基向量，得到非零主元。';
    apply(E);pre=E;
   }
   const T=eye(n);
   for(let j=k+1;j<n;j++)T[k][j]=M[k][j].neg().div(M[k][k]);
   if(!note&&T[k].every((q,j)=>k===j||q.zero))continue;
   apply(T);
   stage('消去第 '+(k+1)+' 个变量的交叉项',para(note+'在当前坐标下作替换 x = Ty，同步变换行和列。')+eq('T = '+mat(times(pre,T)))+eq('Tᵀ S T = '+mat(M))+para('下一步用所得矩阵作为新的 S。'));
  }
  const coeff=M.map((r,i)=>r[i]),pos=coeff.filter(q=>q.n>0n).length,neg=coeff.filter(q=>q.n<0n).length;
  const options=['正定','负定','半正定（非零且非正定）','半负定（非零且非负定）','不定','零二次型'];
  const kind=pos===n?0:neg===n?1:pos&&neg?4:pos?2:neg?3:5;
  Object.assign(s,{P,M,pos,neg,kind});
  stage('写出标准形',para('合并所有替换，原变量与新变量的关系为 x = Py。')+eq('P = '+mat(P))+strip('f = '+poly(coeff,'y').replaceAll('</sub>','</sub><sup>2</sup>'))+msg('正惯性指数为 '+pos+'，负惯性指数为 '+neg+'，秩为 '+(pos+neg)+'。判定结果为'+options[kind]+'。'));
  ask('标准形中正、负平方项各有几个？',['正','负'],[pos,neg],'对矩阵实施合同变换，数一数正、负对角元。');
  pick('判断这个二次型的类型。',options,kind,'平方项有正有负时不定，缺少某些变量时注意区分半正定与正定。');
 }
 return s;
}
function parenQ(q){return '('+val(q)+')'}
