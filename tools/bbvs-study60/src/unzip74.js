// Study 74 • The browser's own unpacker where there is one, a small one written here where there is none (iPhones before iOS 16.4).
for(const A of[Array,Float32Array,Uint8Array,Uint16Array,Uint32Array,Int16Array])if(!A.prototype.at)Object.defineProperty(A.prototype,'at',{value(i){return this[i<0?this.length+i:i]},writable:true,configurable:true});
if(!Object.hasOwn)Object.hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
var gunzip74=b=>{
 const n=b.length,o=new Uint8Array((b[n-4]|b[n-3]<<8|b[n-2]<<16|b[n-1]<<24)>>>0),f=b[3];let p=10,w=0,bit=0,hold=0,last=0;
 if(f&4)p+=2+b[p]+256*b[p+1];for(const k of[8,16])if(f&k)while(b[p++]);if(f&2)p+=2;
 const fill=k=>{while(bit<k&&p<n){hold|=b[p++]<<bit;bit+=8}},get=k=>{if(!k)return 0;fill(k);const v=hold&(1<<k)-1;hold>>>=k;bit-=k;return v};
 // one flat table per tree: the next bits of the stream lead straight to symbol and length
 const tree=l=>{let m=1;for(const x of l)if(x>m)m=x;const c=new Uint16Array(17),nx=new Uint16Array(17),T=new Uint32Array(1<<m);for(const x of l)c[x]++;c[0]=0;for(let i=1,k=0;i<=m;i++){k=k+c[i-1]<<1;nx[i]=k}
  for(let s=0;s<l.length;s++){const x=l[s];if(!x)continue;let v=nx[x]++,r=0;for(let i=0;i<x;i++){r=r<<1|v&1;v>>=1}for(let i=r;i<1<<m;i+=1<<x)T[i]=s<<4|x}return{T,m,k:(1<<m)-1}};
 const sym=t=>{fill(t.m);const e=t.T[hold&t.k],x=e&15;if(!x)throw Error('bad data');hold>>>=x;bit-=x;return e>>>4};
 const LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DX=[];for(let i=0;i<30;i++)DX.push(i<4?0:(i>>1)-1);
 const LB=[],DB=[];for(let i=0,v=3;i<28;i++){LB.push(v);v+=1<<LX[i]}LB.push(258);for(let i=0,v=1;i<30;i++){DB.push(v);v+=1<<DX[i]}
 let fix;
 while(!last){last=get(1);const kind=get(2);
  if(kind===0){p-=bit>>3;bit=hold=0;const len=b[p]|b[p+1]<<8;p+=4;o.set(b.subarray(p,p+len),w);p+=len;w+=len;continue}
  let L,D;if(kind===1){if(!fix){const l=new Uint8Array(288);l.fill(8,0,144);l.fill(9,144,256);l.fill(7,256,280);l.fill(8,280);fix=[tree(l),tree(new Uint8Array(30).fill(5))]}[L,D]=fix}
  else if(kind===2){const a=get(5)+257,d=get(5)+1,h=get(4)+4,q=new Uint8Array(19);for(let i=0;i<h;i++)q[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=get(3);const C=tree(q),l=new Uint8Array(a+d);
   for(let i=0;i<a+d;){const s=sym(C);if(s<16)l[i++]=s;else{const v=s===16?l[i-1]:0;let r=s===16?3+get(2):s===17?3+get(3):11+get(7);while(r--)l[i++]=v}}L=tree(l.subarray(0,a));D=tree(l.subarray(a))}
  else throw Error('bad data');
  for(;;){const s=sym(L);if(s<256){o[w++]=s;continue}if(s===256)break;const len=LB[s-257]+get(LX[s-257]),k=sym(D),d=DB[k]+get(DX[k]);if(d>=len)o.copyWithin(w,w-d,w-d+len);else for(let i=0;i<len;i++)o[w+i]=o[w+i-d];w+=len}}
 return o};
var unzip74=async b=>globalThis.DecompressionStream&&b.stream?new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():gunzip74(new Uint8Array(await b.arrayBuffer())).buffer;
