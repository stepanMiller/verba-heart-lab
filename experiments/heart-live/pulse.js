// Scene 06. Coordinates refer to the upper-right quarter of people.webp.
// Anatomical teaching overlay only. Pulse speed and dimensions are illustrative.
(function () {
  'use strict';
  const min=Math.min, max=Math.max;
  const paths=[];
  // Cardinal splines with variable calibres. Daughter branches inherit time
  // of arrival from the closest point of the parent vessel.
  function vessel(parent, opacity, points, start=0) {
    const pts=[];
    if (parent) {
      let nearest=Infinity;
      for (const p of parent) {
        const r=Math.hypot(points[0]-p.x,points[1]-p.y);
        if(r<nearest){nearest=r;start=p.d;}
      }
    }
    function interp(i,j,u) {
      const a=points[max(0,i-3)+j],b=points[i+j],
            c=points[i+3+j],d=points[min(points.length-3,i+6)+j];
      return b+u*.5*(c-a+u*(2*a-5*b+4*c-d+u*(3*b-a-3*c+d)));
    }
    for(let i=0;i<points.length-3;i+=3) {
      const n=Math.ceil(Math.hypot(points[i+3]-points[i],points[i+4]-points[i+1])/.93);
      for(let j=i?1:0;j<=n;j++) {
        const last=pts[pts.length-1],x=interp(i,0,j/n),y=interp(i,1,j/n);
        if(last)start+=Math.hypot(x-last.x,y-last.y);
        pts.push({x,y,d:start,r:interp(i,2,j/n)*.5});
      }
    }
    pts.forEach((p,i)=>{
      const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)];
      const l=p.r/Math.hypot(b.x-a.x,b.y-a.y);
      p.nx=(a.y-b.y)*l;p.ny=(b.x-a.x)*l;
    });
    paths.push({pts,opacity,root:!parent});
    return pts;
  }
  // Common carotid behind the sternocleidomastoid, fading at the jawline.
  const neck=vessel(null,.71,[
    558,242,5.2, 561,235,5.7, 564,225,6.1, 570.1,210.5,6.7, 578,198,6.7,
    584.5,187,7.1, 590.1,173.5,5.2, 592,163,3.7, 592.1,149,2.8
  ]);
  const ext=vessel(neck,.69,[
    583,189,3.6, 586.4,181,3.8, 586.5,173,3.6, 583,166,2, 580.7,160,0
  ]);
  vessel(ext,.55,[586.7,175,1.8,583,176,1.3,578.5,181.3,.7,574,182.2,0]);
  vessel(ext,.55,[584,186,1.7,576,190,1.3,568,198,1.1,561,202.5,0]);
  // Begin where the brachial segment emerges below the cuff.
  const arm=vessel(null,.89,[
    548.7,383.8,5.1, 543.4,389.8,5.9, 532.2,400.4,6.8,
    517,408.3,6.2, 504,413.6,6.1, 494,416,5.8,
    486.5,416.4,5.6, 479.5,416.2,4.68, 465,415.5,4.5, 435,416.2,4.2, 399,418.2,4.2,
    373.2,418.7,3.6, 350,421.8,3.3, 314,423.7,2.9, 285,423.3,2.5,
    267,421.3,2.36, 250,414.3,1.8, 243,409.1,0
  ],114);
  const ulna=vessel(arm,.84,[
    493.8,416.2,4.8, 484.5,419,4.5, 465,428.2,4.5, 445,436,4.4, 422,440.2,4.2,
    401,443,3.8, 365,444,3.8, 342,443.5,3.5, 318,441.2,3.4,
    285,441.1,2.68, 263.4,440.5,2.64, 251.4,438.2,2.3, 239.1,438,1.85, 223,441.3,0
  ]);
  vessel(arm,.62,[519,407.3,2.2,514.2,404.8,1.9,508.7,401.3,1.4,501.4,401.5,.8,494.2,399.2,0]);
  vessel(arm,.62,[473,415.7,1.85,466,412,1.8,458,405.4,1.2,446.7,403.3,.36,442,401.4,0]);
  vessel(arm,.44,[434,416.2,1.8,426.3,418.7,1.6,417,423.5,1.2,402,427,.78,395.5,429,0]);
  vessel(arm,.52,[366,419.6,1.43,358,418.8,1,346,416.9,.65,337,417,0]);
  const deep=vessel(ulna,.65,[463,429,2.3,452.5,430,2,440,427,1.74,419.6,429.6,1.4,399,432.3,1.24,384,432.7,.68,369.6,435.3,0]);
  vessel(deep,.49,[438,427,1.07,426.7,425.9,.85,415,426.2,0]);
  vessel(ulna,.54,[476,423,2,470.8,431,1.67,461.5,441,1.3,447,447,.41,432.4,452,0]);
  vessel(ulna,.54,[421,440.4,1.52,414.5,446,1.19,406.6,448.6,.96,401,453,.64,389,455,0]);
  vessel(ulna,.5,[342,443.5,1.39,334,440.1,1.1,326,434.5,.73,317.1,432.7,0]);

  function paint(g,t,x=0,y=0,w=768,h=512) {
    g.save();g.translate(x,y);g.scale(w/768,h/512);
    const alpha=g.globalAlpha;
    for (const {opacity,pts,root} of paths) {
      let lo=pts.length,hi=0;
      for(let i=0;i<pts.length;i++) {
        const p=pts[i];
        // One propagating pressure front, with a longer diastolic tail.
        const v=((t*427 - p.d + 4070)%400)-70;
        const a=max(0,1-(v/(v>0?97:39))**2);
        p.bright=a*a;
        p.swelling=1+.115*p.bright;
        if(a>0){lo=min(lo,max(0,i-1));hi=min(pts.length,i+2)}
      }
      function layer(radius,offset,color,a,lit=false) {
        const from=lit?lo:0,to=lit?hi:pts.length;
        if(to<=from+1)return;
        g.globalAlpha=alpha*opacity*a;
        if(root||pts===ulna) {
          const start=pts[0],end=pts[pts.length-1],span=Math.hypot(start.x-end.x,start.y-end.y);
          const shade=g.createLinearGradient(start.x,start.y,end.x,end.y);
          if(root){
            shade.addColorStop(0,color+'00');
            shade.addColorStop(min(.45,10/span),color);
          }else shade.addColorStop(0,color);
          shade.addColorStop(max(.5,1-29/span),color);
          shade.addColorStop(1,color+'00');
          g.fillStyle=shade;
        }else g.fillStyle=color;
        g.beginPath();
        for(let i=from;i<to;i++){
          const p=pts[i],d=p.swelling*(offset+radius*(lit?p.bright:1));
          g.lineTo(p.x+p.nx*d,p.y+p.ny*d);
        }
        for(let i=to-1;i>=from;i--){
          const p=pts[i],d=p.swelling*(offset-radius*(lit?p.bright:1));
          g.lineTo(p.x+p.nx*d,p.y+p.ny*d);
        }
        g.closePath();g.fill();
      }
      // Layers are deliberately translucent to retain the skin texture.
      layer(3.4,0,'#f0a665',.054);
      layer(2.35,0,'#ee955a',.081);
      layer(1.48,0,'#6e200f',.15);
      layer(1.18,-.04,'#65230e',.32);
      layer(1,0,'#8f2413',.59);
      layer(.75,.07,'#cf4d23',.62);
      layer(.45,.24,'#f29355',.45);
      layer(.12,.55,'#ffdca0',.47);
      layer(.083,-.79,'#ffb886',.56);
      layer(4.6,0,'#ffac5b',.068,true);
      layer(2.55,0,'#ffb160',.18,true);
      layer(1.45,0,'#fa8e40',.3,true);
      layer(.86,.05,'#ffba67',.81,true);
      layer(.48,.2,'#ffde95',.94,true);
      layer(.21,.36,'#fff6cf',1,true);
    }
    g.restore();
  }
  if(typeof module!=='undefined' && module.exports){ module.exports=paint;return; }
  const host=document.querySelector('#a6 .man');
  if(!host)return;
  const root=host.parentElement;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='position:absolute;right:0;top:0;pointer-events:none';
  host.appendChild(canvas);
  const g=canvas.getContext('2d');
  if(!g)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const manual=new URLSearchParams(location.search).has('render');
  let frame=0, last=0, elapsed=0, on=false;
  function draw(t) {
    elapsed=t;
    g.clearRect(0,0,canvas.width,canvas.height);
    paint(g,t,0,0,canvas.width,canvas.height);
  }
  window.pulseAt=draw;
  function size(){
    // Mirror the image atlas crop on narrow screens (201% instead of 200%).
    const scale=parseFloat(getComputedStyle(host).backgroundSize)/2 || 100;
    canvas.style.width=canvas.style.height=scale+'%';
    const w=Math.min(2304,Math.max(768,Math.ceil(host.offsetWidth*scale/100*(window.devicePixelRatio||1))));
    if(canvas.width!==w){canvas.width=w;canvas.height=Math.round(w*2/3)}
    if(on||manual)draw(elapsed);
  }
  function tick(ts) {
    if(!last || ts-last>=30){
      if(last)elapsed+=Math.min(.1,(ts-last)*.001);
      draw(elapsed);last=ts;
    }
    frame=requestAnimationFrame(tick);
  }
  function update(){
    const active=root.classList.contains('on')&&!document.hidden;
    if(!on&&active)elapsed=0;
    on=active;
    if(frame)cancelAnimationFrame(frame);
    frame=last=0;
    if(!on||manual)return;
    if(reduce.matches){draw(.48);return;}
    frame=requestAnimationFrame(tick);
  }
  if(window.ResizeObserver)new ResizeObserver(size).observe(host);
  window.addEventListener('resize',size);
  new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',update);
  reduce.addEventListener?reduce.addEventListener('change',update):reduce.addListener(update);
  size();update();
})();
