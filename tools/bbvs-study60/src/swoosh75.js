// Study 75 • Strikes leave a soft streak of moved air: the path of the forearm or shin, bright at the fist, gone in a tenth of a second.
const swoosh75=(()=>{
 const N=11,S=4,Q=(N-1)*S+1,V=(x=0,y=0,z=0)=>new It.Vector3(x,y,z),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),st=new WeakMap(),LIFE=.12;
 const pos=new Float32Array(2*Q*2*3),dat=new Float32Array(2*Q*2*3),col=new Float32Array(2*Q*2*3),g=new It.BufferGeometry(),A=(n,a)=>{const b=new It.BufferAttribute(a,3).setUsage(It.DynamicDrawUsage);g.setAttribute(n,b);return b},P=A('position',pos),D=A('dat',dat),C=A('tint',col),ix=[];
 for(let f=0;f<2;f++)for(let i=0;i<Q-1;i++){const a=(f*Q+i)*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(ix);
 const mesh=new It.Mesh(g,new It.ShaderMaterial({transparent:true,depthWrite:false,side:It.DoubleSide,blending:It.AdditiveBlending,
  vertexShader:'attribute vec3 dat,tint;varying vec3 d,c;void main(){d=dat;c=tint;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d,c;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float a=1.-d.x,u=d.y;if(a<=0.)discard;float st=.55+.45*n(vec2(u*17.,d.x*3.)),e=smoothstep(0.,.75,u)*(1.-smoothstep(.93,1.,u)),r=exp(-pow((u-.88)/.07,2.));float k=(e*.34*st+r*.75)*a*a*d.z;gl_FragColor=vec4(mix(c,vec3(1.1),.55+.45*r)*k,1.);
  #include <colorspace_fragment>
  gl_FragColor.a=1.;}`}));mesh.frustumCulled=false;mesh.renderOrder=6.5;mesh.visible=false;let put=false;
 const a=V(),b=V(),c=V(),e=V(),PAR={HandL:'ForearmL',HandR:'ForearmR',AnkleL:'ShinL',AnkleR:'ShinR'};
 const get=t=>{let s=st.get(t);if(!s){s={q:Array.from({length:N},()=>({a:V(),b:V(),t:-9,k:0})),n:0,limb:'',last:-1};st.set(t,s)}return s};
 function frame(on){if(!put&&on){df.add(mesh);put=true}let any=false;
  Ht.forEach((t,f)=>{const s=get(t),h=t.att,L=on&&t.real75&&t.root.visible&&h&&h.def&&!h.ki?land66.limb(t)||'':'';if(wn<s.last)s.n=0;
   if(L&&PAR[L]&&wn!==s.last){if(L!==s.limb){s.limb=L;s.n=0}const x=h.time/Math.max(.05,h.def[0]),k=cl((x-.35)/.35)*(1-cl((h.time-h.def[0])/Math.max(.08,h.def[1]-h.def[0])-.25));if(k>.02){const H=land66.bone(t,L),F=land66.bone(t,PAR[L]);if(H&&F){H.getWorldPosition(a);F.getWorldPosition(b);c.subVectors(a,b);const l=c.length()||1;c.divideScalar(l);const q=s.q.pop();q.a.copy(a).addScaledVector(c,L[0]==='H'?.13:.17);q.b.copy(a).addScaledVector(c,-l*.55);q.t=wn;const p=s.q[0];q.k=k*cl((s.n?q.a.distanceTo(p.a)/Math.max(.004,wn-p.t):0)/9-.12);if(s.n&&wn-p.t>.06)s.n=0;s.q.unshift(q);s.n=Math.min(N,s.n+1)}}}
   s.last=wn;const m=s.n;let alive=m>2&&wn-s.q[0].t<LIFE;any||=alive;const tint=(t.sw75??=new It.Color(t.col).lerp(new It.Color(1,1,1),.35));
   for(let i=0;i<Q;i++){const o=(f*Q+i)*2;if(!alive){for(let z=0;z<2;z++){D.setXYZ(o+z,1,0,0);P.setXYZ(o+z,0,-9,0)}continue}
    const w=Math.min(i/S,m-1.0001),j=Math.floor(w),r=w-j,q0=s.q[Math.max(0,j-1)],q1=s.q[j],q2=s.q[Math.min(m-1,j+1)],q3=s.q[Math.min(m-1,j+2)],age=cl((wn-(q1.t+(q2.t-q1.t)*r))/LIFE),kk=q1.k+(q2.k-q1.k)*r;
    for(let z=0;z<2;z++){const y=z?'a':'b',A0=q0[y],A1=q1[y],A2=q2[y],A3=q3[y];const cr=(p,u,v,x)=>.5*(2*u+(v-p)*r+(2*p-5*u+4*v-x)*r*r+(3*u-p-3*v+x)*r*r*r);P.setXYZ(o+z,cr(A0.x,A1.x,A2.x,A3.x),cr(A0.y,A1.y,A2.y,A3.y),cr(A0.z,A1.z,A2.z,A3.z));D.setXYZ(o+z,age,z,kk);C.setXYZ(o+z,tint.r,tint.g,tint.b)}}});
  mesh.visible=any;if(any||mesh.was){P.needsUpdate=D.needsUpdate=C.needsUpdate=true}mesh.was=any}
 return{frame}
})();
