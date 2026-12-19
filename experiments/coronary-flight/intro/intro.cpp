// Coronary • contracted volume, textured heart, offline CPU rasterizer.
// Coordinates: 1 unit = 1 texel of the frontal atlas, +Z points toward observer.
// Orthographic atlas parameterizes front/back tissue boundaries. No external dependencies except zlib.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <cstdlib>
#include <string>
#include <vector>
#include <deque>
#include <zlib.h>
#include <omp.h>
using namespace std;
constexpr int W=1920,H=1080,U=1122,V=1402,HW=U*V,S=2,NX=U/S,NY=V/S,N=NX*NY;
float sq(float x){return x*x;}
float sat(float x){return min(1.f,max(0.f,x));}
float mix(float a,float b,float f){return a+f*(b-a);}
float sm(float a,float b,float x){float u=sat((x-a)/(b-a));return u*u*(3-2*u);}
float herm(float a,float b,float v1,float v2,float u){u=sat(u);return mix(a,b,u*u*(3-2*u))+u*(1-u)*((1-u)*v1-u*v2);}
float gauss(float a){return expf(-a*a);}
float smax(float a,float b,float k){float m=max(k-fabsf(a-b),0.f);return max(a,b)+m*m*.25f/k;}
float rhash(int x){uint32_t h=x;h^=h>>16;h*=0x7feb352dU;h^=h>>15;h*=0x846ca68bU;h^=h>>16;return h*2.3283064365e-10f;}
struct Z{float x=0,y=0,z=0;Z operator+(Z p)const{return{x+p.x,y+p.y,z+p.z};} Z operator-(Z p)const{return{x-p.x,y-p.y,z-p.z};}Z operator*(float v)const{return{x*v,y*v,z*v};} };
float dp(Z p,Z q){return p.x*q.x+p.y*q.y+p.z*q.z;}
Z cross(Z p,Z q){return{p.y*q.z-p.z*q.y,p.z*q.x-p.x*q.z,p.x*q.y-p.y*q.x};}
Z norm(Z p){return p*(1.f/sqrtf(.000001f+dp(p,p)));}
Z rot(Z p,float a,float b){float x=p.x*cosf(a)+p.z*sinf(a),z=p.z*cosf(a)-p.x*sinf(a);return{x,p.y*cosf(b)-z*sinf(b),p.y*sinf(b)+z*cosf(b)};}
struct RGB{uint8_t r,g,b;};
struct Tex{float r,g,b,a;};
struct Mat{Z pos;float vent,atri,arch,radial,twist,pulm,zr,larv;};
struct Vtx{Z p;float sheen,light;};
RGB atlas[HW];
Tex tex[HW];
float m[HW],clr[HW],gauge[HW],normalDispl[HW],depth[N],mid[N],radius0[N],ord[N],def[N],pt[N],aweight[N];
Mat model[2*N];
vector<int> enabled,facets;
void matte(){
 FILE*f=fopen("heart.rgb","rb");if(!f||fread(atlas,3,HW,f)!=HW){fprintf(stderr,"Missing heart.rgb (1122x1402 rgb24)\n");exit(1);}fclose(f);
 deque<int> pile;
 for(int i=0;i<HW;i++){
 auto b=atlas[i];float q=max(242.f-min(b.g,b.b),float(max(b.r,b.b)-b.g)*1.1f);
 m[i]=1.f;clr[i]=q;
 if(q<13 && (i<U||i>=HW-U||i%U==0||i%U==U-1)){pile.push_back(i);m[i]=0;}
 }
 auto burn=[&](int j){if(j<0||j>=HW||m[j]==0||clr[j]>32)return;m[j]=0;pile.push_back(j);};
 while(!pile.empty()){int i=pile.front();pile.pop_front();burn(i-U);burn(i+U);burn(i-1);burn(i+1);}
 // Negative spaces between great vessels
 for(int k:{283*U+624,393*U+832,315*U+346,100*U+672,92*U+566}){
 if(clr[k]<12)burn(k);
 while(!pile.empty()){int i=pile.front();pile.pop_front();burn(i-U);burn(i+U);burn(i-1);burn(i+1);}}
 for(int i=0;i<HW;i++)gauge[i]=m[i]>0?800:0;
 for(int i=U+1;i<HW-U-1;i++)gauge[i]=min({gauge[i],min(gauge[i-1],gauge[i-U])+1,min(gauge[i-U-1],gauge[i-U+1])+1.4142f});
 for(int i=HW-U-2;i>=U+1;i--)gauge[i]=min({gauge[i],min(gauge[i+1],gauge[i+U])+1,min(gauge[i+U+1],gauge[i+U-1])+1.4142f});
 for(int i=0;i<HW;i++){
   RGB s=atlas[i];
   float a=m[i];if(gauge[i]<=1.5)a*=.72f+.28f*sat((clr[i]-32)/64);
   tex[i]={s.r*a,s.g*a,s.b*a,a};
   float vessel=sm(71.f,115.f,float(s.r)-s.g)*sm(135.f,224.f,s.r);
   normalDispl[i]=(s.r*.45f+s.g*.33f+s.b*.22f)/80.f+vessel*3.4f;
 }
}
struct Section{float y,l,r,z,h;};
struct Solid{float z=0,h=0,val=0,weight=0;};
template<int L>Solid section(float x,float y,const Section(&a)[L]){
 if(y<a[0].y||y>a[L-1].y)return{};
 int i=0;while(i<L-2 && y>a[i+1].y)i++;
 auto A=a[i],B=a[i+1];float u=(y-A.y)/(B.y-A.y);
 float xl=mix(A.l,B.l,u),xr=mix(A.r,B.r,u),zm=mix(A.z,B.z,u),h=mix(A.h,B.h,u);
 float k=(2*x-xl-xr)/max(2.f,xr-xl);float f=max(0.f,1-k*k);
 float r=h*sqrtf(f);
 return{zm,r,zm+r,sm(-.15f,.2f,1-k*k)};
}
constexpr Section ventricles[]={
 {412,424,567, 15,18},{475,350,693, 25,120},{535,312,784, 26,192},{594,234,814, 25,242},{660,177,875, 26,279},{752,147,933, 25,320},{845,158,963, 29,334},{928,181,981,32,332},{1012,219,970,28,301},{1110,263,953,23,269},{1192,358,923,15,222},{1267,444,886,11,184},{1330,573,846,7,126},{1374,670,799,8,60},{1395,739,753,14,0}};
constexpr Section rightAtrium[]={
 {410,230,315,40,30},{433,183,357,62,105},{470,162,391,85,157},{508,148,408,89,168},{560,134,404,88,171},{620,119,382,58,172},{670,119,332,31,139},{710,119,298,31,120},{771,129,261,8,96},{832,158,223,7,40},{852,178,186,1,0}};
constexpr Section leftAtrium[]={
 {370,720,747,29,0},{402,652,806,49,74},{439,626,850,88,140},{493,619,870,89,152},{556,632,878,82,157},{606,653,879,67,140},{652,686,842,42,96},{694,728,784,20,20},{701,741,754,0,0}};
struct Tube{float x,y,r,z;};
template<int L>Solid route(float x,float y,const Tube(&path)[L]){
 float top=-1e5f;Solid s;
 for(int i=1;i<L;i++){
  auto A=path[i-1],B=path[i];float dx=B.x-A.x,dy=B.y-A.y;
  float u=sat(((x-A.x)*dx+(y-A.y)*dy)/(dx*dx+dy*dy));
  float w=mix(A.r,B.r,u),z=mix(A.z,B.z,u);
  float d=sq(x-mix(A.x,B.x,u))+sq(y-mix(A.y,B.y,u));
  float k=(w*w-d)/(w*w);
  float h=w*sqrtf(max(0.f,k));
  float value=z+h-(k<0?min(300.f,-k*95.f):0.f);
  if(value>top){top=value;s={z,h,value,sm(-.25f,.08f,k)};}
 }
 return s;
}
constexpr Tube aorta[]={{451,522,107,86},{428,419,101,86},{455,321,102,95},{510,235,100,102},{573,191,93,106},{631,186,89,92},{688,192,85,62},{734,235,76,-6},{747,305,65,-66},{735,423,63,-93}};
constexpr Tube innom[]={{474,29,31,77},{494,91,34,67},{523,151,51,65}};
constexpr Tube carotid[]={{633,12,25,66},{609,106,34,62},{601,148,43,58}};
constexpr Tube subcl[]={{720,20,23,32},{693,86,30,30},{676,142,40,25}};
constexpr Tube vena[]={{264,130,65,13},{262,264,62,25},{274,348,71,24},{257,451,82,25}};
constexpr Tube pb[]={{897,289,29,78},{819,305,34,84},{718,332,46,110},{642,369,65,143},{581,454,84,160},{548,530,96,177},{486,634,120,183}};
constexpr Tube pb2[]={{941,417,46,34},{862,372,41,61},{782,348,47,89},{686,345,55,101}};
void sculpture(){
 for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){
   int k=j*NX+i,x=i*S,y=j*S,at=y*U+x;
   float d=gauge[at];
   auto v=section(x,y,ventricles),ra=section(x,y,rightAtrium),la=section(x,y,leftAtrium);
   auto ao=route(x,y,aorta),pp=route(x,y,pb);
   float front=0,back=0;
   auto add=[&](Solid body,float blend=24.f){
    if(body.weight<=0)return;
    front=mix(front,smax(front,body.val,blend),body.weight);
    back=mix(back,-smax(-back,body.h-body.z,blend),body.weight);
   };
   add(route(x,y,vena));add(route(x,y,innom));add(route(x,y,carotid));add(route(x,y,subcl));add(ao);
   add(route(x,y,pb2));add(pp);
   add(ra);add(la);add(v,34);
   float vg=gauss((x-(669+41*sinf((y-602)*.004f)))*.027f)*sm(561,700,y)*sm(1344,1180,y);
   front-=vg*20;
   float blend=sm(0,61,d);
   float shoulder=sqrtf(max(0.f,2*d*max(35.f,(front-back)*.40f)-d*d*.68f));
   float zmid=(front+back)*.5f;
   float half=mix(shoulder,(front-back)*.5f,blend);
   float top=zmid+half;
   depth[k]=top;mid[k]=zmid;radius0[k]=half;
   ord[k]=pp.weight*sm(411,525,float(x+.7*(y-450)))*sm(750,590,y);
   def[k]=ao.weight*(1-ord[k])*(1-sm(443,565,y));
   aweight[k]=max(ra.weight,la.weight)*sm(840,460,y);
   pt[k]=d;
 }
 // Finite-radius Gaussian seats between anatomical segments.
 auto smooth=[&](float*ar,int r,int passes){
  vector<float>tmp(N);
  for(int turn=0;turn<2*passes;turn++){
   int off=turn%2==0?NX:1;
   for(int k=0;k<N;k++){
    if(k<off*r||k+off*r>=N){tmp[k]=ar[k];continue;}
    float t=0,s=0;
    for(int i=-r;i<=r;i++){float q=pt[k+off*i]>0?1.f:.015f;t+=q*ar[k+off*i];s+=q;}
    tmp[k]=t/s;
   }
   copy(tmp.begin(),tmp.end(),ar);
  }
 };
 smooth(depth,5,3);smooth(radius0,7,3);smooth(mid,7,4);smooth(aweight,9,3);smooth(ord,7,2);smooth(def,9,2);
 for(int j=2;j<NY-2;j++)for(int i=2;i<NX-2;i++){
   int k=j*NX+i,x=i*S,y=j*S,at=y*U+x;
   float r=sm(490,740,y),v=sm(527+0.001f*sq(x-524),811,y);
   float band=normalDispl[at];
   float avg=normalDispl[at];
   if(i>5&&i<NX-6&&j>5&&j<NY-6)avg=.25f*(normalDispl[at-9]+normalDispl[at+9]+normalDispl[at-9*U]+normalDispl[at+9*U]);
   float rel=sm(0,18,pt[k])*(.42f*(band-avg)+.15f*band);
   float thick=sm(0,30,pt[k])*.984f+.016f;
   float front=mid[k]+(depth[k]-mid[k])*thick+rel;
   float back=mid[k]-radius0[k]*thick;
   for(int b=0;b<2;b++){
    float z=b?back:front;
    model[b*N+k]={{float(x),float(y),z},v,aweight[k],def[k],r,sm(585,1330,y),ord[k],sm(0,28,pt[k]),(y-690)/670.f};
   }
   bool active=false;
   for(int q=-2;q<=2;q++)for(int p=-2;p<=2;p++)if(pt[k+q*NX+p]>0)active=true;
   if(active)enabled.push_back(k);
   if(pt[k]+pt[k+1]+pt[k+NX]+pt[k+NX+1]>0)facets.push_back(k);
 }
}


const bool idle=[](){const char* mode=getenv("IDLE");return mode&&strcmp(mode,"1")==0;}();
struct Camera{
 float t,beat,atrial,art,ballist,swivel,R,P,distance,zoom,px,py,focus,zoomTarget;
 Z pivot,root;Z key,rim,halfKey,halfEdge;
 explicit Camera(float time):t(time){
  float a=t-floorf(t);
  auto e=[&](float n){return sm(.13,.415,n)*(1-sm(.449,.742,n));};
  beat=e(a)+.039f*gauss((a-.39f)*13)-.036f*gauss((a-.744f)*26);
  atrial=gauss((a-.07f)*13)+gauss((a-1.07f)*13);
  art=.94f*gauss((a-.315f)*7.7f)+.28f*gauss((a-.53f)*12);
  ballist=.66f*gauss((a-.31f)*9.6f)-.27f*gauss((a-.56f)*16)-.21f*gauss((a-.675f)*13);
  // For the one-second waiting loop keep local cardiac phase, freeze all camera and respiratory motion.
  if(idle)t=0;
  swivel=sinf(.65f*t-.18f);
  float s=sm(2.57f,5.40f,t),z=sm(0,5.75f,t);
  R=(-.106f+.177f*sm(-1.1f,4.92f,t)-.079f*sm(4.7f,8.7f,t));
  P=-.036f+.054f*sm(.0f,5.1f,t)+.036f*sm(4.4f,7.82f,t);
  float scale=-.037f*t;
  if(t>2.6f)scale=herm(-.037f*2.6f,logf(520.f/3014),-.037f*2.8f,-.83f*2.8f,(t-2.6f)/2.8f);
  if(t>5.4f)scale=herm(logf(520.f/3014),logf(215.f/3014),-.83f*1.35f,-.5f*1.35f,(t-5.4f)/1.35f);
  if(t>6.75f)scale=herm(logf(215.f/3014),logf(150.f/3014),-.5f*.75f,-.46f*.75f,(t-6.75f)/.75f);
  zoomTarget=3014.f*expf(scale);zoom=W/zoomTarget;
  distance=2120.f+zoomTarget*1.85f;
  root=deform(model[(426/S)*NX+440/S]);
  pivot=Z{558,699,76}*(1-s)+root*s;
  px=W*mix(.629f,.55f,s);py=H*mix(.49f,.48f,s);
  focus=mix(269,root.z,s);
  key=norm({-.65f+.22f*z,-.69f,.98f});rim=norm({.95f,-.2f,.18f});
  halfKey=norm(key+Z{0,0,1});halfEdge=norm(rim+Z{0,0,1});
 }
 Z deform(const Mat&m)const{
  auto p=m.pos;
  float v=m.vent,axial=m.twist,radial=m.radial,atr=m.atri;
  float amplitude=beat*(1-.14f*m.atri);
  // Counter-rotation at the base and apex around oblique ventricular long axis.
  float cx=515.f+150.f*m.larv;
  float rx=p.x-cx,rz=p.z-16;
  float torsion=amplitude*(.174f*axial-.049f)*radial;
  float pump=(.095f+.032f*axial)*amplitude*v;
  float xn=rx*(1-pump),zn=rz*(1-pump*.9f);
  float tx=(xn*cosf(torsion)+zn*sinf(torsion))-rx;
  float tz=(zn*cosf(torsion)-xn*sinf(torsion))-rz;
  float shorten=(55.f*(1-.91f*axial))*radial*amplitude;
  p.x+=tx+.155f*shorten+4.f*ballist+2.3f*swivel;
  p.y+=shorten+4.f*ballist+5.7f*amplitude*sm(84,540,p.y)+1.12f*sinf(t*.52f);
  p.z+=tz-5.f*ballist;
  // Pre-systolic atrial kick followed by relaxation.
  float atrium=(atrial*.063f-.041f*beat)*atr;
  p.x-=(p.x-(p.x<500?269.f:762.f))*atrium;
  p.y-=((p.y-535.f)*.8f+39.f)*atrium;
  p.z-=p.z*atrium;
  // Aortic and pulmonary elastic expansion, offset from ventricular contraction.
  p.x+=((p.x-438)*m.arch+(p.x-586)*m.pulm)*art*.035f;
  p.y+=(10.f*beat-4.8f*art)*max(m.arch,m.pulm)*sm(100,534,p.y);
  p.z+=(m.arch*6.f+m.pulm*5.f)*art;
  p.x-=.022f*shorten*axial+3.3f*ballist*m.arch;
  return p;
 }
 Z view(Z p)const{return rot(p-pivot,R,P);}
 Z screen(Z p)const{float z=zoom*distance/(distance-p.z);return{p.x*z+px,p.y*z+py,p.z};}
};
struct Target{float z;uint8_t r,g,b,a;};
uint8_t quant(float v){return min(255.f,max(0.f,v+.5f));}
struct Raster{
 int w,h;float ss;vector<Vtx> hits;vector<Target> output;vector<RGB>rgb;
 explicit Raster(int scale):w(W*scale),h(H*scale),ss(scale),hits(2*N),output(w*h),rgb(W*H){}
 void mesh(const Camera&cam){
  for(int b=0;b<2;b++){
    auto vert=hits.data()+b*N;
    for(auto k:enabled)vert[k].p=cam.view(cam.deform(model[b*N+k]));
    for(auto k:enabled){
      auto &v=vert[k];
      Z n=norm(cross(vert[k+1].p-vert[k-1].p,vert[k+NX].p-vert[k-NX].p));
      if(b)n=n*(-1);
      float d=sat(dp(n,cam.key)),r=sat(dp(n,cam.rim)),spec=sat(dp(n,cam.halfKey)),rim=sat(dp(n,cam.halfEdge));
      float fir=.887f+.133f*d+.052f*r+.027f*(1-fabsf(n.z))-.025f*cam.beat*model[k].vent;
      float sheen=4.8f*d+15.f*powf(spec,42)+5.f*powf(rim,23)+13.f*sq(1-fabsf(n.z));
      v.light=b?.81f*fir:fir;
      v.sheen=sheen;
    }
    for(int k:enabled){
     auto &v=vert[k];v.p=cam.screen(v.p);v.p.x=v.p.x*ss-.5f;v.p.y=v.p.y*ss-.5f;
    }
  }
 }
 float macro=0;
 static float velvet(float u,float v) {
   int x=(int)floorf(u),y=(int)floorf(v);float a=sm(0,1,u-x),b=sm(0,1,v-y);
   int i=x+10333*y;
   return mix(mix(rhash(i),rhash(i+1),a),mix(rhash(i+10333),rhash(i+10334),a),b)-.5f;
 }
 static Tex micro(float tx,float ty) {
   int x=(int)tx,y=(int)ty;
   auto c=[](float a){
     float b=a*a,s=a*b;
     return array<float,4>{-.5f*a+b-.5f*s,1-2.5f*b+1.5f*s,.5f*a+2*b-1.5f*s,.5f*s-.5f*b};};
   auto u=c(tx-x),v=c(ty-y);
   Tex result={};
   for(int j=0;j<4;j++){
     Tex row={};auto*pix=tex+(y-1+j)*U+x-1;
     for(int i=0;i<4;i++){
       row.r+=pix[i].r*u[i];row.g+=pix[i].g*u[i];row.b+=pix[i].b*u[i];row.a+=pix[i].a*u[i];
     }
     result.r+=row.r*v[j];result.g+=row.g*v[j];result.b+=row.b*v[j];result.a+=row.a*v[j];
   }
   result.a=sat(result.a);return result;
 }
 static Tex texel(float x,float y){
   int u=clamp((int)x,0,U-2),v=clamp((int)y,0,V-2);
   float a=x-u,b=y-v;
   const auto*s=tex+u+v*U;
   const float w1=(1-a)*(1-b),w2=(1-a)*b,w3=a*(1-b),w4=a*b;
   return {s->r*w1+s[U].r*w2+s[1].r*w3+s[U+1].r*w4,
           s->g*w1+s[U].g*w2+s[1].g*w3+s[U+1].g*w4,
           s->b*w1+s[U].b*w2+s[1].b*w3+s[U+1].b*w4,
           s->a*w1+s[U].a*w2+s[1].a*w3+s[U+1].a*w4};
 }
 void raster(const Vtx&a,const Vtx&b,const Vtx&c,int u,int v,int sign){
  int l=max(0,(int)ceilf(min({a.p.x,b.p.x,c.p.x}))),r=min(w-1,(int)floorf(max({a.p.x,b.p.x,c.p.x})));
  int t=max(0,(int)ceilf(min({a.p.y,b.p.y,c.p.y}))),e=min(h-1,(int)floorf(max({a.p.y,b.p.y,c.p.y})));
  if(l>r||t>e)return;
  Z ab=b.p-a.p,ac=c.p-a.p;
  float inv=1/(ab.x*ac.y-ab.y*ac.x);
  if(fabsf(inv)>1e5)return;
  for(int y=t;y<=e;y++){
   float j=y-a.p.y;
   for(int x=l;x<=r;x++){
    float i=x-a.p.x;
    float s=(i*ac.y-j*ac.x)*inv,q=(j*ab.x-i*ab.y)*inv;
    if(s<-.0002f||q<-.0002f||s+q>1.0002f)continue;
    float d=a.p.z+ab.z*s+ac.z*q;
    Target&cell=output[y*w+x];
    if(cell.z>d)continue;
    float tx=u+sign*s,ty=v+sign*q;Tex c0=macro>0?micro(tx,ty):texel(tx,ty);
    if(c0.a<.1f)continue;
    float l=a.light+(b.light-a.light)*s+(c.light-a.light)*q;
    float sp=a.sheen+(b.sheen-a.sheen)*s+(c.sheen-a.sheen)*q;
    float extra=1+sat((c0.r+c0.g-345)*.0075f);
    sp=sp*extra*c0.a;
    if(macro>0){
      float micro1=velvet(4.43f*tx+2.44f*ty,7.75f*ty-2.7f*tx);
      float micro2=velvet(2.81f*tx-1.01f*ty,4.53f*ty+1.29f*tx);
      float ridges=velvet(.64f*tx-.42f*ty,2.46f*ty+.41f*tx);
      float shine=8.f*micro1+8.f*micro2+5.5f*ridges;
      sp+=c0.a*macro*(.78f+.017f*sp)*shine;
    }
    cell={d,quant(c0.r*l+sp),quant(c0.g*l+sp*.94f),quant(c0.b*l+sp*.84f),quant(c0.a*255)};
   }
  }
 }
 void render(float t){
  Camera cam(t);mesh(cam);macro=sm(1.7f,5.5f,cam.zoom);
  fill(output.begin(),output.end(),Target{-1e5f,0,0,0,0});
  for(int side=0;side<2;side++){
   auto*a=hits.data()+side*N;
   for(int k:facets){
    int tx=(k%NX)*S,ty=(k/NX)*S;
    raster(a[k],a[k+1],a[k+NX],tx,ty,S);
    raster(a[k+NX+1],a[k+NX],a[k+1],tx+S,ty+S,-S);
   }
  }
  // Soft ambient bounce and subtle studio atmosphere.
  float shadowX=cam.px+(.57f*cam.zoom*600),shadowY=cam.py+(.37f*cam.zoom*1100);
  float blurX=1.f/(cam.zoom*587.f),blurY=1.f/(cam.zoom*813.f);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){
   float r=0,g=0,b=0,a=0;
   for(int j=0;j<ss;j++)for(int i=0;i<ss;i++){
     auto f=output[(int)(y*ss+j)*w+int(x*ss+i)];
     r+=f.r;g+=f.g;b+=f.b;a+=f.a;
   }
   float d=1.f/(ss*ss);a*=d/255;
   float shade=10.9f*expf(-sq((x-shadowX)*blurX)-sq((y-shadowY)*blurY));
   float vignet=4.2f*sq((x-.51f*W)/W*2)+3.1f*sq((y-.34f*H)/H*2);
   float glow=6.f*expf(-sq((x-W*.63f)/(W*.34f))-sq((y-.18f*H)/H));
   float grain=(rhash(199933+W*y+x)-.5f)*1.55f;
   float net=glow-vignet;
   float mix1=r*d+(1-a)*(248+net-shade*.52f);
   float mix2=g*d+(1-a)*(245+net-shade);
   float mix3=b*d+(1-a)*(239+net-shade*1.28f);
   rgb[y*W+x]={quant(mix1+grain),quant(mix2+grain),quant(mix3+grain)};
  }
 }
 static void uintBE(FILE*f,uint32_t p){p=__builtin_bswap32(p);fwrite(&p,4,1,f);}
 static void chunk(FILE*f,const char*n,const unsigned char*p,int len){
  uintBE(f,len);fwrite(n,1,4,f);if(len)fwrite(p,1,len,f);
  uLong crc=crc32(0,(const Bytef*)n,4);if(len)crc=crc32(crc,p,len);uintBE(f,crc);
 }
 void store(int j){
  char n[120];snprintf(n,sizeof(n),idle?"idle/%04d.png":"frames/%04d.png",j);FILE*f=fopen(n,"wb");if(!f){perror(n);exit(1);}
  fwrite("\x89PNG\r\n\x1a\n",1,8,f);
  const unsigned char ihdr[]={0,0,W>>8,W&255,0,0,H>>8,H&255,8,2,0,0,0};
  chunk(f,"IHDR",ihdr,13);
  const int sz=H*(3*W+1);
  vector<uint8_t> input(sz);
  for(int y=0;y<H;y++){
    auto*p=input.data()+y*(3*W+1);auto*q=reinterpret_cast<const uint8_t*>(rgb.data()+y*W);
    p[0]=1;
    memcpy(p+1,q,3);for(int x=3;x<W*3;x++)p[x+1]=q[x]-q[x-3];
  }
  uLong size=compressBound(sz);vector<unsigned char>out(size);compress2(out.data(),&size,input.data(),sz,1);
  chunk(f,"IDAT",out.data(),size);chunk(f,"IEND",0,0);fclose(f);
 }
};
int main(int argc,char**argv){
 matte();sculpture();
 if(!idle){
 FILE*f=fopen("track.csv","w");if(!f){perror("track.csv");return 1;}
 fprintf(f,"frame,t,x,y,span,beat\n");
 for(int j=0;j<=187;j++){Camera cam(j/25.f);auto p=cam.screen(cam.view(cam.root));fprintf(f,"%d,%.3f,%.4f,%.4f,%.4f,%.4f\n",j,cam.t,p.x,p.y,cam.zoomTarget,cam.beat);}fclose(f);
 }
 if(argc==1)return 0;
 int scale=atoi(argv[1]);if(scale<1||scale>4){fprintf(stderr,"Set SS between 1 and 4.\n");return 2;}
 vector<int>idx;for(int i=2;i<argc;i++)idx.push_back(atoi(argv[i]));
 if(idle){idx.clear();for(int i=0;i<25;i++)idx.push_back(i);}
 else if(!idx.size())for(int i=0;i<=187;i++)idx.push_back(i);
 #pragma omp parallel
 {
  Raster r(scale);
  #pragma omp for schedule(dynamic)
  for(int n=0;n<(int)idx.size();n++){
   double start=omp_get_wtime();int j=idx[n];r.render(j/25.f);r.store(j);
   fprintf(stderr,"%04d %.3fs\n",j,omp_get_wtime()-start);
  }
 }
}

