// ---- Study 70. Arms. No elbow folds flatter than a real arm of that size, so the forearm and fist stay in view. ----
var arm70=(()=>{
 const V=()=>new It.Vector3(),a=V(),b=V(),c=V(),u=V(),v=V(),q=new It.Quaternion(),X=new It.Vector3(1,0,0),cl=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
 const least=f=>cl(50+44*((f.profile.build||1)-1),46,62)*Math.PI/180;
 function step(f){if(!f.root.visible||!f.skinMesh||YA)return;const lim=least(f);
  for(const s of 'LR'){const S=land66.bone(f,'Shoulder'+s),F=land66.bone(f,'Forearm'+s),H=land66.bone(f,'Hand'+s);if(!S||!F||!H)continue;
   S.getWorldPosition(a);F.getWorldPosition(b);H.getWorldPosition(c);u.subVectors(a,b).normalize();v.subVectors(c,b).normalize();const now=Math.acos(cl(u.dot(v),-1,1)),room=lim+.30;if(now>=room)continue;
   // ease into the limit: lim+17deg is left alone, 0deg comes out at the limit
   const want=lim+(room-lim)*Math.pow(now/room,1.6),d=F.quaternion.w<0?-1:1;let n=Math.hypot(F.quaternion.x,F.quaternion.y,F.quaternion.z);if(n<1e-3)continue;
   u.set(F.quaternion.x*d/n,F.quaternion.y*d/n,F.quaternion.z*d/n);if(u.x<-.6)q.setFromAxisAngle(u.negate(),-want-now);else q.setFromAxisAngle(u,now-want);F.quaternion.premultiply(q);F.updateMatrixWorld(true)}}
 return {step,least}
})();
