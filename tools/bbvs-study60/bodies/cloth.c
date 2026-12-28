// cloth.c : body distance field + XPBD cloth. gcc -O3 -march=native -ffast-math -shared -fPIC -fopenmp
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef float f;
static inline f dot(const f*a,const f*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
// closest point on triangle, returns feature code: 0 face,1-3 vert a/b/c, 4 ab 5 bc 6 ca
static int cpt(const f*p,const f*a,const f*b,const f*c,f*q,f*bc){
 f ab[3],ac[3],ap[3];for(int k=0;k<3;k++){ab[k]=b[k]-a[k];ac[k]=c[k]-a[k];ap[k]=p[k]-a[k];}
 f d1=dot(ab,ap),d2=dot(ac,ap);if(d1<=0&&d2<=0){memcpy(q,a,12);bc[0]=1;bc[1]=bc[2]=0;return 1;}
 f bp[3];for(int k=0;k<3;k++)bp[k]=p[k]-b[k];f d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3){memcpy(q,b,12);bc[1]=1;bc[0]=bc[2]=0;return 2;}
 f vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0){f v=d1/(d1-d3);for(int k=0;k<3;k++)q[k]=a[k]+v*ab[k];bc[0]=1-v;bc[1]=v;bc[2]=0;return 4;}
 f cp[3];for(int k=0;k<3;k++)cp[k]=p[k]-c[k];f d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6){memcpy(q,c,12);bc[2]=1;bc[0]=bc[1]=0;return 3;}
 f vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0){f w=d2/(d2-d6);for(int k=0;k<3;k++)q[k]=a[k]+w*ac[k];bc[0]=1-w;bc[1]=0;bc[2]=w;return 6;}
 f va=d3*d6-d5*d4;if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0){f w=(d4-d3)/((d4-d3)+(d5-d6));for(int k=0;k<3;k++)q[k]=b[k]+w*(c[k]-b[k]);bc[0]=0;bc[1]=1-w;bc[2]=w;return 5;}
 f den=1/(va+vb+vc),v=vb*den,w=vc*den;for(int k=0;k<3;k++)q[k]=a[k]+ab[k]*v+ac[k]*w;bc[0]=1-v-w;bc[1]=v;bc[2]=w;return 0;}
// signed distance grid (positive outside). N = vertex normals (angle weighted)
void sdf(const f*V,const f*N,int nv,const int*T,int nt,const f*org,f h,const int*D,f band,f*phi){
 long n=(long)D[0]*D[1]*D[2];f big=1e9;f*best=malloc(n*4);for(long i=0;i<n;i++){best[i]=big;phi[i]=band;}
 int r=(int)ceil(band/h);
 for(int t=0;t<nt;t++){const int*q=T+3*t;const f*a=V+3*q[0],*b=V+3*q[1],*c=V+3*q[2];f fn[3],e1[3],e2[3];for(int k=0;k<3;k++){e1[k]=b[k]-a[k];e2[k]=c[k]-a[k];}fn[0]=e1[1]*e2[2]-e1[2]*e2[1];fn[1]=e1[2]*e2[0]-e1[0]*e2[2];fn[2]=e1[0]*e2[1]-e1[1]*e2[0];f l=sqrtf(dot(fn,fn));if(l<1e-12)continue;for(int k=0;k<3;k++)fn[k]/=l;
  int lo[3],hi[3];for(int k=0;k<3;k++){f mn=fminf(a[k],fminf(b[k],c[k]))-band,mx=fmaxf(a[k],fmaxf(b[k],c[k]))+band;lo[k]=(int)floorf((mn-org[k])/h);hi[k]=(int)ceilf((mx-org[k])/h);if(lo[k]<0)lo[k]=0;if(hi[k]>D[k]-1)hi[k]=D[k]-1;}
  for(int z=lo[2];z<=hi[2];z++)for(int y=lo[1];y<=hi[1];y++)for(int x=lo[0];x<=hi[0];x++){f p[3]={org[0]+x*h,org[1]+y*h,org[2]+z*h};f pa[3]={p[0]-a[0],p[1]-a[1],p[2]-a[2]};f pd=fabsf(dot(pa,fn));long i=((long)z*D[1]+y)*D[0]+x;if(pd>band||pd>=best[i])continue;f cq[3],bc[3];cpt(p,a,b,c,cq,bc);f d[3]={p[0]-cq[0],p[1]-cq[1],p[2]-cq[2]};f m=sqrtf(dot(d,d));if(m<best[i]-1e-6f){best[i]=m;f nn[3];for(int k=0;k<3;k++)nn[k]=bc[0]*N[3*q[0]+k]+bc[1]*N[3*q[1]+k]+bc[2]*N[3*q[2]+k];f s=dot(d,nn);phi[i]=(s<0?-1:1)*fminf(m,band);}}}
 // flood outside from the corner; untouched & unreachable = deep inside
 unsigned char*vis=calloc(n,1);long*st=malloc(n*8);long sp=0;st[sp++]=0;vis[0]=1;while(sp){long i=st[--sp];int x=i%D[0],y=(i/D[0])%D[1],z=i/((long)D[0]*D[1]);const int dx[6]={1,-1,0,0,0,0},dy[6]={0,0,1,-1,0,0},dz[6]={0,0,0,0,1,-1};for(int k=0;k<6;k++){int X=x+dx[k],Y=y+dy[k],Z=z+dz[k];if(X<0||Y<0||Z<0||X>=D[0]||Y>=D[1]||Z>=D[2])continue;long j=((long)Z*D[1]+Y)*D[0]+X;if(vis[j]||best[j]<big)continue;vis[j]=1;st[sp++]=j;}}
 for(long i=0;i<n;i++)if(best[i]>=big&&!vis[i])phi[i]=-band;
 free(best);free(vis);free(st);}
static inline f samp(const f*phi,const f*org,f h,const int*D,const f*p,f*g){
 f x=(p[0]-org[0])/h,y=(p[1]-org[1])/h,z=(p[2]-org[2])/h;int i=(int)x,j=(int)y,k=(int)z;if(x<0||y<0||z<0||i>=D[0]-1||j>=D[1]-1||k>=D[2]-1){g[0]=g[1]=g[2]=0;return 1;}
 f u=x-i,v=y-j,w=z-k;long b=((long)k*D[1]+j)*D[0]+i,sy=D[0],sz=(long)D[0]*D[1];
 f a0=phi[b],a1=phi[b+1],b0=phi[b+sy],b1=phi[b+sy+1],c0=phi[b+sz],c1=phi[b+sz+1],d0=phi[b+sz+sy],d1=phi[b+sz+sy+1];
 f x00=a0+(a1-a0)*u,x10=b0+(b1-b0)*u,x01=c0+(c1-c0)*u,x11=d0+(d1-d0)*u;f y0=x00+(x10-x00)*v,y1=x01+(x11-x01)*v;
 g[2]=(y1-y0)/h;g[1]=((x10-x00)*(1-w)+(x11-x01)*w)/h;f gx0=(a1-a0)*(1-v)+(b1-b0)*v,gx1=(c1-c0)*(1-v)+(d1-d0)*v;g[0]=(gx0*(1-w)+gx1*w)/h;return y0+(y1-y0)*w;}
void sample(const f*phi,const f*org,f h,const int*D,const f*P,int n,f*out,f*G){for(int i=0;i<n;i++)out[i]=samp(phi,org,h,D,P+3*i,G+3*i);}
// XPBD. E: ne x 2, L rest, ac compliance (stretch only if tens[i]) ; pins: target + stiffness ; thick per vertex
void cloth(f*X,int n,const int*E,const f*L,const f*ac,const f*cmp,int ne,const f*pinT,const f*pinK,const f*thick,const f*phi,const f*org,f h,const int*D,f gx,f gy,f gz,int steps,int sub,f dt,f damp,f mu,const f*maxv,const f*mass){
 f*V=calloc(3*n,4),*P=malloc(12L*n);f hs=dt/sub;f ih2=1/(hs*hs);
 for(int s=0;s<steps;s++)for(int q=0;q<sub;q++){
  memcpy(P,X,12L*n);
  for(int i=0;i<n;i++){f*v=V+3*i;v[0]+=gx*hs;v[1]+=gy*hs;v[2]+=gz*hs;f l=sqrtf(dot(v,v));if(l>maxv[0]){f k=maxv[0]/l;v[0]*=k;v[1]*=k;v[2]*=k;}X[3*i]+=v[0]*hs;X[3*i+1]+=v[1]*hs;X[3*i+2]+=v[2]*hs;}
  for(int e=0;e<ne;e++){int a=E[2*e],b=E[2*e+1];f*A=X+3*a,*B=X+3*b;f d[3]={A[0]-B[0],A[1]-B[1],A[2]-B[2]};f l=sqrtf(dot(d,d));if(l<1e-9f)continue;f C=l-L[e];f al=(C<0?cmp[e]:ac[e]);if(al<0)continue;f wa=1/mass[a],wb=1/mass[b];f lam=-C/(wa+wb+al*ih2);f k=lam/l;for(int c=0;c<3;c++){A[c]+=wa*k*d[c];B[c]-=wb*k*d[c];}}
  for(int i=0;i<n;i++){f*x=X+3*i;if(pinK[i]>0)for(int c=0;c<3;c++)x[c]+=pinK[i]*(pinT[3*i+c]-x[c]);
   f g[3];f d=samp(phi,org,h,D,x,g);f pen=thick[i]-d;if(pen>0){f l=sqrtf(dot(g,g));if(l>1e-4f){for(int c=0;c<3;c++)g[c]/=l;if(pen>.012f)pen=.012f;for(int c=0;c<3;c++)x[c]+=pen*g[c];
     f mv[3];for(int c=0;c<3;c++)mv[c]=x[c]-P[3*i+c];f vn=dot(mv,g);f tn[3];for(int c=0;c<3;c++)tn[c]=mv[c]-vn*g[c];f tl=sqrtf(dot(tn,tn));f lim=mu*pen*1.0f+mu*.00002f;f k=tl<=lim?1:lim/tl;for(int c=0;c<3;c++)x[c]-=k*tn[c];}}
   f*v=V+3*i;for(int c=0;c<3;c++)v[c]=(x[c]-P[3*i+c])/hs*(1-damp);}}
 free(V);free(P);}
// nearest triangle (brute force in a uniform grid)
void nearest(const f*V,int nv,const int*T,int nt,const f*P,int np,f cell,f maxd,int*tri,f*bary,f*dist){
 f lo[3]={1e9,1e9,1e9},hi[3]={-1e9,-1e9,-1e9};for(int i=0;i<nv;i++)for(int k=0;k<3;k++){f v=V[3*i+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v;}int D[3];for(int k=0;k<3;k++)D[k]=(int)((hi[k]-lo[k])/cell)+1;long nc=(long)D[0]*D[1]*D[2];int*cnt=calloc(nc+1,4);
 for(int pass=0;pass<1;pass++){}
 #define CID(x,y,z) (((long)(z)*D[1]+(y))*D[0]+(x))
 int*bb=malloc(24L*nt);for(int t=0;t<nt;t++){for(int k=0;k<3;k++){f a=V[3*T[3*t]+k],b=V[3*T[3*t+1]+k],c=V[3*T[3*t+2]+k];bb[6*t+k]=(int)((fminf(a,fminf(b,c))-lo[k])/cell);bb[6*t+3+k]=(int)((fmaxf(a,fmaxf(b,c))-lo[k])/cell);if(bb[6*t+3+k]>=D[k])bb[6*t+3+k]=D[k]-1;}for(int z=bb[6*t+2];z<=bb[6*t+5];z++)for(int y=bb[6*t+1];y<=bb[6*t+4];y++)for(int x=bb[6*t];x<=bb[6*t+3];x++)cnt[CID(x,y,z)+1]++;}
 for(long i=0;i<nc;i++)cnt[i+1]+=cnt[i];int*lst=malloc(4L*cnt[nc]+4),*fill=calloc(nc,4);for(int t=0;t<nt;t++)for(int z=bb[6*t+2];z<=bb[6*t+5];z++)for(int y=bb[6*t+1];y<=bb[6*t+4];y++)for(int x=bb[6*t];x<=bb[6*t+3];x++){long c=CID(x,y,z);lst[cnt[c]+fill[c]++]=t;}
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<np;i++){const f*p=P+3*i;f best=maxd*maxd;tri[i]=-1;int c[3];for(int k=0;k<3;k++)c[k]=(int)floorf((p[k]-lo[k])/cell);int R=(int)ceilf(maxd/cell);for(int r=0;r<=R;r++){if(r>0&&(r-1)*cell>sqrtf(best))break;for(int z=c[2]-r;z<=c[2]+r;z++){if(z<0||z>=D[2])continue;for(int y=c[1]-r;y<=c[1]+r;y++){if(y<0||y>=D[1])continue;int edge=(abs(z-c[2])==r||abs(y-c[1])==r);for(int x=c[0]-r;x<=c[0]+r;x+=(edge||r==0)?1:2*r){if(x<0||x>=D[0])continue;long g=CID(x,y,z);for(int q=cnt[g];q<cnt[g+1];q++){int t=lst[q];f cq[3],b[3];cpt(p,V+3*T[3*t],V+3*T[3*t+1],V+3*T[3*t+2],cq,b);f d[3]={p[0]-cq[0],p[1]-cq[1],p[2]-cq[2]};f m=dot(d,d);if(m<best){best=m;tri[i]=t;memcpy(bary+3*i,b,12);}}}}}}dist[i]=sqrtf(best);}
 free(cnt);free(bb);free(lst);free(fill);}
