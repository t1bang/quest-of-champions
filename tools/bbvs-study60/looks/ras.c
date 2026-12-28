// ras.c : small orthographic z-buffer. x,y in pixels, z larger = nearer. writes nearest face id and depth
#include <math.h>
#include <string.h>
void raster(const float*p,const int*f,int nf,int W,int H,float*zb,int*id){
 for(int i=0;i<W*H;i++){zb[i]=-1e30f;id[i]=-1;}
 for(int t=0;t<nf;t++){
  const float*a=p+3*f[3*t],*b=p+3*f[3*t+1],*c=p+3*f[3*t+2];
  float ar=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); if(fabsf(ar)<1e-9f)continue; float ia=1.f/ar;
  float x0=fminf(a[0],fminf(b[0],c[0])),x1=fmaxf(a[0],fmaxf(b[0],c[0])),y0=fminf(a[1],fminf(b[1],c[1])),y1=fmaxf(a[1],fmaxf(b[1],c[1]));
  int ix0=(int)ceilf(x0-.5f),ix1=(int)floorf(x1-.5f),iy0=(int)ceilf(y0-.5f),iy1=(int)floorf(y1-.5f);
  if(ix0<0)ix0=0; if(iy0<0)iy0=0; if(ix1>W-1)ix1=W-1; if(iy1>H-1)iy1=H-1;
  for(int y=iy0;y<=iy1;y++)for(int x=ix0;x<=ix1;x++){
   float px=x+.5f,py=y+.5f; float w1=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))*ia,w2=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))*ia,w0=1.f-w1-w2;
   if(w0<-1e-5f||w1<-1e-5f||w2<-1e-5f)continue; float z=w0*a[2]+w1*b[2]+w2*c[2]; int k=y*W+x; if(z>zb[k]){zb[k]=z;id[k]=t;}
  }
 }
}
// push-pull free diffusion fill: masked average until every texel has a value
void spread(float*v,unsigned char*m,int W,int H,int C,int it){
 static const int dx[8]={1,-1,0,0,1,1,-1,-1},dy[8]={0,0,1,-1,1,-1,1,-1};
 for(int n=0;n<it;n++){int ch=0;
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){int k=y*W+x;if(m[k])continue;float s[8]={0};int c=0;for(int d=0;d<8;d++){int X=x+dx[d],Y=y+dy[d];if(X<0||Y<0||X>=W||Y>=H)continue;int q=Y*W+X;if(m[q]==1){c++;for(int j=0;j<C;j++)s[j]+=v[q*C+j];}}
   if(c){for(int j=0;j<C;j++)v[k*C+j]=s[j]/c;m[k]=2;ch=1;}}
  for(int i=0;i<W*H;i++)if(m[i]==2)m[i]=1; if(!ch)break;}
}
// inside test on a grid: crossings along z, sorted, even-odd
#include <stdlib.h>
static int cmpf(const void*a,const void*b){float x=*(const float*)a,y=*(const float*)b;return (x>y)-(x<y);}
void solid(const float*p,const int*f,int nf,int nx,int ny,int nz,unsigned char*o){
 int*cnt=calloc(nx*ny,sizeof(int));float*z=malloc(sizeof(float)*nx*ny*48);
 for(int t=0;t<nf;t++){const float*a=p+3*f[3*t],*b=p+3*f[3*t+1],*c=p+3*f[3*t+2];float ar=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(fabsf(ar)<1e-12f)continue;float ia=1.f/ar;
  int x0=(int)ceilf(fminf(a[0],fminf(b[0],c[0]))),x1=(int)floorf(fmaxf(a[0],fmaxf(b[0],c[0]))),y0=(int)ceilf(fminf(a[1],fminf(b[1],c[1]))),y1=(int)floorf(fmaxf(a[1],fmaxf(b[1],c[1])));
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>nx-1)x1=nx-1;if(y1>ny-1)y1=ny-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.0137f,py=y+.0071f;float w1=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))*ia,w2=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))*ia,w0=1-w1-w2;if(w0<0||w1<0||w2<0)continue;int k=y*nx+x;if(cnt[k]<48)z[k*48+cnt[k]++]=w0*a[2]+w1*b[2]+w2*c[2];}}
 for(int k=0;k<nx*ny;k++){int n=cnt[k];if(n<2)continue;qsort(z+k*48,n,sizeof(float),cmpf);for(int i=0;i+1<n;i+=2){int a=(int)ceilf(z[k*48+i]),b=(int)floorf(z[k*48+i+1]);if(a<0)a=0;if(b>nz-1)b=nz-1;for(int q=a;q<=b;q++)o[(size_t)k*nz+q]=1;}}
 free(cnt);free(z);
}
