// Study 74 • Only what the camera can see. Rings of scenery are sorted by direction, so one draw covers the visible arc;
// fans behind the camera are skipped before they are posed.
var view74=(()=>{
 const F=new It.Frustum(),M=new It.Matrix4(),S=new It.Sphere(),v=new It.Vector3();
 const look=c=>F.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));
 function arc(m,N=24){
  const g=m.geometry,p=g.attributes.position,ix=g.index?.array,nt=(ix?ix.length:p.count)/3;if(nt<7000||m.isInstancedMesh||m.isSkinnedMesh||Array.isArray(m.material)||m.userData.arc74)return m;
  m.updateWorldMatrix(true,false);const w=m.matrixWorld,sec=new Uint8Array(nt),n=new Uint32Array(N+1),box=Array.from({length:N},()=>new It.Box3());
  for(let t=0;t<nt;t++){let x=0,z=0;for(let k=0;k<3;k++){v.fromBufferAttribute(p,ix?ix[3*t+k]:3*t+k).applyMatrix4(w);x+=v.x;z+=v.z}const s=sec[t]=Math.min(N-1,(Math.atan2(z,x)/6.2831853+.5)*N|0);n[s+1]++;for(let k=0;k<3;k++)box[s].expandByPoint(v.fromBufferAttribute(p,ix?ix[3*t+k]:3*t+k).applyMatrix4(w))}
  for(let s=0;s<N;s++)n[s+1]+=n[s];const at=n.slice(),I=new(p.count>65535?Uint32Array:Uint16Array)(nt*6);
  for(let t=0;t<nt;t++){const o=3*at[sec[t]]++;for(let k=0;k<3;k++)I[o+k]=I[o+k+3*nt]=ix?ix[3*t+k]:3*t+k}
  const ball=box.map(b=>{const s=new It.Sphere();if(b.isEmpty()){s.radius=-1;return s}b.getBoundingSphere(s);s.radius+=.8;return s}),old=m.onBeforeRender;
  g.setIndex(new It.BufferAttribute(I,1));m.userData.arc74=true;m.frustumCulled=false;
  m.onBeforeRender=function(r,sc,c,...a){look(c);let gap=0,best=-1,end=0;for(let i=0;i<2*N;i++){const b=ball[i%N];if(b.radius<0||!F.intersectsSphere(b)){if(++gap>best){best=gap;end=i}}else gap=0}
   if(best>=N)g.setDrawRange(0,0);else if(best<1)g.setDrawRange(0,3*nt);else{const s=(end+1)%N,k=N-Math.min(N,best),e=s+k;g.setDrawRange(3*n[s],3*((e<=N?n[e]:nt+n[e-N])-n[s]))}
   old?.call(this,r,sc,c,...a)};return m}
 const tidy=root=>{root.traverse(m=>{if(m.isMesh)arc(m)});return root};
 // Nobody in the crowd stands between the camera and a fighter. On an upright phone the camera is far back, often behind the first row.
 let cam=null,sight=[];const from=c=>{cam=c;sight=[];if(c){c.updateMatrixWorld();look(c);const p=c.position;if(ve!=='menu')for(const t of Ht){const x=t.x-p.x,z=t.z-p.z,n=Math.hypot(x,z);if(n>1)sight.push([p.x,p.z,x/n,z/n,n])}}};
 const inWay=f=>{for(const[px,pz,dx,dz,n]of sight){const x=f.x-px,z=f.z-pz,k=x*dx+z*dz;if(k>-.6&&k<n+.35&&(cam.aspect<1||Math.abs(x*dz-z*dx)<1.25))return true}return false};
 const fan=f=>{if(!cam)return true;S.center.set(f.x,f.y+1,f.z);S.radius=2.4;return F.intersectsSphere(S)&&!inWay(f)};
 // colours of the crowd, by part, so a skipped fan does not shift its neighbours' clothes
 const dye=new Map(),col=new It.Color();function paint(l,p,hex,k){const key=hex*8+(k===1?0:k<.6?1:2);let c=dye.get(key);if(!c){col.setHex(hex).multiplyScalar(k);dye.set(key,c=[col.r,col.g,col.b])}if(!l.instanceColor)l.setColorAt(p,col.setRGB(1,1,1));const a=l.instanceColor.array;a[3*p]=c[0];a[3*p+1]=c[1];a[3*p+2]=c[2]}
 const sent=(l,p)=>{const m=l.instanceMatrix,c=l.instanceColor;m.clearUpdateRanges();m.addUpdateRange(0,p*16);c.clearUpdateRanges();c.addUpdateRange(0,p*3);c.needsUpdate=true};
 return{arc,tidy,from,fan,paint,sent}
})();
