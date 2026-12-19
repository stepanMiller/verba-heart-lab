// VERBA | Coronary flight. Portable CPU perspective renderer, coordinates in lumen radii.
// Positive z is downstream. All meshes, illumination, scattering and camera are generated here.
#include <cstdio>
#include <vector>
#include <array>
#include <cstdint>
#include <cmath>
#include <algorithm>
#include <cstdlib>
#include <cstring>
#include <string>
#include <omp.h>
using namespace std;
using F=float;
const F pi=3.14159265359f,TAU=2*pi;
F sat(F x){return max(0.f,min(x,1.f));}
F sq(F x){return x*x;} F cube(F x){return x*x*x;}
F gauss(F x){return expf(-x*x);}
F mix(F a,F b,F k){return a+(b-a)*k;}
F sm(F a,F b,F x){x=sat((x-a)/(b-a));return x*x*(3-2*x);}
F rng(int x){uint32_t a=uint32_t(x)*50207u+47323u;a=(a^(a>>16))*0x7feb352du;a=(a^(a>>15))*0x846ca68bu;return float(a^(a>>16))*(1.f/4294967296.f);}
struct V{F x=0,y=0,z=0;
 V operator+(const V&b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(const V&b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(F k)const{return {x*k,y*k,z*k};}
 V operator*(const V&b)const{return {x*b.x,y*b.y,z*b.z};}
 V operator/(F k)const{return (*this)*(1/k);}
};
F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V unit(V p){return p/sqrtf(dot(p,p)+1e-10f);}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V mix(V a,V b,F k){return a+(b-a)*k;}
struct Vertex{V p,c;F u=0,v=0,b=0;};
struct Va {F x,y,w;V c;F u,v,b;};
const int M=2048;
struct Tex{float tint,nt,nb;};
Tex detail[M*M];F baseNoise[M*M];
F noise(F u,F v,int scale=32){
 u*=scale;v*=scale;int x=floorf(u),y=floorf(v);u-=x;v-=y;
 u=u*u*(3-2*u);v=v*v*(3-2*v);
 auto at=[&](int x,int y){return baseNoise[((y&(scale-1))*M+(x&(scale-1)))];};
 return mix(mix(at(x,y),at(x+1,y),u),mix(at(x,y+1),at(x+1,y+1),u),v);
}
void texture(){
 vector<F>height(M*M);
 for(int i=0;i<M*M;i++)baseNoise[i]=rng(i)-.5f;
 #pragma omp parallel for
 for(int j=0;j<M;j++)for(int i=0;i<M;i++){
   F x=i/F(M),z=j/F(M);
   F u=x+.009f*noise(x,z,8)+.004f*noise(x,z,16)+.0007f*noise(x,z,64);
   F v=z+.02f*noise(x,z,4)+.008f*noise(z,x,16)+.002f*noise(z,x,64);
   F fibre=noise(u*2,v,64)+.55f*noise(u*4,v,128)+.37f*noise(u*2,v,256);
   F cells=noise(u,v,512)+.67f*noise(x,z,1024)+.27f*noise(x,z,2048);
   F mottling=noise(u,v,8)+.72f*noise(u,v,16)+.52f*noise(u,v,32)+.27f*noise(u,v,64);
   F grain=noise(u,v,128)+.77f*noise(u,v,256);
   F filament=gauss(48*(noise(u,v,16)+.16f*noise(u,v,32)+.04f*noise(u,v,64)))*(.1f+sm(-.1f,.34f,noise(x,z,8)));
   F band=gauss(4*noise(u*2,v,64));
   height[j*M+i]=1.3f*mottling+.45f*fibre+.05f*band+.056f*cells+.13f*grain-.024f*filament;
   detail[j*M+i].tint=mottling*.76f+fibre*.16f+grain*.16f+cells*.15f+filament*.34f;
 }
 for(int j=0;j<M;j++)for(int i=0;i<M;i++){
   auto& d=detail[j*M+i];
   d.nt=height[j*M+((i+1)&(M-1))]-height[j*M+((i-1)&(M-1))];
   d.nb=height[((j+1)&(M-1))*M+i]-height[((j-1)&(M-1))*M+i];
 }
}
inline Tex texAt(F u,F v){
 int a=int(u+32768),b=int(v+32768);
 F x=(u+32768)-a,y=(v+32768)-b;
 int i=a&(M-1),i2=(a+1)&(M-1),j=(b&(M-1))*M,j2=((b+1)&(M-1))*M;
 const Tex &p=detail[j+i],&q=detail[j+i2],&r=detail[j2+i],&s=detail[j2+i2];
 #define SAMPLE(t) mix(mix(p.t,q.t,x),mix(r.t,s.t,x),y)
 return {SAMPLE(tint),SAMPLE(nt),SAMPLE(nb)};
 #undef SAMPLE
}
const F split=10.25f;
F forkD(F s){F q=s-split;return q<0?.805f*expf(q*.54f):.805f+q*.4347f+.003f*q*q;}
F forkR(F s){return .805f+.195f*sm(split,split-2.32f,s);}
V axis(F s){V q=s>0? V{.73f*(1-cosf(s*.685f))+.21f*(1-cosf(s*1.36f)),.28f*(cosf(s*1.01f)-1)-.026f*s,s}:V{0,0,s};return mix(q,V{.79f+.08f*(s-10)+.087f*sq(max(0.f,s-11.f)),-.64f+.035f*(s-10)+.064f*sq(max(0.f,s-11.4f)),s},sm(6.65f,10.3f,s));}
V center(F s,int side){return axis(s)+V{side*forkD(s),0,0};}
struct Frame{
 int W,H,N; F t,f,ss,d0,beat;V cam,R,U,D;
 vector<V> color;
 vector<F> depth;
 Frame(int w,int h,F time):W(w),H(h),N(w*h),t(time),color(N),depth(N,60.f){
   F t=min(20.f,time); // final hold fixes the optics, never the flow
   F q=t-10.56f;
   ss=q*(1.09f+.08f*max(0.f,-q))-.023f*sq(max(q,0.f))-.26f*sq(max(0.f,q-7.85f))+.09f*sq(max(0.f,q-8.55f))+.08f*sm(14.35f,19.8f,t);
   beat=.5f+.5f*cosf(TAU*(time-.38f));
   F a=sm(10.6f,5.5f,t),b=sm(6,11,t);
   cam=axis(ss)+V{-2.17f*a+.11f*sinf(t*.78f)*b,.96f*a+.08f*sinf(t*1.08f)*b,0};
   V look=axis(ss+2.5f)+V{.13f*cosf(.75f*t),.06f*cosf(t*.75f),0};
   look=mix(look,axis(ss+3.10f)+V{.10f,.0f,0},sm(15,19,t));
   F k=sm(7.6f,10.65f,t);
   D=unit(mix(unit(V{-.49f*a,-.24f*a,0}-cam),unit(look-cam),k));
   F roll=.158f*sinf(.56f*t-.17f);
   R=unit(cross(V{-sinf(roll),cosf(roll),0},D));U=cross(D,R);
   f=W*(.79f-.22f*sm(6.2f,11,t)-.02f*sm(15,19.9f,t));
   d0=mix(-ss+.4f,1.53f,sm(7.4f,10,t));d0+=.95f*sm(16,19.8,t);
   fill(color.begin(),color.end(),V{112,19,21});
 }
 Va project(Vertex a){
   V p=a.p-cam;F d=dot(p,D),w=1/max(d,.012f);
   return {W*.5f+dot(p,R)*w*f,H*.5f-dot(p,U)*w*f,d>0.014f?w:-1,a.c*w,a.u*w,a.v*w,a.b*w};
 }
 void tri(const Va&a,const Va&b,const Va&c,int mat){
   if(a.w<0||b.w<0||c.w<0)return;
   int xa=max(0,(int)ceilf(min({a.x,b.x,c.x}))),xb=min(W-1,(int)floorf(max({a.x,b.x,c.x})));
   int ya=max(0,(int)ceilf(min({a.y,b.y,c.y}))),yb=min(H-1,(int)floorf(max({a.y,b.y,c.y})));
   if(xa>xb||ya>yb)return;
   F dx1=b.x-a.x,dy1=b.y-a.y,dx2=c.x-a.x,dy2=c.y-a.y;
   F det=dx1*dy2-dy1*dx2;
   if(abs(det)<.0000001f)return;
   F id=1/det,lx=dy2*id,ly=-dx2*id,mx=-dy1*id,my=dx1*id;
   for(int j=ya;j<=yb;j++){
    F l=(xa-a.x)*lx+(j-a.y)*ly,m=(xa-a.x)*mx+(j-a.y)*my;
    for(int i=xa;i<=xb;i++,l+=lx,m+=mx){
     F n=1-l-m;if(l<-.00005f||m<-.00005f||n<-.00005f)continue;
     int idx=j*W+i;F z=1/(n*a.w+l*b.w+m*c.w);
     if(z>=depth[idx])continue;
     V col=(a.c*n+b.c*l+c.c*m)*z;F amp=(a.b*n+b.b*l+c.b*m)*z;
     if(mat<=1){
       F u=(n*a.u+l*b.u+m*c.u)*z,v=(n*a.v+l*b.v+m*c.v)*z;
       Tex T=texAt(u,v);
       F m0=(mat==1?.42f:1.f);
       F relief=(T.nt+T.nb)*m0;
       F tone=m0*T.tint;
       col=col+V{1,1.05f,1.03f}*((tone*18+relief*46)*(col.y*.0036f+.29f))+V{12,36,31}*(tone*.46f);
       F glitter=max(.0f,(.5f+relief*1.8f));
       F gl=amp*(.44f+glitter*glitter*glitter*.65f);
       col=col+V{.94f,1.f,.96f}*min(125.f,gl);
     }
     depth[idx]=z;color[idx]=col;
    }
   }
 }
 template <class P, class S> void mesh(int n,int m,int mat,P position,S shader){
   vector<V> verts((n+1)*(m+1));vector<Va> last(m+1),row(m+1);
   auto p=[&](int j,int i)->V&{return verts[j*(m+1)+i];};
   for(int j=0;j<=n;j++)for(int i=0;i<=m;i++)p(j,i)=position(F(j)/n,F(i)/m);
   for(int j=0;j<=n;j++){
    for(int i=0;i<=m;i++){
     V N=unit(cross(p(j,min(m,i+1))-p(j,max(0,i-1)),p(min(n,j+1),i)-p(max(0,j-1),i)));
     row[i]=project(shader(p(j,i),N,F(j)/n,F(i)/m));
     if(i&&j){tri(last[i-1],row[i-1],row[i],mat);tri(last[i-1],row[i],last[i],mat);}
    }swap(last,row);
   }
 }
 F pulse(F s){return .019f*cosf((t-.35f)*TAU-.33f*s)+.005f*cosf(2*TAU*(t-.31f)-.68f*s);}
 F wallRipple(F u,F s){
  return .018f*sinf(4*u+.7f*s)+.017f*sinf(7*u-.34f*s+.26f*sinf(1.1f*s))+.009f*cosf(11*u+1.12f*s)+.0055f*sinf(17*u-.24f*s)+.004f*sinf(28*u+.67f*s+.6f*sinf(2*s))+.002f*sinf(41*u+.62f*s)+.007f*sinf(3*u+2.23f*s);
 }
 Vertex wallLit(V p,V N,F u,F s){
   V E=unit(cam-p);if(dot(E,N)<0)N=N*-1;
   F dist=dot(p-cam,D),out=sm(.1f,-1.4f,s),near=sm(.24f,2.35f,ss+.6f);
   F scale=1+.2f*max(0.f,-s);
   V primary=unit(cam+R*(.32f*scale)+U*(.56f*scale)+D*(.55f*scale)-p);
   V specDir=unit(primary+E);
   F n=sat(dot(primary,N));
   F sideMix=clamp((p.x-axis(s).x)*2.f,-1.f,1.f);
   V axial=axis(max(.0f,s)+1.52f)+V{sideMix*forkD(s+1.52f)*sm(7.75f,11.f,s),0,0};
   V sDir=unit(axial-p);F side=sat(dot(N,sDir));
   F shiny=powf(sat(dot(N,specDir)),49.f);
   F shine2=powf(sat(dot(N,unit(E+sDir))),85.f);
   F shine3=powf(sat(dot(N,unit(E+unit(cam-R*.62f-U*.04f+D*1.5f-p)))),74.f);
   F shade=.5f+.22f*sinf(2.56f*s-3*u)+.16f*sinf(4.37f*s+2*u)+.14f*sinf(10*u-s)+.11f*sinf(20*u+2*s);
   F aperture=sm(-.12f,-1.85f,s);
   F rel=max(.0f,dist-max(0.f,-ss));
   F lum=.38f+.33f*sqrtf(n)+.22f*side+.21f*dot(N,U*-1)+.23f*shade+.14f*aperture;
   lum=lum*(1-.65f*sm(.3f,7.7f,rel))*(.78f+.22f*sm(-.25f,.1f,s)+.22f*sm(-.32f,-1.2f,s));
   lum+=.12f*gauss((s-.15f)*3.3f)+.11f*gauss((s+.5f)*3.6f)+.021f*beat;
   V dark{72,6,14},mid{188,58,55},light{253,179,151};
   V col=mix(mix(dark,mid,sm(.03f,.67f,lum)),light,sm(.57f,1.24f,lum));
   col=mix(col,V{255,220,187},.27f*aperture+.1f*shade*sm(.63f,1.2f,lum));
   col=mix(col,V{116,17,20},sm(3.2f,10.f,rel)*.82f);
   F caustic=sm(-.6f,1.f,dot(unit(p-axis(max(0.f,s))-V{sideMix*forkD(s)*sm(7.75f,11.f,s),0,0}),U*.49f-R*.69f));
   F key=sm(-.85f,.8f,dot(N,R*.47f-U*.73f))*.3f+caustic*.7f;
   F damp=(1-sm(2,6,rel));
   col=col*(.71f+.26f*key+.07f*damp)+V{40,24,12}*sq(key)*damp;
   col=mix(col,V{255,195,116},.31f*sq(key)*sm(.68f,1.02f,lum)*damp);
   col=col*(1-.24f*sm(.0f,5.1f,rel));
   F soft=sm(.0f,1.f,dot(N,unit(E+unit(cam+R*.97f+U*.8f+D*2.f-p))));
   F crease=gauss((p.x-axis(s).x)*3)*gauss((s-split)*1.67f);
   col=col+V{38,25,17}*crease;
   F spec=(shine2*113+shiny*52+shine3*39)*(.21f+.79f*sm(6,.52f,rel))*(.55f+.45f*shade);
   spec=spec*1.55f+powf(soft,67.f)*110*damp;
   return {p,col,u*(M/TAU),s*(M/6.28f),spec};
 }


 void walls(){
   if(ss<.63f)mesh(166,320,0,[&](F a,F b){
     F s=-16*(1-a)*(1-a),u=TAU*b;
     F open=-s-.31f*(1-expf(3.22f*s)),blend=sm(-.1f,-2.7f,s);
     F r=1+open+pulse(0)+wallRipple(u,s)*(1+.42f*open);
     F x=r*cosf(u),y=r*sinf(u);
     F z=-.34f*(1-expf(3.6f*s));
     F seam=y+2.27f-.082f*sq(x+.88f)+.18f*cosf(x*.85f);
     z+=blend*(-.062f*x*x+.07f*sinf(1.3f*x+1.8f*y)+.10f*sinf(.6f*y-.54f*x)+.062f*cosf(y*2.2f+x)+.031f*sinf(x*3.3f-y*.88f));
     z+=sm(0,.52f,-s)*(.045f*sinf(5*u-.6f*s)+.032f*cosf(8*u+.9f*s));
     z+=sm(-.48f,-1.34f,s)*(-.24f*gauss(seam*4.5f)+.19f*gauss((seam+.33f)*2.5f)-.58f*sm(-.1f,-2.45f,seam));
     return V{x,y,z};},[&](V p,V N,F a,F b){
      F s=-16*(1-a)*(1-a),u=TAU*b;
      Vertex v=wallLit(p,N,u,s);
      F seam=p.y+2.27f-.082f*sq(p.x+.88f)+.18f*cosf(p.x*.85f);
      v.c=mix(v.c,V{255,214,183},sm(-.62f,-1.15f,s)*gauss(seam*5.7f)*.55f);
      v.c=v.c*(1-.32f*gauss((seam+.28f)*5.5f)*sm(-.62f,-1.28f,s));
      v.b+=sm(-.32f,-1.15f,s)*9;
      return v;
    });
   for(int side:{-1,1}){
    for(int half=0;half<=1;half++){
     F s0=half?split:0, s1=half?17.2f:split;
     int steps=half?104:278;
     auto tube=[&](F a,F b,F&ang,F&s){
       s=half?split+sq(a)*(s1-s0):split-sq(1-a)*split;
       F d=max(0.f,forkD(s)-forkD(0)*(1-sat(s/3.f))),r=forkR(s);
       F range=half?pi:acosf(-sat(d/r));
       ang=(b-.5f)*2*range;
       F ca=cosf(ang),sa=sinf(ang);
       F x=d+r*ca,y=r*sa;
       if(s<split) {
         F fade=sm(.0f,1.15f,s)*sm(split,split-.1f,s);
         x=max(0.f,x);y*=1-.076f*fade*gauss(3*x)*sm(6.2f,10.25f,s);
       }
       F arc=max(0.f,x-max(.0f,d-r));
       F turn=.32f*sm(6.4f,9.1f,s)*sm(11.7f,10.05f,s);
       F smoothY=sqrtf(max(.0f,y*y-2*d*arc*expf(-arc/max(.001f,turn))*sm(.0f,.075f,turn)*sm(.8f,.42f,arc)));
       y=copysignf(smoothY,y);
       F w=side==1?ang:pi-ang;
       F v=1+pulse(s)+wallRipple(w,s)*max(sm(.0f,.24f,x),sm(4.2f,1.f,s))*(1-.84f*sm(6.4f,10.02f,s));
       F slide=sm(6.6f,11.55f,s);
       return axis(s)+V{side*x*v*(1+side*slide*.085f*sm(0,.4f,x)),y*v*(1+side*slide*.084f*sm(0,.83f,x))+.15f*side*x*slide+.063f*slide*sinf(side*x*3.32f),
         side*.072f*y*sinf(s*1.3f)*sm(2,5,s)*sm(split-1.f,5,s)*sm(.0f,.75f,x)+
         .18f*slide*side*x+.13f*slide*y*sinf(2.4f*y+.64f)-.24f*slide*gauss(4.1f*x)};
     };
     mesh(steps,172,0,[&](F a,F b){F u,s;return tube(a,b,u,s);},[&](V p,V N,F a,F b){
      F u,s;tube(a,b,u,s);
      F blend=sm(6.3f,9.4f,s)*gauss((p.x-axis(s).x)*2.6f);
      F w=side==1?u:pi-u;
      F local=w+remainderf(copysignf(.5f*pi,p.y-axis(s).y)-w,TAU)*blend;
      return wallLit(p,N,local,s);
     });
    }
   }
 }
 F tide(F time){return time-.084f*sinf(TAU*(time-.75f))+.011f*sinf(2*TAU*(time-.68f));}
 // The last six seconds form a periodic live tableau. Keep the pulse clock
 // running and recycle each travelling cell only when it is outside the image.
 F tiltTime(){return t<=20?t:20+sinf((t-20)*TAU/6.f)*6.f/TAU;}
 F wrap(F z0,F speed){
   if(z0<6.5f||z0>=15)return -50.f;
   F z=z0+(8.5f/6.f)*(tide(t)-tide(20))+(speed-8.5f/6.f)*(tiltTime()-20);
   return z<15?z:z-8.5f;
 }
 void cell(int id,F s,F rad,F a,F size,bool draw,bool lead=false){
    int side=cosf(a)>0?1:-1;
    F v=sm(6.2f,10.14f,s),rr=rad*(1-.17f*v);
    F xc=rr*cosf(a)+side*forkD(s),slide=sm(6.6f,11.55f,s);
    V flow=axis(s)+V{xc*(1+side*slide*.085f),rr*sinf(a)+.15f*xc*slide,0};
    if(s<0){
     F k=sm(.0f,-4.3f,s);
     flow.x+=(-.2f+cosf(a)*1.7f)*k;
     flow.y+=(-2.3f+.72f*sinf(a))*k;
    }
    V delta=flow-cam;
    // Keep a lens-sized volume clear without popping geometry at the near clipping plane.
    V lateral=delta-D*dot(delta,D);
    F offset=sqrtf(dot(lateral,lateral)),corridor=.68f*sm(1.21f,.26f,dot(delta,D));
    if(offset<corridor) {flow=flow+unit(lateral)*((corridor-offset)*.99f);delta=flow-cam;}
    F z=dot(delta,D);
    if(z<size*1.18f||z>12.f+max(0.f,-ss)||s>=15.5f)return;
    if(abs(dot(delta,R))>z*W*.51f/f+2.2f*size||abs(dot(delta,U))>z*H*.53f/f+2.2f*size)return;
    if(!draw){
      auto proj=project({flow,{}});
      F cx=proj.x,cy=proj.y,rp=f*size*proj.w;
      F opacity=.23f*sm(.38f,.95f,z)*sm(6.2f,1.f,z-max(.0f,-ss));
      if(opacity<=.005f)return;
      for(int j=max(0,int(cy-2.3f*rp));j<min(H,int(cy+3.4f*rp));j++)for(int i=max(0,int(cx-2.3f*rp));i<min(W,int(cx+3.4f*rp));i++){
        int ix=j*W+i;
        F dz=(depth[ix]-z)/size;
        if(dz<.03f||dz>3.7f)continue;
        F d2=sq((i-cx)/rp-.45f*dz)+sq((j-cy)/rp-.59f*dz);
        F occ=opacity*sm(3.7f,.0f,dz)*expf(-d2/(1+.25f*dz));
        color[ix]=color[ix]*V{1-occ,1-1.1f*occ,1-1.04f*occ};
      }
      return;
    }
    F t=tiltTime();
    F k=(rng(id*83+545)-.5f)*2,spin=k*.82f*t+TAU*rng(id*43);
    if(lead)spin=.67f+.45f*sinf(2.55f*t);
    V Z=unit(V{cosf(a+spin)*.96f,sinf(a-.64f*spin),.45f+.88f*sinf(spin*.86f)});
    if(lead)Z=unit(V{.42f*cosf(.92f*t),.48f*sinf(2*t),.91f});
    V X=unit(cross(V{0,1,0},Z)),Y=cross(Z,X);
    int n=max(14,min(50,int(16+size*f/z*.13f))),m=n*2;
    F rel=dot(delta,D)-max(0.f,-ss);
    F lightness=.8f+.18f*rng(id+1254);
    V L=unit(R*(-.56f)+U*.75f-D*.36f), rim=unit(R*.43f+U*.61f+D*.68f);
    mesh(n,m,1,[&](F h,F u){
     F lat=(h-.5f)*pi,r=cosf(lat),a0=TAU*u;
     F q=r*r,xx=r*cosf(a0),yy=r*sinf(a0);
     F zz=sinf(lat)*(.117f+1.003f*q-.542f*q*q)+k*(.095f*xx*yy+.043f*xx*xx)+.037f*cosf(3*a0+spin)*q;
     return flow+(X*(xx*1.035f)+Y*(yy*.956f)+Z*zz)*size;
    },[&](V p,V N,F h,F u){
      V E=unit(cam-p);if(dot(N,E)<0)N=N*-1;
      F v=sat(dot(N,E)),edge=powf(1-v,2.3f);
      F fr=sat(dot(N,L)),rimL=sm(-.32f,.83f,dot(N,rim));
      F sideL=sat(dot(N,unit(R*.5f-U*.5f-D*.36f)));
      F b=sm(.10f,.97f,abs(sinf((h-.5f)*pi)));
      V rgb=V{91,6,10}+V{127,27,21}*fr+V{68,15,11}*sideL+V{104,42,23}*rimL;
      rgb=rgb*(lightness*(1-.27f*b)) +V{91,64,49}*edge;
      rgb=rgb*V{1.23f,1.14f,1.08f}+V{85,58,27}*sq(rimL)+V{24,4,2}*fr;
      F shadow=1-.42f*sm(.9f,5.26f,rel);
      rgb=rgb*shadow;
      F spec=powf(sat(dot(N,unit(E+L))),34.f)*59+powf(sat(dot(N,unit(E+rim))),38.f)*93+powf(sat(dot(N,unit(E-U+R*.5f))),19.f)*23;
      F fog=sm(2.4f,8.3f,rel)*.78f;
      return Vertex{p,mix(rgb,V{134,32,25},fog),u*M,h*M*.5f,spec*1.7f*(1-fog)};
    });
 }
 void corpuscles(bool draw){
   for(int i=0;i<144;i++){
     F a0=rng(i*5+48)*TAU;F a=a0+.25f*sinf(tiltTime()*.83f+rng(i)*TAU)*abs(cosf(a0));
     F radius=.23f+.50f*sqrtf(rng(i*6+7));
     F speed=1.44f-.57f*radius+.53f*rng(i*31+1002);
     F z=(i-80)*.302f+(rng(i+782)-.5f)*.16f+(tide(min(20.f,t))-10.55f)*speed;
     if(t>20)z=wrap(z,speed);
     if(z<-7.2f||z>15)continue;
     F size=(.112f+.086f*rng(i*27+164))*(.9f+.1f*sm(-1,-3,z));
     cell(i,z,radius,a,size,draw);
   }
   // a single cell glides across the aortic sinus into the left ostium
   F z=(tide(t)-9.62f)*1.48f;
   cell(185,z,.29f,4.38f+.24f*t,.225f,draw,true);
 }
 void suspended(){
   for(int j=0;j<840;j++){
    int i=j+35000;
    F z=22*rng(i+34)-10+(tide(min(20.f,t))-11)*1.31f;
    if(t>20)z=wrap(z,1.31f);
    F a=TAU*rng(i+569)+.16f*tiltTime(),r=(.052f+.85f*sqrtf(rng(i*45)))*(1+sm(0,-6,z)*2.f);
    V p=axis(z)+V{r*cosf(a)+(cosf(a)<0?-1:1)*forkD(z),r*sinf(a),0};
    if(z< -8||z>14)continue;auto q=project({p,{}});if(q.w<0||q.w>3.65f)continue;
    F d=1/q.w;
    F rad=max(.55f,(.001f+.004f*rng(i*554))*f*q.w),op=.15f+.28f*rng(i+1);
    if(q.x<0||q.x>=W||q.y<0||q.y>=H)continue;
    op*=sm(.31f,.77f,d)*sm(7.f,2.5f,d-max(0.f,-ss));
    for(int y=max(0,(int)(q.y-2*rad));y<min(H,(int)(q.y+2*rad+1));y++)for(int x=max(0,(int)(q.x-2*rad));x<min(W,(int)(q.x+2*rad+1));x++){
       int idx=y*W+x;if(depth[idx]<d)continue;
       color[idx]=mix(color[idx],V{255,219,157},op*expf(-(sq(q.x-x)+sq(q.y-y))/sq(rad)));
    }
   }
 }


 struct Level{
  int w,h;vector<V> C;
  V sample(F x,F y){
   int a=min(w-2,max(0,(int)x)),b=min(h-2,max(0,(int)y));F q=sat(x-a);
   int i=b*w+a;return mix(mix(C[i],C[i+1],q),mix(C[i+w],C[i+w+1],q),sat(y-b));
  }
 };
 void finish(unsigned char *rgb){
   Level a[6];a[0]={W,H,move(color)};
   for(int l=1;l<6;l++){
    auto &c=a[l],&p=a[l-1];c.w=p.w/2;c.h=p.h/2;c.C.resize(c.w*c.h);
    for(int j=0;j<c.h;j++)for(int i=0;i<c.w;i++){
     int n=j*(p.w*2)+i*2;
     c.C[j*c.w+i]=(p.C[n]+p.C[n+1]+p.C[n+p.w]+p.C[n+p.w+1])*.25f;
    }
    vector<V>blur(c.C.size());
    for(int j=0;j<c.h;j++)for(int i=0;i<c.w;i++){
      int n=j*c.w+i;
      blur[n]=c.C[n]*.5f+(c.C[n-(i>0)]+c.C[n+(i<c.w-1)])*.25f;
    }
    for(int j=0;j<c.h;j++)for(int i=0;i<c.w;i++){
       int n=j*c.w+i;
       c.C[n]=blur[n]*.5f+(blur[j>0?n-c.w:n]+blur[j<c.h-1?n+c.w:n])*.25f;
    }
   }
   for(int j=0;j<H;j++)for(int i=0;i<W;i++){
     int n=j*W+i;
     F x=(i+.5f)/W-.5f,y=(j+.5f)/H-.5f;
     F rad=sqrtf(x*x+y*y),z=depth[n];
     F def=abs(1.f/z-1.f/d0)*W*(.003f+.007f*sm(3.f,9.f,d0)+.005f*sm(.93f,.3f,z));
     F lod=min(4.7f,max(.0f,log2f(.7f+def*.5f+.73f*sm(.39f,.68f,rad))));
     int l=int(lod);
     auto pick=[&](int k){F m=1.f/(1<<k);return k==0?a[0].C[n]:a[k].sample((i+.5f)*m-.5f,(j+.5f)*m-.5f);};
     V c=mix(pick(l),pick(l+1),lod-l),b=pick(5);
     F gl=sm(75,188,b.y);
     c=mix(c,b,.048f+gl*.16f)+V{22,15,7}*gl;
     c=c*(1.05f-.36f*rad*rad)+V{3,3,5};
     F noise=(rng(n+int(t*25)*192307)-.5f)*2.35f;
     auto out=[&](F v){if(v>224)v=224+31*(1-1/(1+(v-224)/31));return (unsigned char)clamp(int(v+noise),0,255);};
     rgb[3*n]=out(c.x);rgb[3*n+1]=out(c.y);rgb[3*n+2]=out(c.z);
   }
 }
 void render(unsigned char*rgb){walls();corpuscles(false);corpuscles(true);suspended();finish(rgb);}
};
int main(int argc,char**argv){
 if(argc<5){fprintf(stderr,"usage: flight WIDTH FIRST LAST STEP [path-prefix-ppm | -]\n");return 2;}
 int W=atoi(argv[1]), H=W*9/16,first=atoi(argv[2]),last=atoi(argv[3]),step=atoi(argv[4]);
 string dir=argc>5?argv[5]:"frames/";
 bool pipe=dir=="-";
 texture();
 int batch=min(7,omp_get_max_threads());
 vector<vector<unsigned char>> buffers(batch,vector<unsigned char>(W*H*3));
 for(int index=first;index<=last;index+=batch*step){
  int count=min(batch,(last-index)/step+1);
  #pragma omp parallel for
  for(int k=0;k<count;k++){
    int frame=index+k*step;
    {Frame f(W,H,frame/25.f);f.render(buffers[k].data());}
    if(getenv("MOTION_AA")){
      vector<unsigned char>other(W*H*3);
      Frame g(W,H,frame/25.f+.018f);g.render(other.data());
      for(int j=0;j<int(other.size());j++)buffers[k][j]=((int)buffers[k][j]+(int)other[j]+1)/2;
    }
    if(!pipe){
      char path[400];snprintf(path,sizeof(path),"%s%04d.ppm",dir.c_str(),frame);
      FILE *fp=fopen(path,"wb");fprintf(fp,"P6\n%d %d\n255\n",W,H);fwrite(buffers[k].data(),1,W*H*3,fp);fclose(fp);
    }
  }
  if(pipe)for(int k=0;k<count;k++)fwrite(buffers[k].data(),1,W*H*3,stdout);
  fprintf(stderr,"frame %d\n",index+(count-1)*step);
 }
}

