// VERBA | Editorial print, tracked virtual cutaway, camera-space callouts.
// Compile with g++ -O3 -std=c++17 -fopenmp src/print.cpp -o print -l:libcairo.so.2
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <string>
#include <vector>
#include <algorithm>
#include <omp.h>
using namespace std;
extern "C" {
using P=void*;
P cairo_image_surface_create_for_data(unsigned char*,int,int,int,int);
P cairo_image_surface_create_from_png(const char*);
unsigned char* cairo_image_surface_get_data(P);
int cairo_image_surface_get_width(P);
int cairo_image_surface_get_height(P);
int cairo_image_surface_get_stride(P);
P cairo_create(P);
void cairo_destroy(P);
void cairo_surface_destroy(P);
void cairo_surface_flush(P);
void cairo_set_source_rgba(P,double,double,double,double);
void cairo_select_font_face(P,const char*,int,int);
void cairo_set_font_size(P,double);
void cairo_show_text(P,const char*);
void cairo_text_extents(P,const char*,double*);
void cairo_move_to(P,double,double);
void cairo_line_to(P,double,double);
void cairo_set_line_width(P,double);
void cairo_stroke(P);
void cairo_fill(P);
void cairo_arc(P,double,double,double,double,double);
void cairo_paint(P);
P cairo_pattern_create_linear(double,double,double,double);
void cairo_pattern_add_color_stop_rgba(P,double,double,double,double,double);
void cairo_set_source(P,P);
void cairo_pattern_destroy(P);
}
constexpr int W=1920, H=1080, N=W*H;
using B=unsigned char;
float sat(float a){return clamp(a,0.f,1.f);}
float sm(float a,float b,float x){float n=sat((x-a)/(b-a));return n*n*(3-2*n);}
float sq(float a){return a*a;}
struct Marker{float t,x,y,s,b;};
Marker mark[188];
struct Image{
  vector<B> surface;
  P c,im;
  float t;
  Image():surface(4*N){}
  void ink(int hex,double a=1){
    cairo_set_source_rgba(c,(hex>>16)/255.,((hex>>8)&255)/255.,(hex&255)/255.,a);
  }
  void words(const char*str,double x,double y,double size,double opacity,int type=0,int col=0xfffaec,double spacing=0){
    if(opacity<=0)return;
    ink(col,opacity);
    cairo_select_font_face(c,type<2?"Cormorant Garamond":"Manrope",type==1, type==3);
    cairo_set_font_size(c,size);
    if(!spacing){cairo_move_to(c,x,y);cairo_show_text(c,str);return;}
    while(*str){
      const char*a=str++;while((*str&192)==128)str++;
      string cp(a,str);double ext[6];cairo_text_extents(c,cp.c_str(),ext);
      cairo_move_to(c,x,y);cairo_show_text(c,cp.c_str());x+=ext[4]+spacing;
    }
  }
  void shadow(float x1,float y1,float x2,float y2,float opacity,int color){
    if(opacity<=.001f)return;
    auto p=cairo_pattern_create_linear(x1,y1,x2,y2);
    for(int i=0;i<=12;i++){
      double k=i/12.;
      cairo_pattern_add_color_stop_rgba(p,k,(color>>16)/255.,((color>>8)&255)/255.,(color&255)/255.,opacity*sm(1,0,k));
    }
    cairo_set_source(c,p);cairo_paint(c);cairo_pattern_destroy(p);
  }
  void line(float x0,float y0,float x1,float y1,float a,float reach){
    if(a<=0)return;
    float x=x0+(x1-x0)*reach, y=y0+(y1-y0)*reach;
    auto path=[&](){cairo_move_to(c,140,y0);cairo_line_to(c,x0,y0);cairo_line_to(c,x,y);};
    ink(0x371412,.24*a);cairo_set_line_width(c,4);path();cairo_stroke(c);
    ink(t<6.55?0x574937:0xfffaea,.9*a);cairo_set_line_width(c,1.8);path();cairo_stroke(c);
    float b=a*sm(.65f,1,reach);
    ink(0x371412,.58*b);cairo_arc(c,x,y,10,0,6.284);cairo_fill(c);
    ink(0xfffaec,b);cairo_arc(c,x,y,6,0,6.284);cairo_fill(c);
    float r=16+3*cosf(6.283185f*(t-.32f));ink(0xfffaec,b*.85);cairo_arc(c,x,y,r,0,6.284);cairo_stroke(c);
  }
  void labels(int frame){
    im=cairo_image_surface_create_for_data(surface.data(),1,W,H,W*4);
    c=cairo_create(im);
    float a=sm(3.47,2.9,t),dy=14*(1-sm(0,1.12,t))-14*(1-a);
    if(a>0){
      words("VERBA",138,365+dy,30,.92*a,2,0x42563c,9);
      words("Как сердце",131,519+dy,117,a,0,0x223024);
      words("получает кровь?",129,637+dy,109,a,1,0x314b34);
    }
    a=sm(3.49,3.93,t)*sm(6.32,5.86,t);
    if(a>0){
      auto q=mark[frame];
      shadow(335,271,919,503,.9f*a,0xfff9ec);
      words("Корень аорты",136,344+10*(1-a),73,a,0,0x203325);
      line(608,385,q.x+32*sm(5.28,4.18,t),q.y+43*sm(5.28,4.18,t),a,sm(3.54,4.15,t));
      words("Виртуальный разрез",140,453,33,sm(4.64,5.16,t)*a,2,0x343d2e,.4);
    }
    a=sm(6.69,7.15,t)*sm(9.24,8.73,t);
    if(a>0){
      shadow(354,267,950,549,.78f*a,0x2d0b04);
      words("Устье левой",137,280+10*(1-a),68,a);
      words("коронарной артерии",137,353+10*(1-a),68,a);
      const float px[]={803,787,760,736,719,690,649,588,528,481,412,308,127},py[]={503,508,515,522,528,537,549,567,587,607,628,647,668};
      float x=clamp((frame-170)/5.f,.0f,11.99f);int k=int(x);
      auto at=[&](const float *arr){return arr[k]+(arr[k+1]-arr[k])*(x-k);};
      line(470,394,at(px),at(py),a*sm(8.72,8.26,t),sm(6.81,7.22,t));
    }
    a=sm(12.32,12.96,t)*sm(17.18,16.47,t);
    float foot=sm(6.31,6.88,t);
    shadow(0,1080,0,796,foot*.51,0x200905);
    if(a>0){
      shadow(383,877,1032,363,.54f*a,0x230706);
      words("Кровь доставляет кислород",125,802+15*(1-a),73,a);
      words("сердечной мышце.",126,883+15*(1-a),78,a,1);
    }
    words("Эритроциты увеличены для наглядности",129,1009,30,foot*.94,2);
    cairo_destroy(c);cairo_surface_flush(im);cairo_surface_destroy(im);
  }
  void render(int frame,B*out,bool caption){
    t=frame/25.f;
    if(frame<188){
      char path[96];snprintf(path,sizeof(path),"intro/frames/%04d.png",frame);
      auto input=cairo_image_surface_create_from_png(path);
      if(!input||cairo_image_surface_get_width(input)!=W||cairo_image_surface_get_height(input)!=H){fprintf(stderr,"bad PNG: %s\n",path);exit(2);}
      B*src=cairo_image_surface_get_data(input);int stride=cairo_image_surface_get_stride(input);
      for(int j=0;j<H;j++)copy_n(src+j*stride,W*4,surface.data()+j*W*4);
      cairo_surface_destroy(input);
    }
    if(frame>=133){
      char path[96];snprintf(path,sizeof(path),"frames/%04d.ppm",frame);
      FILE *fp=fopen(path,"rb");if(!fp){perror(path);exit(1);}
      int w,h,m;if(fscanf(fp,"P6\n%d %d\n%d",&w,&h,&m)!=3||w!=W||h!=H||m!=255||getc(fp)!='\n'||fread(out,1,N*3,fp)!=N*3)exit(1);
      fclose(fp);
      if(frame>=188){
        for(int n=0;n<N;n++){
          surface[n*4+2]=out[n*3];surface[n*4+1]=out[n*3+1];surface[n*4]=out[n*3+2];surface[n*4+3]=255;
        }
      }else{
        // Optical section. A broad wave of translucency first reveals the aortic
        // sinus around the tracked root and then sweeps away the near layer.
        float u=sat((t-5.32f)/2.11f);
        float range=-.31f+u*(1.49f+u*.91f);
        float ang=-.16f+.17f*u,cx=mark[frame].x,cy=mark[frame].y;
        for(int j=0;j<H;j++)for(int i=0;i<W;i++){
          int n=j*W+i;
          float x=(i-cx)/964.f,y=(j-cy)/972.f;
          float d=sqrtf(sq(x+.18f*y)+sq(y*.81f))-.21f*x+.05f*y;
          float pos=range-d+.051f*sinf(y*6.1f+1.7f*x)+.028f*cosf(x*7.4f-y*1.3f)-ang*y;
          float glow=expf(-sq(pos/.184f))*(.63f+.37f*sm(-.2f,.35f,x-y));
          float l=sm(-.23f,.17f,pos);
          
          float edge=expf(-sq((pos+.078f)/.040f))*.48f;
          for(int ch=0;ch<3;ch++){
            auto &v=surface[4*n+2-ch];float b=out[3*n+ch],a=v;
            float base=a+(b-a)*l;
            float cut=sm(.0f,.28f,u)*(.42f*glow+.29f*edge);
            float z=base*(1-cut)+cut*(ch==0?276:ch==1?240:193);
            v=clamp(int(z+.5f),0,255);
          }
        }
      }
    }
    if(caption)labels(frame);
    for(int n=0;n<N;n++){out[n*3]=surface[n*4+2];out[n*3+1]=surface[n*4+1];out[n*3+2]=surface[n*4];}
  }
};
int main(int argc,char**argv){
 FILE*f=fopen("intro/track.csv","r");if(!f)return 2;char header[120];if(!fgets(header,sizeof(header),f))return 2;
 for(int i=0;i<188;i++){auto&q=mark[i];int j;
   if(fscanf(f,"%d,%f,%f,%f,%f,%f",&j,&q.t,&q.x,&q.y,&q.s,&q.b)!=6||i!=j)return 2;}
 fclose(f);
 int n=min(omp_get_max_threads(),6);
 vector<vector<B>>buf(n,vector<B>(N*3));
 bool caption=!getenv("CLEAN");
 if(argc>1){
   for(int i=1;i<argc;i++){int k=atoi(argv[i]);if(k<0||k>499)return 1;Image a;a.render(k,buf[0].data(),caption);
     char name[66];snprintf(name,sizeof(name),"frames/check-%04d.ppm",k);FILE *fp=fopen(name,"wb");fprintf(fp,"P6\n%d %d\n255\n",W,H);fwrite(buf[0].data(),1,3*N,fp);fclose(fp);}
   return 0;
 }
 for(int i=0;i<500;i+=n){
   #pragma omp parallel for
   for(int k=0;k<min(n,500-i);k++){Image a;a.render(k+i,buf[k].data(),caption);}
   for(int k=0;k<min(n,500-i);k++)fwrite(buf[k].data(),1,3*N,stdout);
 }
 return 0;
}
