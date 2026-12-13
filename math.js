// Fractions are immutable and normalized after every arithmetic operation.
function gcd(a,b) {
  a=a<0n?-a:a; b=b<0n?-b:b;
  while (b) [a,b]=[b,a%b];
  return a||1n;
}
export class Q {
  constructor(num,den=1n) {
    if(den===0n) throw Error('分母不能为 0');
    const f=gcd(num,den)*(den<0n?-1n:1n);
    this.n=num/f; this.d=den/f;
    Object.freeze(this);
  }
  static read(v,opts) {
    const s=String(v).trim().normalize('NFKC').replace(/[−–]/g,'-').replace(/\s*[/⁄∕]\s*/g,'/');
    if(!s) throw Error('请补全空格');
    const limit=opts?.answer?4096:28;
    if(s.length>limit) throw Error('每个数最多输入 '+limit+' 个字符');
    if(/^[+-]?\d+\/[+-]?\d+$/.test(s)) { const [n,d]=s.split('/'); return new Q(BigInt(n),BigInt(d)); }
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)) throw Error('请输入整数、分数或有限小数');
    const [a,b='']=s.replace(/^[+-]/,'').split('.');
    return new Q((s.startsWith('-')?-1n:1n)*BigInt(a+b),10n**BigInt(b.length));
  }
  add(q){return new Q(this.n*q.d+this.d*q.n,this.d*q.d)}
  mul(q){return new Q(this.n*q.n,this.d*q.d)}
  div(q){return new Q(this.n*q.d,this.d*q.n)}
  neg(){return new Q(-this.n,this.d)}
  abs(){return this.n<0n?this.neg():this}
  get zero(){return this.n===0n}
  get one(){return this.n===this.d}
  eq(q){return this.n===q.n&&this.d===q.d}
  toString(){return this.n+(this.d===1n?'':'/'+this.d)}
}
export const zero=new Q(0n), one=new Q(1n);
export const grid=(m,n,f)=>Array.from({length:m},(_,i)=>Array.from({length:n},(_,j)=>f(i,j)));
export function transform(A,{type,i,j,f}) {
  const B=A.slice();
  if((type==='add'||type==='swap')&&i===j) throw Error('请选择两个不同的行');
  if(type==='swap') [B[i],B[j]]=[A[j],A[i]];
  else if(type==='scale') {
    if(f.zero) throw Error('一行不能乘以 0');
    B[i]=A[i].map(v=>v.mul(f));
  } else if(type==='add') {
    if(f.zero) throw Error('倍数为 0 时矩阵不变，请修改倍数');
    B[i]=A[i].map((v,c)=>v.add(A[j][c].mul(f)));
  } else throw Error('未知的行变换');
  return B;
}
// For determinants and ranks, stop at echelon form. Otherwise continue
// through the augmented column, including inconsistent systems.
export function eliminate(A,full=true,limit=A[0].length) {
  let M=A;
  const steps=[], pivots=[];
  const act=op=>{M=transform(M,op);steps.push({...op,M})};
  let top=0;
  for(let c=0;c<limit&&top<A.length;c++){
    let p=top;
    while(p<A.length&&M[p][c].zero)p++;
    if(p===A.length)continue;
    if(p!==top)act({type:'swap',i:top,j:p,c});
    for(let i=top+1;i<M.length;i++)if(!M[i][c].zero)
      act({type:'add',i,j:top,c,f:M[i][c].neg().div(M[top][c])});
    pivots.push(c);top++;
  }
  const forward=steps.length;
  if(full) for(let i=top-1;i>=0;i--){
    const c=pivots[i];
    if(!M[i][c].one)act({type:'scale',i,c,f:one.div(M[i][c])});
    for(let j=i-1;j>=0;j--) if(!M[j][c].zero)act({type:'add',i:j,j:i,c,f:M[j][c].neg()});
  }
  return {steps,M,pivots,forward};
}
export function solve(t,data){
  const input=data.map(r=>r.map(Q.read));
  const aug=['sys','span','ind'].includes(t);
  const A=t==='ind'?input.map(r=>[...r,zero]):input;
  const n=A[0].length-Number(aug),m=A.length;
  if(n<1||n>8||m>8||A.some(r=>r.length!==A[0].length)||(t==='det'&&n!==m))throw Error('请检查矩阵维数');
  const {steps,M,pivots,forward}=eliminate(A,aug);
  const r=pivots.filter(c=>c<n).length,ra=pivots.length;
  const s={t,m,n,A,M,input,aug,steps,pivots,r,ra,forward};
  if(t==='det'){
    s.swaps=steps.filter(x=>x.type==='swap').length;
    s.det=M.reduce((v,row,i)=>v.mul(row[i]),s.swaps%2?one.neg():one);
  }
  if(aug) {
    s.kind=ra>r?'none':r===n?'unique':'many';
    s.free=Array.from({length:n},(_,i)=>i).filter(c=>!pivots.includes(c));
    if(s.kind!=='none'){
      s.part=Array(n).fill(zero);
      pivots.forEach((c,i)=>s.part[c]=M[i][n]);
      s.basis=s.free.map(k=>{
        const b=Array(n).fill(zero);b[k]=one;
        pivots.forEach((c,i)=>b[c]=M[i][k].neg());return b;
      });
    }
  }
  return s;
}
export function satisfies(s,x) {
  return x.length===s.n&&s.A.every(row=>x.reduce((v,w,i)=>v.add(w.mul(row[i])),zero).eq(row[s.n]));
}
export function parseBlock(t,txt){
  const rows=txt.trim().normalize('NFKC').replace(/[\[\](){}]/g,'').replace(/[ \t]*[/∕⁄][ \t]*/g,'/').split(/[;\n\r]+/).map(r=>r.trim()).filter(Boolean);
  const data=rows.map(row=>row.replace(/[|｜]/g,' ').trim().split(/\s*,\s*|\s+/).map(x=>{Q.read(x);return x}));
  if(!data.length)throw Error('请先粘贴数据');
  if(data.some(row=>row.length!==data[0].length))throw Error('各行的数字个数需要一致');
  const n=data[0].length-Number(['sys','span'].includes(t));
  if(n<1)throw Error('请把右端项放在最后一列');
  if(n>8||data.length>8)throw Error('行数和系数列数均需在 1 至 8 之间');
  if(t==='det'&&n!==data.length)throw Error('行列式的行数和列数需要相等');
  return data;
}
