// ---- Study 100. A falling body with weight. Fourteen solid parts held by joints that only bend the way a person bends,
// muscles that try to do something about it, a floor and walls that push back. Written for this skeleton, no outside code.
// Method: small time steps, joints and floor solved on positions (extended position based dynamics for rigid bodies).
const rag100=(()=>{
 const NB=14,F64=n=>new Float64Array(n),cl=(x,a,b)=>x<a?a:x>b?b:x;
 // part -> bones of the skeleton. 0 pelvis 1 belly 2 chest 3 head 4 arm L 5 forearm L 6 arm R 7 forearm R 8 thigh L 9 shin L 10 foot L 11 thigh R 12 shin R 13 foot R
 const BONE=[0,1,3,5,7,8,10,11,12,13,14,15,16,17],PAR=[-1,0,1,2,2,4,2,6,0,8,9,0,11,12];
 const MASS=[11.5,10,17,5.6,2.6,2.1,2.6,2.1,8.4,3.9,1.5,8.4,3.9,1.5];
 // small vector helpers on flat arrays
 const T=F64(64);
 function rot(Q,i,x,y,z,o,k){const a=i*4,qx=Q[a],qy=Q[a+1],qz=Q[a+2],qw=Q[a+3],tx=2*(qy*z-qz*y),ty=2*(qz*x-qx*z),tz=2*(qx*y-qy*x);o[k]=x+qw*tx+qy*tz-qz*ty;o[k+1]=y+qw*ty+qz*tx-qx*tz;o[k+2]=z+qw*tz+qx*ty-qy*tx}
 function irot(Q,i,x,y,z,o,k){const a=i*4,qx=-Q[a],qy=-Q[a+1],qz=-Q[a+2],qw=Q[a+3],tx=2*(qy*z-qz*y),ty=2*(qz*x-qx*z),tz=2*(qx*y-qy*x);o[k]=x+qw*tx+qy*tz-qz*ty;o[k+1]=y+qw*ty+qz*tx-qx*tz;o[k+2]=z+qw*tz+qx*ty-qy*tx}
 const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 const qinv=q=>[-q[0],-q[1],-q[2],q[3]],qrot=(q,v)=>{const tx=2*(q[1]*v[2]-q[2]*v[1]),ty=2*(q[2]*v[0]-q[0]*v[2]),tz=2*(q[0]*v[1]-q[1]*v[0]);return [v[0]+q[3]*tx+q[1]*tz-q[2]*ty,v[1]+q[3]*ty+q[2]*tx-q[0]*tz,v[2]+q[3]*tz+q[0]*ty-q[1]*tx]};
 const qlog=q=>{let w=q[3],x=q[0],y=q[1],z=q[2];if(w<0){w=-w;x=-x;y=-y;z=-z}const n=Math.hypot(x,y,z);if(n<1e-9)return [0,0,0];const a=2*Math.atan2(n,w)/n;return [x*a,y*a,z*a]},qexp=v=>{const a=Math.hypot(v[0],v[1],v[2]);if(a<1e-9)return [0,0,0,1];const s=Math.sin(a/2)/a;return [v[0]*s,v[1]*s,v[2]*s,Math.cos(a/2)]};
 const eul=(x,y,z)=>{const d=Math.PI/360,cx=Math.cos(x*d),sx=Math.sin(x*d),cy=Math.cos(y*d),sy=Math.sin(y*d),cz=Math.cos(z*d),sz=Math.sin(z*d);/* YXZ */return [sx*cy*cz+cx*sy*sz,cx*sy*cz-sx*cy*sz,cx*cy*sz-sx*sy*cz,cx*cy*cz+sx*sy*sz]};
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1e-12;return [a[0]/l,a[1]/l,a[2]/l]};

 // size: {off:[[x,y,z]x20] in metres as shown, clav:[qL,qR] resting collar bones, chest, belly, hip: {w half width, f front, b back, r roundness}, arm, fore, thigh, shin, sole, toe, heel, mass}
 function make(z){const o=z.off,S={n:NB,X:F64(NB*3),Q:F64(NB*4),V:F64(NB*3),W:F64(NB*3),XP:F64(NB*3),QP:F64(NB*4),im:F64(NB),I:F64(NB*3),J:F64(NB*6),com:[],ja:[],jb:[],pts:[],z,M:0,hit:[],ground:0,time:0,lam:0,walls:null,touch:F64(NB)};
  const la=Math.hypot(...o[8]),lf=Math.hypot(...o[18]),lt=Math.hypot(...o[13]),ls=Math.hypot(...o[14]),bel=[o[2][0]+o[3][0],o[2][1]+o[3][1],o[2][2]+o[3][2]],nk=[o[5][0],o[5][1],o[5][2]];
  S.com=[[0,.03,0],[0,bel[1]*.5,0],[0,o[4][1]*.52,0],[0,.085,.012],[0,-la*.45,0],[0,-lf*.56,0],[0,-la*.45,0],[0,-lf*.56,0],[0,-lt*.43,0],[0,-ls*.42,0],[0,-z.sole*.55,z.toe*.32],[0,-lt*.43,0],[0,-ls*.42,0],[0,-z.sole*.55,z.toe*.32]];
  const m=z.mass||1;let tot=0;for(let i=0;i<NB;i++){const k=MASS[i]*m;S.im[i]=1/k;tot+=k}S.M=tot;
  // inertia of each part: boxes and rods, with a floor so that small parts stay calm
  const box=(i,a,b,c)=>{const k=1/S.im[i]/12;S.I[i*3]=1/Math.max(.016,k*(b*b+c*c));S.I[i*3+1]=1/Math.max(.008,k*(a*a+c*c));S.I[i*3+2]=1/Math.max(.016,k*(a*a+b*b))};
  box(0,z.hip.w*2,.24,z.hip.f+z.hip.b);box(1,z.belly.w*2,bel[1]+.1,z.belly.f+z.belly.b);box(2,z.chest.w*2.2,.36,z.chest.f+z.chest.b);box(3,.17,.25,.2);for(const i of [4,6])box(i,.11,la+.06,.11);for(const i of [5,7])box(i,.09,lf+.12,.09);for(const i of [8,11])box(i,.17,lt+.06,.17);for(const i of [9,12])box(i,.12,ls+.04,.12);for(const i of [10,13])box(i,.09,.08,.27);
  // joints: where they sit on the parent and on the child, measured from each part's middle
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];S.neck=o[4];S.clav=z.clav||[[0,0,0,1],[0,0,0,1]];
  const at=[null,o[1],bel,add(o[4],nk),add(o[6],qrot(S.clav[0],o[7])),o[8],add(o[9],qrot(S.clav[1],o[10])),o[11],o[12],o[13],o[14],o[15],o[16],o[17]];
  for(let i=0;i<NB;i++){const p=PAR[i];S.ja.push(p<0?null:sub(at[i],S.com[p]));S.jb.push([-S.com[i][0],-S.com[i][1],-S.com[i][2]])}
  // points that can touch floor and walls: part, place from its middle, radius, grip, bounce
  const P=(i,x,y,zz,r,mu=.55,e=.2)=>{const c=S.com[i];S.pts.push({i,l:[x-c[0],y-c[1],zz-c[2]],r,mu,e})};
  const H=z.hip,B=z.belly,C=z.chest;for(const s of [1,-1]){P(0,s*(H.w-H.r),-.02,-(H.b-H.r),H.r,.62,.16);P(0,s*(H.w-H.r),-.02,H.f-H.r,H.r,.62,.16);P(1,s*(B.w-B.r),bel[1]*.45,-(B.b-B.r),B.r,.6,.1);P(1,s*(B.w-B.r),bel[1]*.45,B.f-B.r,B.r,.6,.1);P(2,s*(C.w-C.r),o[4][1]*.56,-(C.b-C.r),C.r,.62,.24);P(2,s*(C.w-C.r),o[4][1]*.50,C.f-C.r,C.r,.62,.24);P(2,s*(C.w-.02),o[6][1]+.02,0,.075,.55,.2)}
  P(3,0,.10,-.02,.105,.5,.22);P(3,0,.055,.055,.085,.5,.2);
  for(const i of [4,6])P(i,0,-la,0,z.arm,.45,.15);for(const i of [5,7]){P(i,0,-lf,0,z.fore,.5,.15);P(i,0,-lf-.10,0,.042,.5,.12)}
  for(const i of [8,11]){P(i,0,-lt*.5,0,z.thigh,.5,.12);P(i,0,-lt,0,z.knee,.5,.15)}for(const i of [9,12]){P(i,0,-ls*.45,-.01,z.shin,.5,.1);P(i,0,-ls,0,.055,.5,.1)}for(const i of [10,13]){P(i,0,-z.sole+.032,z.heel+.02,.032,.85,.05);P(i,0,-z.sole+.032,z.toe-.03,.032,.85,.05);P(i,0,-.0,z.toe*.5,.04,.7,.05)}
  S.free=F64(S.pts.length);S.pp=F64(S.pts.length*3);S.vn=F64(S.pts.length);
  S.goal=Array.from({length:NB},()=>[0,0,0,1]);S.hz=F64(NB).fill(2);S.zt=.7;return S}

 // take over a pose: world turns of the 20 bones and the place of the pelvis
 function set(S,G,p0){const P=[],o=S.z.off;const pos=[];for(let b=0;b<20;b++){const p=[-1,0,1,2,3,4,3,6,7,3,9,10,0,12,13,0,15,16,8,11][b];if(p<0)pos[b]=p0.slice();else{const v=qrot(G[p],o[b]);pos[b]=[pos[p][0]+v[0],pos[p][1]+v[1],pos[p][2]+v[2]]}}
  for(let i=0;i<NB;i++){const b=BONE[i],q=G[b],c=qrot(q,S.com[i]);for(let k=0;k<4;k++)S.Q[i*4+k]=q[k];for(let k=0;k<3;k++)S.X[i*3+k]=pos[b][k]+c[k]}
  // collar bones stay as they are on screen
  for(const [n,b,i,sh] of [[0,6,4,7],[1,9,6,10]]){const ql=qmul(qinv(G[3]),G[b]);S.clav[n]=ql;const a=qrot(ql,o[sh]),c=S.com[2];S.ja[i]=[o[b][0]+a[0]-c[0],o[b][1]+a[1]-c[1],o[b][2]+a[2]-c[2]]}
  S.V.fill(0);S.W.fill(0);S.XP.set(S.X);S.QP.set(S.Q)}
 // speeds from the pose a moment before
 function speed(S,X0,Q0,dt,top=14){for(let i=0;i<NB;i++){const q=qlog(qmul([S.Q[i*4],S.Q[i*4+1],S.Q[i*4+2],S.Q[i*4+3]],qinv([Q0[i*4],Q0[i*4+1],Q0[i*4+2],Q0[i*4+3]]))),l=Math.hypot(...q)/dt,k=l>18?18/l:1;for(let c=0;c<3;c++){S.V[i*3+c]=cl((S.X[i*3+c]-X0[i*3+c])/dt,-top,top);S.W[i*3+c]=q[c]/dt*k}}}
 const mid=(S,o=[0,0,0])=>{o[0]=o[1]=o[2]=0;for(let i=0;i<NB;i++){const m=1/S.im[i]/S.M;o[0]+=S.X[i*3]*m;o[1]+=S.X[i*3+1]*m;o[2]+=S.X[i*3+2]*m}return o};
 const drift=(S,o=[0,0,0])=>{o[0]=o[1]=o[2]=0;for(let i=0;i<NB;i++){const m=1/S.im[i]/S.M;o[0]+=S.V[i*3]*m;o[1]+=S.V[i*3+1]*m;o[2]+=S.V[i*3+2]*m}return o};
 const quat=(S,i)=>[S.Q[i*4],S.Q[i*4+1],S.Q[i*4+2],S.Q[i*4+3]],place=(S,i)=>[S.X[i*3],S.X[i*3+1],S.X[i*3+2]];
 // world inverse inertia
 function inert(S){const Q=S.Q,I=S.I,J=S.J;for(let i=0;i<NB;i++){const a=i*4,x=Q[a],y=Q[a+1],z=Q[a+2],w=Q[a+3],r0=1-2*(y*y+z*z),r1=2*(x*y-z*w),r2=2*(x*z+y*w),r3=2*(x*y+z*w),r4=1-2*(x*x+z*z),r5=2*(y*z-x*w),r6=2*(x*z-y*w),r7=2*(y*z+x*w),r8=1-2*(x*x+y*y),p=I[i*3],q=I[i*3+1],s=I[i*3+2],j=i*6;
  J[j]=r0*r0*p+r1*r1*q+r2*r2*s;J[j+1]=r0*r3*p+r1*r4*q+r2*r5*s;J[j+2]=r0*r6*p+r1*r7*q+r2*r8*s;J[j+3]=r3*r3*p+r4*r4*q+r5*r5*s;J[j+4]=r3*r6*p+r4*r7*q+r5*r8*s;J[j+5]=r6*r6*p+r7*r7*q+r8*r8*s}}
 const gm=(J,i,x,y,z)=>{const j=i*6;return x*(J[j]*x+J[j+1]*y+J[j+2]*z)+y*(J[j+1]*x+J[j+3]*y+J[j+4]*z)+z*(J[j+2]*x+J[j+4]*y+J[j+5]*z)};
 // turn part i by the small turn I^-1 * L
 function twist(S,i,lx,ly,lz){const J=S.J,j=i*6,x=J[j]*lx+J[j+1]*ly+J[j+2]*lz,y=J[j+1]*lx+J[j+3]*ly+J[j+4]*lz,z=J[j+2]*lx+J[j+4]*ly+J[j+5]*lz;turn(S,i,x,y,z)}
 function turn(S,i,x,y,z){const Q=S.Q,a=i*4,l=Math.sqrt(x*x+y*y+z*z);if(l>.5){const k=.5/l;x*=k;y*=k;z*=k}const qx=Q[a],qy=Q[a+1],qz=Q[a+2],qw=Q[a+3];let nx=qx+.5*(x*qw+y*qz-z*qy),ny=qy+.5*(y*qw+z*qx-x*qz),nz=qz+.5*(z*qw+x*qy-y*qx),nw=qw-.5*(x*qx+y*qy+z*qz);const n=1/Math.sqrt(nx*nx+ny*ny+nz*nz+nw*nw);Q[a]=nx*n;Q[a+1]=ny*n;Q[a+2]=nz*n;Q[a+3]=nw*n}
 function push(S,i,rx,ry,rz,px,py,pz,sg){const m=S.im[i]*sg,X=S.X;X[i*3]+=px*m;X[i*3+1]+=py*m;X[i*3+2]+=pz*m;twist(S,i,(ry*pz-rz*py)*sg,(rz*px-rx*pz)*sg,(rx*py-ry*px)*sg)}
 // rotate child against parent by a world vector
 function pair(S,a,b,x,y,z,k=1){const l=Math.sqrt(x*x+y*y+z*z);if(l<1e-7)return;const nx=x/l,ny=y/l,nz=z/l,w=gm(S.J,a,nx,ny,nz)+gm(S.J,b,nx,ny,nz),L=l*k/w;twist(S,a,-nx*L,-ny*L,-nz*L);twist(S,b,nx*L,ny*L,nz*L)}
 // what each joint allows
 const D2=Math.PI/180,HINGE={5:1,7:1,9:1,12:1},SPINE={1:[20,32,18,16],2:[18,32,20,20],3:[38,46,34,52]},CONE={4:[nrm([.62,-.50,.42]),106,72],6:[nrm([-.62,-.50,.42]),106,72],8:[nrm([.16,-.84,.52]),66,38],11:[nrm([-.16,-.84,.52]),66,38]},FOOT=[28,42,14,16];
 const q9=F64(4);function rel(S,a,b){const Q=S.Q,i=a*4,j=b*4,ax=-Q[i],ay=-Q[i+1],az=-Q[i+2],aw=Q[i+3],bx=Q[j],by=Q[j+1],bz=Q[j+2],bw=Q[j+3];q9[0]=aw*bx+ax*bw+ay*bz-az*by;q9[1]=aw*by-ax*bz+ay*bw+az*bx;q9[2]=aw*bz+ax*by-ay*bx+az*bw;q9[3]=aw*bw-ax*bx-ay*by-az*bz;if(q9[3]<0){q9[0]=-q9[0];q9[1]=-q9[1];q9[2]=-q9[2];q9[3]=-q9[3]}return q9}
 function limits(S,b){const a=PAR[b],o=T;
  if(HINGE[b]){// one axis only
   rot(S.Q,a,1,0,0,o,0);rot(S.Q,b,1,0,0,o,3);pair(S,a,b,o[4]*o[2]-o[5]*o[1],o[5]*o[0]-o[3]*o[2],o[3]*o[1]-o[4]*o[0]);
   const q=rel(S,a,b);let t=2*Math.atan2(q[0],q[3]);const lo=.04,hi=b>8?2.45:2.5;if(t<lo||t>hi){const d=t<lo?(t<-1.9?hi-t-6.2832:lo-t):hi-t;rot(S.Q,a,1,0,0,o,0);pair(S,a,b,o[0]*d,o[1]*d,o[2]*d)}return}
  const q=rel(S,a,b),x=q[0],y=q[1],z=q[2],w=q[3];
  if(CONE[b]){const C=CONE[b],c=C[0],lim=C[1]*D2,L=C[2]*D2;/* where the limb points in the parent's frame: q*(0,-1,0) */const dx=2*(w*z-x*y),dy=-(1-2*(x*x+z*z)),dz=-2*(y*z+w*x),cs=cl(dx*c[0]+dy*c[1]+dz*c[2],-1,1);if(cs<Math.cos(lim)){const e=Math.acos(cs)-lim;let nx=dy*c[2]-dz*c[1],ny=dz*c[0]-dx*c[2],nz=dx*c[1]-dy*c[0];const l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;rot(S.Q,a,nx/l*e,ny/l*e,nz/l*e,o,0);pair(S,a,b,o[0],o[1],o[2])}
   // turned about its own length, measured from the shortest way there. An arm's elbow folds forwards: its zero is half a turn round
   const gx=1-2*(y*y+z*z),gy=2*(x*y+w*z),gz=2*(x*z-w*y),sg=b<8?-1:1,k=1/Math.max(.02,1-dy);/* shortest turn taking (0,-1,0) to d, applied to x */let rx=1-dx*dx*k,ry=dx*(1-(1+dy)*k+0),rz=-dx*dz*k;ry=dx;rx*=sg;ry*=sg;rz*=sg;
   const ux=ry*gz-rz*gy,uy=rz*gx-rx*gz,uz=rx*gy-ry*gx,t=Math.atan2(ux*dx+uy*dy+uz*dz,rx*gx+ry*gy+rz*gz);if(Math.abs(t)>L){const e=(t>0?L:-L)-t;rot(S.Q,a,dx*e,dy*e,dz*e,o,0);pair(S,a,b,o[0],o[1],o[2])}return}
  const L=SPINE[b]||FOOT,n=Math.sqrt(y*y+w*w),ty=n<1e-6?0:y/n,tc=n<1e-6?1:w/n,tw=2*Math.atan2(ty,tc);/* q * twist^-1 */const sx=x*tc+z*ty,sz=z*tc-x*ty,sw=w*tc+y*ty,m=Math.sqrt(sx*sx+sz*sz),f=m<1e-7?0:2*Math.atan2(m,sw)/m,vx=sx*f,vz=sz*f,ex=vx/((vx<0?L[0]:L[1])*D2),ez=vz/(L[2]*D2),e=Math.sqrt(ex*ex+ez*ez);let X=0,Y=0,Z=0;if(e>1){const k=1/e-1;X=vx*k;Z=vz*k}const Lt=L[3]*D2;if(Math.abs(tw)>Lt)Y=(tw>0?Lt:-Lt)-tw;if(X||Y||Z){rot(S.Q,a,X,Y,Z,o,0);pair(S,a,b,o[0],o[1],o[2],.8)}}
 function joints(S){const X=S.X,Q=S.Q,J=S.J;for(let b=1;b<NB;b++){const a=PAR[b],la=S.ja[b],lb=S.jb[b];rot(Q,a,la[0],la[1],la[2],T,10);rot(Q,b,lb[0],lb[1],lb[2],T,13);const ax=T[10],ay=T[11],az=T[12],bx=T[13],by=T[14],bz=T[15],dx=X[b*3]+bx-X[a*3]-ax,dy=X[b*3+1]+by-X[a*3+1]-ay,dz=X[b*3+2]+bz-X[a*3+2]-az,c=Math.sqrt(dx*dx+dy*dy+dz*dz);if(c<1e-7)continue;const nx=dx/c,ny=dy/c,nz=dz/c,wa=S.im[a]+gm(J,a,ay*nz-az*ny,az*nx-ax*nz,ax*ny-ay*nx),wb=S.im[b]+gm(J,b,by*nz-bz*ny,bz*nx-bx*nz,bx*ny-by*nx),l=c/(wa+wb);push(S,a,ax,ay,az,nx*l,ny*l,nz*l,1);push(S,b,bx,by,bz,nx*l,ny*l,nz*l,-1)}}
 // floor at S.ground, walls at +-S.walls
 let o9=0;function touch(S,h){const X=S.X,Q=S.Q,J=S.J,W=S.walls,M=S.man;for(let n=0;n<S.pts.length;n++){const c=S.pts[n],i=c.i,l=c.l;rot(Q,i,l[0],l[1],l[2],T,20);S.free[n]=0;
   for(let w=0;w<4;w++){let nx=0,ny=0,nz=0,dep=0;if(w<3&&w>0&&!W)continue;if(w===3&&!M)break;const px=X[i*3]+T[20],py=X[i*3+1]+T[21],pz=X[i*3+2]+T[22];if(w===0){ny=1;dep=S.ground+c.r-py}else if(w===3){/* the other fighter: an upright pillar that limbs slide round */const dx=px-M[0],dz=pz-M[2],d=Math.sqrt(dx*dx+dz*dz);if(py<M[1]||py>M[3]||d<1e-4)continue;const e=M[4]+c.r*.7-d;if(e<=0)continue;nx=dx/d;nz=dz/d;dep=e}else if(w===1){const e=Math.abs(px)+c.r-W[0];if(e<=0)continue;nx=px>0?-1:1;dep=e}else{const e=Math.abs(pz)+c.r-W[1];if(e<=0)continue;nz=pz>0?-1:1;dep=e}
    if(dep<=0)continue;/* out again no faster than it came in, plus a gentle push */{const o=n*3,in_=-((px-S.pp[o])*nx+(py-S.pp[o+1])*ny+(pz-S.pp[o+2])*nz);dep=Math.min(dep,2.6*h+(in_>0?in_:0))}const rx=T[20]-nx*c.r,ry=T[21]-ny*c.r,rz=T[22]-nz*c.r,cx=ry*nz-rz*ny,cy=rz*nx-rx*nz,cz=rx*ny-ry*nx,wn=S.im[i]+gm(J,i,cx,cy,cz),L=dep/wn;push(S,i,rx,ry,rz,nx*L,ny*L,nz*L,1);if(w<3)S.touch[i]=1;if(w===0){S.free[n]=L;if(o9)S.wall=-1}else if(w<3&&S.wall>=0)S.wall=1;
    // grip: undo the sideways slip of this step as far as the pressure allows
    rot(Q,i,l[0],l[1],l[2],T,20);const o=n*3;let sx=X[i*3]+T[20]-S.pp[o],sy=X[i*3+1]+T[21]-S.pp[o+1],sz=X[i*3+2]+T[22]-S.pp[o+2];const d=sx*nx+sy*ny+sz*nz;sx-=d*nx;sy-=d*ny;sz-=d*nz;const s=Math.sqrt(sx*sx+sy*sy+sz*sz);if(s<1e-8)continue;sx/=s;sy/=s;sz/=s;const wt=S.im[i]+gm(J,i,ry*sz-rz*sy,rz*sx-rx*sz,rx*sy-ry*sx),F=Math.min(s/wt,c.mu*L*(w?.12:1));push(S,i,rx,ry,rz,sx*F,sy*F,sz*F,-1);rot(Q,i,l[0],l[1],l[2],T,20)}}}
 // limbs do not pass through the body or each other: [part, part, radius together]
 const SEG=[[8,11,.15],[9,12,.11],[5,0,.17],[7,0,.17],[5,1,.17],[7,1,.17],[5,2,.19],[7,2,.19],[4,2,.17],[6,2,.17],[9,11,.12],[12,8,.12],[5,7,.09],[5,3,.15],[7,3,.15]];
 function seg(S,i,o,k){const z=S.z,Y=i===5||i===7?Math.hypot(...z.off[18])+.08:i===4||i===6?Math.hypot(...z.off[8]):i===8||i===11?Math.hypot(...z.off[13]):i===9||i===12?Math.hypot(...z.off[14]):0,c=S.com[i];let a,b;if(Y){const s=i===4||i===6?.55:.1;a=[0,-Y*s,0];b=[0,-Y,0]}else if(i===0){a=[0,-.04,0];b=[0,.10,0]}else if(i===1){a=[0,.0,0];b=[0,.28,0]}else if(i===2){a=[0,.02,0];b=[0,z.off[4][1]*.72,0]}else{a=[0,.02,0];b=[0,.16,0]}rot(S.Q,i,a[0]-c[0],a[1]-c[1],a[2]-c[2],o,k);rot(S.Q,i,b[0]-c[0],b[1]-c[1],b[2]-c[2],o,k+3)}
 function apart(S){const X=S.X,k=S.z.k||1;for(const [a,b,R] of SEG){const r=R*k;const dx=X[a*3]-X[b*3],dy=X[a*3+1]-X[b*3+1],dz=X[a*3+2]-X[b*3+2];if(dx*dx+dy*dy+dz*dz>.36)continue;seg(S,a,T,30);seg(S,b,T,36);
   const p=[X[a*3]+T[30],X[a*3+1]+T[31],X[a*3+2]+T[32]],u=[T[33]-T[30],T[34]-T[31],T[35]-T[32]],q=[X[b*3]+T[36],X[b*3+1]+T[37],X[b*3+2]+T[38]],v=[T[39]-T[36],T[40]-T[37],T[41]-T[38]],w=[p[0]-q[0],p[1]-q[1],p[2]-q[2]],A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w),de=A*C-B*B;let s=de>1e-8?cl((B*E-C*D)/de,0,1):.5,t=cl((B*s+E)/C,0,1);s=cl((B*t-D)/A,0,1);
   const n=[w[0]+u[0]*s-v[0]*t,w[1]+u[1]*s-v[1]*t,w[2]+u[2]*s-v[2]*t],d=Math.hypot(...n);if(d>=r||d<1e-5)continue;const nx=n[0]/d,ny=n[1]/d,nz=n[2]/d,ra=[T[30]+u[0]*s,T[31]+u[1]*s,T[32]+u[2]*s],rb=[T[36]+v[0]*t,T[37]+v[1]*t,T[38]+v[2]*t],wa=S.im[a]+gm(S.J,a,ra[1]*nz-ra[2]*ny,ra[2]*nx-ra[0]*nz,ra[0]*ny-ra[1]*nx),wb=S.im[b]+gm(S.J,b,rb[1]*nz-rb[2]*ny,rb[2]*nx-rb[0]*nz,rb[0]*ny-rb[1]*nx),L=(r-d)*.5/(wa+wb);push(S,a,ra[0],ra[1],ra[2],nx*L,ny*L,nz*L,1);push(S,b,rb[0],rb[1],rb[2],nx*L,ny*L,nz*L,-1)}}
 // muscle: every joint is pulled to its goal like a spring with its own speed (hz) and damping
 function muscle(S,h){const V=S.V,W=S.W,J=S.J,Q=S.Q;for(let b=1;b<NB;b++){const a=PAR[b],hz=S.hz[b],g=S.goal[b],w0=6.283*hz,k=w0*w0,c=2*S.zt*w0+S.loss,i=a*4,j=b*4,ax=Q[i],ay=Q[i+1],az=Q[i+2],aw=Q[i+3],gx=g[0],gy=g[1],gz=g[2],gw=g[3];
   // turn left to go, in the world: goal * now^-1
   const tx=aw*gx+ax*gw+ay*gz-az*gy,ty=aw*gy-ax*gz+ay*gw+az*gx,tz=aw*gz+ax*gy-ay*gx+az*gw,tw=aw*gw-ax*gx-ay*gy-az*gz,bx=-Q[j],by=-Q[j+1],bz=-Q[j+2],bw=Q[j+3];let ex=tw*bx+tx*bw+ty*bz-tz*by,ey=tw*by-tx*bz+ty*bw+tz*bx,ez=tw*bz+tx*by-ty*bx+tz*bw,ew=tw*bw-tx*bx-ty*by-tz*bz;if(ew<0){ex=-ex;ey=-ey;ez=-ez;ew=-ew}const n=Math.sqrt(ex*ex+ey*ey+ez*ez),f=n<1e-9?0:2*Math.atan2(n,ew)/n;ex*=f;ey*=f;ez*=f;
   const d=1+h*c+h*h*k,x=h*(k*ex-c*(W[b*3]-W[a*3]))/d,y=h*(k*ey-c*(W[b*3+1]-W[a*3+1]))/d,z=h*(k*ez-c*(W[b*3+2]-W[a*3+2]))/d,l=Math.sqrt(x*x+y*y+z*z);if(l<1e-9)continue;const nx=x/l,ny=y/l,nz=z/l,L=l/(gm(J,a,nx,ny,nz)+gm(J,b,nx,ny,nz));spin(S,a,-nx*L,-ny*L,-nz*L);spin(S,b,nx*L,ny*L,nz*L)}}
 function spin(S,i,lx,ly,lz){const J=S.J,j=i*6,W=S.W;W[i*3]+=J[j]*lx+J[j+1]*ly+J[j+2]*lz;W[i*3+1]+=J[j+1]*lx+J[j+3]*ly+J[j+4]*lz;W[i*3+2]+=J[j+2]*lx+J[j+4]*ly+J[j+5]*lz}
 function hitAt(S,i,rx,ry,rz,px,py,pz){const V=S.V,m=S.im[i];V[i*3]+=px*m;V[i*3+1]+=py*m;V[i*3+2]+=pz*m;spin(S,i,ry*pz-rz*py,rz*px-rx*pz,rx*py-ry*px)}
 // a whole-body turn: changes the spin of everything about the middle, leaves the pose alone
 function whirl(S,w){const c=mid(S),X=S.X,V=S.V,W=S.W;for(let i=0;i<NB;i++){const x=X[i*3]-c[0],y=X[i*3+1]-c[1],z=X[i*3+2]-c[2];V[i*3]+=w[1]*z-w[2]*y;V[i*3+1]+=w[2]*x-w[0]*z;V[i*3+2]+=w[0]*y-w[1]*x;W[i*3]+=w[0];W[i*3+1]+=w[1];W[i*3+2]+=w[2]}}
 // how fast the whole body turns: momentum over inertia
 function turning(S){const c=mid(S),v=drift(S);let lx=0,ly=0,lz=0,a=0,b=0,d=0,e=0,f=0,g=0;inert(S);for(let i=0;i<NB;i++){const m=1/S.im[i],x=S.X[i*3]-c[0],y=S.X[i*3+1]-c[1],z=S.X[i*3+2]-c[2],vx=S.V[i*3]-v[0],vy=S.V[i*3+1]-v[1],vz=S.V[i*3+2]-v[2];lx+=m*(y*vz-z*vy);ly+=m*(z*vx-x*vz);lz+=m*(x*vy-y*vx);const q=quat(S,i),l=qrot(qinv(q),[S.W[i*3],S.W[i*3+1],S.W[i*3+2]]),I=[l[0]/S.I[i*3],l[1]/S.I[i*3+1],l[2]/S.I[i*3+2]],s=qrot(q,I);lx+=s[0];ly+=s[1];lz+=s[2];const R=[[1,0,0],[0,1,0],[0,0,1]].map(u=>qrot(qinv(q),u)),K=(p,r)=>R[p][0]*R[r][0]/S.I[i*3]+R[p][1]*R[r][1]/S.I[i*3+1]+R[p][2]*R[r][2]/S.I[i*3+2];a+=m*(y*y+z*z)+K(0,0);b+=m*(x*x+z*z)+K(1,1);d+=m*(x*x+y*y)+K(2,2);e+=-m*x*y+K(0,1);f+=-m*x*z+K(0,2);g+=-m*y*z+K(1,2)}
  const A=b*d-g*g,B=f*g-e*d,C=e*g-b*f,det=a*A+e*B+f*C;return [(A*lx+B*ly+C*lz)/det,(B*lx+(a*d-f*f)*ly+(e*f-a*g)*lz)/det,(C*lx+(e*f-a*g)*ly+(a*b-e*e)*lz)/det]}
 // one frame. path: where the middle of the body should be at the end of it, or null on the floor
 // o: {g: pull of the earth, path:[x,y,z]|null, pv:[vx,vy,vz], soft: how hard the path holds sideways on the floor, wind: drag on arms and legs, loss: stiffness of the joints against turning}
 function step(S,dt,o){const n=Math.max(4,Math.min(14,Math.ceil(dt*600))),h=dt/n,X=S.X,V=S.V,W=S.W,Q=S.Q,c=[0,0,0],v=[0,0,0];S.loss=o.loss??1.5;const from=mid(S);S.touch.fill(0);S.wall=0;o9=o.give?1:0;S.hits=S.hits||[];S.hits.length=0;
  for(let s=0;s<n;s++){
   for(let i=0;i<NB;i++){const k=i*3;V[k+1]-=o.g*h;let sp=Math.hypot(W[k],W[k+1],W[k+2]);if(sp>32){sp=32/sp;W[k]*=sp;W[k+1]*=sp;W[k+2]*=sp}}
   if(o.wind){/* light parts trail behind the flight */for(const i of [3,5,7,9,10,12,13,4,6]){const k=i*3,w=o.wind*(i===3||i===4||i===6?.35:1)*h;V[k]-=V[k]*w;V[k+1]-=V[k+1]*w;V[k+2]-=V[k+2]*w}}
   inert(S);muscle(S,h);S.XP.set(X);S.QP.set(Q);
   for(let m=0;m<S.pts.length;m++){const p=S.pts[m],i=p.i;rot(Q,i,p.l[0],p.l[1],p.l[2],T,20);S.pp[m*3]=X[i*3]+T[20];S.pp[m*3+1]=X[i*3+1]+T[21];S.pp[m*3+2]=X[i*3+2]+T[22];S.vn[m]=V[i*3+1]+W[i*3+2]*T[20]-W[i*3]*T[22]}
   for(let i=0;i<NB;i++){const k=i*3;X[k]+=V[k]*h;X[k+1]+=V[k+1]*h;X[k+2]+=V[k+2]*h;turn(S,i,W[k]*h,W[k+1]*h,W[k+2]*h)}
   inert(S);joints(S);for(let b=1;b<NB;b++)limits(S,b);if(s%2===0)apart(S);touch(S,h);joints(S);
   for(let i=0;i<NB;i++){const k=i*3,a=i*4;V[k]=(X[k]-S.XP[k])/h;V[k+1]=(X[k+1]-S.XP[k+1])/h;V[k+2]=(X[k+2]-S.XP[k+2])/h;const ax=-S.QP[a],ay=-S.QP[a+1],az=-S.QP[a+2],aw=S.QP[a+3],bx=Q[a],by=Q[a+1],bz=Q[a+2],bw=Q[a+3];let qx=bw*ax+bx*aw+by*az-bz*ay,qy=bw*ay-bx*az+by*aw+bz*ax,qz=bw*az+bx*ay-by*ax+bz*aw,qw=bw*aw-bx*ax-by*ay-bz*az;const g=(qw<0?-2:2)/h;W[k]=qx*g;W[k+1]=qy*g;W[k+2]=qz*g}
   // bounce
   inert(S);for(let m=0;m<S.pts.length;m++)if(S.free[m]>0&&S.vn[m]<-1.1){const p=S.pts[m],i=p.i;rot(Q,i,p.l[0],p.l[1],p.l[2],T,20);const rx=T[20],ry=T[21]-p.r,rz=T[22],vn=V[i*3+1]+W[i*3+2]*rx-W[i*3]*rz,want=-p.e*S.vn[m];if(S.vn[m]<-2)S.hits.push([i,-S.vn[m],X[i*3]+rx,X[i*3+2]+rz]);if(vn<want){const wn=S.im[i]+gm(S.J,i,-rz,0,rx),L=Math.min((want-vn)/wn,18);hitAt(S,i,rx,ry,rz,0,L,0)}}
   // the fight decides where the body goes, the body decides how
   if(o.path){mid(S,c);drift(S,v);const u=(s+1)/n,k=o.hold??.35;for(let d=0;d<3;d++){if(d===1&&S.wall<0)continue;const e=(from[d]+(o.path[d]-from[d])*u-c[d]),dv=o.pv[d]-v[d];for(let i=0;i<NB;i++){X[i*3+d]+=e*k;V[i*3+d]+=dv}}}
   else if(o.at){mid(S,c);drift(S,v);for(const d of [0,2]){const t=o.pv[d]+cl((o.at[d]-c[d])*5,-3,3),dv=(t-v[d])*Math.min(1,(o.soft??9)*h);for(let i=0;i<NB;i++)V[i*3+d]+=dv}}}
  S.time+=dt}
 // where a push lands: the part nearest to the spot, then the whole chain feels it through the joints
 function strike(S,p,J,share=.35){let b=0,best=9;for(let i=0;i<NB;i++){const d=Math.hypot(S.X[i*3]-p[0],S.X[i*3+1]-p[1],S.X[i*3+2]-p[2])-(i===2?.10:i===0||i===1?.06:0);if(d<best){best=d;b=i}}inert(S);const m=1/S.im[b],r=[cl(p[0]-S.X[b*3],-.2,.2),cl(p[1]-S.X[b*3+1],-.2,.2),cl(p[2]-S.X[b*3+2],-.2,.2)];hitAt(S,b,r[0],r[1],r[2],J[0]*m,J[1]*m,J[2]*m);
  for(let i=0;i<NB;i++)if(i!==b){const k=share*((PAR[i]===b||PAR[b]===i)?1.3:.5);S.V[i*3]+=J[0]*k;S.V[i*3+1]+=J[1]*k;S.V[i*3+2]+=J[2]*k}return b}
 // back to the skeleton: world turns of the 20 bones and the pelvis
 function read(S,G,p0){const q=i=>quat(S,i),half=(a,b,k)=>{const d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=d<0?-1:1,r=a.map((v,i)=>v*(1-k)+b[i]*k*s),l=Math.hypot(...r);return r.map(v=>v/l)};
  const put=(b,v)=>{const g=G[b];g.x=v[0];g.y=v[1];g.z=v[2];g.w=v[3]};const a=q(0),b=q(1),c=q(2),h=q(3);put(0,a);put(1,b);put(2,half(b,c,.5));put(3,c);put(4,half(c,h,.5));put(5,h);put(6,qmul(c,S.clav[0]));put(9,qmul(c,S.clav[1]));put(7,q(4));put(8,q(5));put(10,q(6));put(11,q(7));put(12,q(8));put(13,q(9));put(14,q(10));put(15,q(11));put(16,q(12));put(17,q(13));
  const r=qrot(a,S.com[0]);p0.x=S.X[0]-r[0];p0.y=S.X[1]-r[1];p0.z=S.X[2]-r[2]}
 return {make,set,speed,step,strike,whirl,turning,read,mid,drift,quat,place,eul,qmul,qinv,qrot,qlog,qexp,cross,dot,nrm,BONE,PAR,NB}
})();
