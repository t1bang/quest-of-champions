// two.c : give every vertex one of two marks so that no cloth triangle has three alike. The card can then tell a triangle from its turned-over twin by the mark on its last corner.
#include <stdlib.h>
#include <string.h>
static unsigned long long S=88172645463325252ULL; static unsigned rnd(void){S^=S<<13;S^=S>>7;S^=S<<17;return (unsigned)(S>>11);}
int two(int n,int m,const int*T,unsigned char*f,long iters){
  int*st=calloc(n+1,4),*ad=malloc(12L*m),*q=malloc(4L*m),*at=malloc(4L*m); int nq=0; S=88172645463325252ULL;
  for(int i=0;i<3*m;i++)st[T[i]+1]++; for(int i=0;i<n;i++)st[i+1]+=st[i]; int*c=malloc(4L*n); memcpy(c,st,4L*n); for(int i=0;i<3*m;i++)ad[c[T[i]]++]=i/3; free(c);
  for(int i=0;i<n;i++)f[i]=rnd()&1;
#define MONO(t) (f[T[3*(t)]]==f[T[3*(t)+1]]&&f[T[3*(t)+1]]==f[T[3*(t)+2]])
  for(int t=0;t<m;t++){at[t]=-1; if(MONO(t)){at[t]=nq;q[nq++]=t;}}
  while(nq&&iters-->0){int t=q[rnd()%nq],bv=T[3*t],bs=1<<30; for(int k=0;k<3;k++){int v=T[3*t+k],s=0; for(int j=st[v];j<st[v+1];j++){int u=ad[j],o=0,e=0; for(int z=0;z<3;z++)if(T[3*u+z]!=v){o++;e+=f[T[3*u+z]]!=f[v];} if(o==2&&e==2)s++;} s=s*8+(rnd()&7); if(rnd()%50==0)s=0; if(s<bs){bs=s;bv=v;}}
    f[bv]^=1; for(int j=st[bv];j<st[bv+1];j++){int u=ad[j],mo=MONO(u); if(mo&&at[u]<0){at[u]=nq;q[nq++]=u;} else if(!mo&&at[u]>=0){int l=q[--nq]; q[at[u]]=l; at[l]=at[u]; at[u]=-1;}}}
  free(st);free(ad);free(q);free(at); return nq;}
