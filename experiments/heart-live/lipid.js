/* Specular light on the shell of the macro photograph. Coordinates refer to
   the source quadrant, so the optics also follow mobile cropping. */
(function(){
  'use strict';
  const PI2=2*Math.PI;
  const {sin,cos,max,min,pow}=Math;
  const fract=x=>x-Math.floor(x);
  const sat=x=>max(0,min(1,x));
  const heads=[
    [332,171,7],[361,143,9],[351,192,7],[395,198,7],[411,266,9],
    [439,267,9],[424,196,7],[443,125,7],[479,95,10],[521,56,10],
    [570,44,9],[487,54,10],[443,75,10],[401,93,10],[388,127,8],
    [378,159,8],[318,230,8],[351,302,10],[305,310,7],[307,343,8],
    [343,350,9],[369,401,9],[365,316,7],[377,355,9],[453,379,9],
    [489,354,9],[504,383,9],[546,312,10],[565,327,9],[597,338,9],
    [602,368,8],[564,388,9],[531,401,9],[498,427,8],[476,449,8],
    [595,424,9],[611,384,8],[646,348,9],[665,318,8],[637,279,9],
    [697,241,9],[732,196,9],[709,151,8],[687,108,9],[666,265,8]
  ];
  // A photographic caustic, with a bright specular core and a diffuse fringe.
  function gleam(c,x,y,r,alpha,col='#fff9e3',focus=.34) {
    if(alpha<.003)return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(focus,col+'70');g.addColorStop(1,col+'00');
    c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function distant(c,x,y,r,a) {
    // Bokeh discs from particles well outside the focal plane.
    c.globalCompositeOperation='source-over';
    let g=c.createRadialGradient(x-r*.25,y-r*.34,.1,x,y,r);
    for(const [u,v] of [[0,'#ffefce'],[.23,'#ffd094'],[.51,'#cd6e36'],[.73,'#f4a466b3'],[1,'#efa46500']])g.addColorStop(u,v);
    c.fillStyle=g;c.globalAlpha=a;c.fillRect(x-r,y-r,r+r,r+r);
    c.globalCompositeOperation='screen';
    gleam(c,x-.42*r,y-.47*r,.66*r,a*1.1,'#fff5da',.45);
  }
  function draw(c,t,x=0,y=0,w=768,h=512,ribbon=false) {
    c.save();c.translate(x,y);c.scale(w/768,h/512);
    c.beginPath();c.rect(0,0,768,512);c.clip();
    for(let i=0;i<9;i++){
      const f=fract(i*.382+t*(.043+.004*(i%4))), depth=fract(i*.724+.2);
      const y0=42+432*fract(i*.618+.02);
      const px=335-f*205+32*cos(8*i),py=y0+f*65-32+8*sin(t*.72+i);
      const edge=sat((Math.hypot(px-541,py-239)-254)/63);
      distant(c,px,py,10+depth*36,(.14+depth*.28)*sin(Math.PI*f)*edge);
    }
    c.globalCompositeOperation='screen';
    // Illuminate the pre-existing phospholipid heads as the light crosses the sphere.
    const sweep=fract(t*.182+.139), peak=219+667*sweep;
    for(const [px,py,r] of heads) {
      const u=(peak-px-.24*(py-240))/84;
      const spec=pow(max(0,1-u*u),3)*(.72+.28*sin(px+3*t));
      if(spec<.001)continue;
      gleam(c,px-2,py-2,2.45*r,spec*.54,'#ffde9b');
      gleam(c,px-2,py-3,.60*r,spec,'#fff6ce');
    }
    gleam(c,413+81*sin(t*.88-1),188+49*cos(t*1.1),209,.25+.12*cos(t*.74),'#ffbc48',.47);
    gleam(c,337+52*cos(t*.7),166+91*sin(t*.91),112,.30+.07*sin(t*.87),'#ffedcb',.41);
    const curve=[[418,427],[418,367],[453,326],[523,301],[518,258],[542,218],[622,194],[662,176],[643,120],[619,91],[662,58],[717,31]];
    const pass=fract(t*(ribbon?.34:.212)+.06);
    const pos=pass*(curve.length-1),i=Math.floor(pos),q=pos-i;
    const rx=curve[i][0]*(1-q)+curve[i+1][0]*q, ry=curve[i][1]*(1-q)+curve[i+1][1]*q;
    gleam(c,rx,ry,72,(ribbon?.66:.40)*sin(Math.PI*pass),'#ffe4b9',.42);
    gleam(c,rx-3,ry-6,27,(ribbon?.55:.27)*sin(Math.PI*pass),'#fff9e2');
    for(let i=0;i<56;i++){
      const f=fract(i*.744+t*(.047+.063*fract(i*.604))), d=fract(i*.677);
      const py=497*fract(i*.599)+36*f-17+3*sin(t*1.5+i),px=744*fract(i*.317)+96-237*f;
      const depth=.16+.84*sat((Math.hypot(px-541,py-239)-224)/65);
      gleam(c,px,py,1.4+d*d*4,.84*depth*sin(Math.PI*f),'#fff6d1',.46);
    }
    // Out-of-focus objects in the foreground always graze the edge of frame.
    for(let i=0;i<3;i++){
      let f=fract(t*.117+i*.341);
      distant(c,815-650*f,(i===0?-28:529)+sin(6*f+2*i)*24,62+i*9,sin(Math.PI*f)*.29);
    }
    c.restore();
  }
  if(typeof module!=='undefined' && module.exports){module.exports=draw;return}
  const host=document.querySelector('#a7 .lipid');
  if(!host)return;
  const cv=document.createElement('canvas');cv.width=1152;cv.height=768;
  Object.assign(cv.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
  cv.setAttribute('aria-hidden','true');host.append(cv);
  const ctx=cv.getContext('2d'),panel=host.parentElement;
  if(!ctx)return;
  const tab=document.querySelector('[data-lip="1"]');
  function paint(t) {
    ctx.clearRect(0,0,cv.width,cv.height);
    draw(ctx,t,0,0,cv.width,cv.height,tab?.getAttribute('aria-pressed')==='true');
  }
  window.lipidAt=paint;
  if(new URLSearchParams(location.search).has('render')){paint(0);return}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,previous=0,clock=0;
  const active=()=>panel.classList.contains('on')&&!document.hidden;
  function animate(now) {
    raf=0;
    if(!active()){previous=0;return}
    if(!previous||now-previous>=30){
      if(previous)clock+=min(.12,(now-previous)*.001);
      paint(reduced.matches?.52:clock);
      previous=now;
    }
    if(!reduced.matches)raf=requestAnimationFrame(animate);
  }
  function wake(){
    if(!active()){cancelAnimationFrame(raf);raf=0;previous=clock=0;return}
    if(!raf)raf=requestAnimationFrame(animate);
  }
  new MutationObserver(wake).observe(panel,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',wake);
  reduced.addEventListener?.('change',wake);wake();
})();
