// SCORE2. A stylised branching vessel connects the five factors to one time horizon.
(() => {
  'use strict';
  let host, section, keys, dial, canvas, ctx, layer, frame, baseTime, previous, changed, selected, old, geom, directed = 2.3;
  const server = typeof window === "undefined";
  const render = server || new URLSearchParams(location.search).has('render');
  const reduced = !server && matchMedia('(prefers-reduced-motion: reduce)');
  const tau=2*Math.PI, {sin,cos,min,max,pow,hypot}=Math;
  const ease=x=>(x=max(0,min(1,x)),x*x*(3-2*x));
  const active=()=>keys.findIndex(el=>el.getAttribute('aria-pressed')==='true');
  function flare(c,x,y,r,color,intensity){
    if(r<.01||intensity<.002)return;
    c.globalAlpha=min(1,intensity);
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,'rgba('+color+',1)');grad.addColorStop(.2,'rgba('+color+',.46)');
    grad.addColorStop(.63,'rgba('+color+',.09)');grad.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle=grad; c.fillRect(x-r,y-r,r*2,r*2);
  }
  function build(off){
    const surface = server ? require("@napi-rs/canvas").createCanvas : ()=>document.createElement("canvas");
    const box=off?.box||host.getBoundingClientRect(), circle=off?.circle||dial.getBoundingClientRect();
    if(!box.width||!circle.width)return;
    const ratio=server?1:min(2.5, max(1.25,window.devicePixelRatio||1),2250/box.width);
    canvas.width=Math.round(box.width*ratio);canvas.height=Math.round(box.height*ratio);
    const first=off?.first||keys[0].getBoundingClientRect(), last=off?.last||keys[4].getBoundingClientRect();
    const dot=server?0:parseFloat(getComputedStyle(keys[0],'::after').width)||6;
    const left=first.right-box.left-dot*.5, top=first.top-box.top+first.height*.5;
    const dx=(circle.left-box.left-left)/500, dy=(last.top-first.top)/400;
    const w=box.width,h=box.height, z=Math.min(1.24,Math.pow(dx*dy,.42));
    let seed=336127;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    layer=surface(canvas.width,canvas.height);layer.width=canvas.width;layer.height=canvas.height;
    const c=layer.getContext('2d'); c.scale(ratio,ratio);
    const primary=[],secondary=[],dust=[];
    // A centripetal bend through the designed branch points. Radius varies along each segment.
    function spline(points,index,depth,level) {
      const line=[],count=points.length;
      for(let j=0;j<count-1;j++){
        const a=points[max(0,j-1)],b=points[j],d=points[j+1],e=points[min(count-1,j+2)];
        const steps=Math.max(5,Math.round(hypot(b[0]-d[0],b[1]-d[1])/(level?3:2.1)));
        for(let q=0;q<=steps;q++){
          if(q===0&&j)continue;
          const f=q/steps, t=f*f, s=t*f, f0=-.5*s+t-.5*f,f1=1.5*s-2.5*t+1,f2=-1.5*s+2*t+.5*f,f3=.5*s-.5*t;
          const interp=k=>a[k]*f0+b[k]*f1+d[k]*f2+e[k]*f3;
          const x=left+interp(0)*dx,y=top+interp(1)*dy;
          const prev=line.at(-1);
          line.push({x,y,r:interp(2)*z*(.97+.025*sin(.055*x+.11*y)), l:prev?prev.l+hypot(x-prev.x,y-prev.y):0});
        }
      }
      line.forEach((p,i)=>{
        const b=line[min(line.length-1,i+1)],a=line[max(0,i-1)],d=hypot(a.x-b.x,a.y-b.y)||1;
        p.u=(b.y-a.y)/d;p.v=(a.x-b.x)/d;
      });
      const path={line,index,depth,level,len:line.at(-1).l};
      if(!level)primary.push(path);else secondary.push(path);
      return path;
    }
    function artery(pts,i,d=1){return spline(pts,i,d,0)}
    // Terminal branches, their confluences, then the main trunk.
    artery([[0,0,1.25],[51,8,1.9],[82,26,2.5],[132,38,3.1],[175,56,3.25],[204,77,4.7]],0);
    artery([[0,100,1.15],[44,92,1.7],[103,95,2.7],[142,85,3.4],[174,75,3.8],[204,77,4.6]],1);
    artery([[0,200,1.25],[50,210,1.9],[103,209,2.65],[163,192,3.4],[193,190,4],[229,182,4.8],[267,176,5.2],[300,170,6.1],[337,175,7.1]],2);
    artery([[0,300,1.15],[39,291,1.75],[70,287,2.15],[114,286,2.95],[160,297,3.9],[198,297,4.5]],3);
    artery([[0,400,1.2],[56,389,1.9],[113,358,2.8],[154,341,3.6],[182,316,4],[198,297,4.7]],4);
    artery([[204,77,5.5],[238,89,5.95],[264,107,6.1],[298,150,7.1],[320,166,7.9],[337,175,8.5]],5);
    artery([[198,297,5.8],[221,278,6.3],[246,244,7.1],[282,220,7.3],[338,205,7.9],[385,192,9]],6);
    artery([[337,175,9],[363,181,9.5],[385,192,10],[425,204,10.9],[461,205,11.3],[500,200,11.65]],7);
    // The same bifurcation law with progressively thinner and less saturated capillaries.
    function twig(x,y,ang,len,r,index,depth,generation){
      const pts=[[x,y,r]],n=6,spin=rnd()>.5?1:-1;
      for(let a=1;a<=n;a++){
        ang+=.52*(rnd()-.5)-.085*spin;
        x-=cos(ang)*len/n;y-=sin(ang)*len/n;
        pts.push([x,y,Math.max(.10,r*pow(1-a/n,1.25))]);
      }
      spline(pts,index,depth,generation);
      if(generation<4){
        for(let k=1;k<4;k+=2){
          const p=pts[k],e=pts[k+1],d=Math.atan2(p[1]-e[1],p[0]-e[0]);
          twig(p[0],p[1],d+(k===1?-1:1)*spin*(.56+rnd()*.64),len*(.32+rnd()*.35),r*(.39+rnd()*.28),index,depth*.84,generation+1);
        }
      }
    }
    const spurs=[
      [79,25,1.03,48,1.6,0],[136,39,-.38,66,1.7,0],[174,56,1.32,71,2.15,0],
      [78,95,.51,63,1.55,1],[115,93,-.36,96,2,1],[183,75,-.83,109,2.8,1],
      [104,209,-.63,71,1.75,2],[148,196,.62,102,2,2],[228,182,-.31,164,2.7,2],
      [252,178,.51,121,3,2],[311,171,-.23,110,3.1,2],
      [82,287,-.43,85,1.4,3],[120,288,.58,103,1.9,3],[170,299,-.39,90,2.1,3],
      [105,363,.04,68,1.7,4],[150,342,-.85,105,2.15,4],[175,323,.09,62,1.8,4],
      [229,85,1.04,90,3,5],[257,103,-.4,86,2.4,5],[278,124,1.54,146,3.45,5],[302,153,0,92,2.7,5],
      [213,285,-1.76,116,2.5,6],[243,246,.18,82,2.5,6],[283,220,-1.15,177,3.8,6],
      [340,204,-.75,196,4.5,6],[321,209,.05,96,2.85,6],
      [367,182,1.17,175,4.2,7],[419,203,1.74,164,4.5,7],[438,205,-1.23,194,5,7],[476,203,1.6,129,4.6,7]
    ];
    for(const p of spurs)twig(...p,.54+.34*rnd(),1);
    const radius=circle.width*.5, X=500+radius/dx,Y=200;
    for(let side of [-1,1])for(let j=0;j<6;j++){
      let a=side*(j*.43+.24);
      const x=X+cos(a)*radius*.93/dx,y=Y+sin(a)*radius*.93/dy;
      twig(x,y,Math.atan2(-sin(a)/dy,-cos(a)/dx)+side*.42,90+rnd()*126,1.3+rnd()*2.1,8,.17+rnd()*.11,1);
    }
    // Scattered reflection of the lumen in the surrounding dark field.
    const glow=(x,y,r,v)=>flare(c,left+x*dx,top+y*dy,r*z,'244,174,79',v);
    c.globalCompositeOperation='screen';
    glow(385,190,197,.135);glow(186,79,117,.071);glow(186,289,126,.077);
    for(let j=0;j<175;j++){
      const x=left+rnd()*(w-left),y=rnd()*h,alpha=min(1,y/(h*.19),(h-y)/(.19*h));
      if(j%5===0)flare(c,x,y,(rnd()*20+4)*z,'236,182,123',(.02+rnd()*.048)*alpha);
      dust.push([x,y,(rnd()*1.7+.4)*z,rnd()*5,.07+alpha*.4]);
    }
    c.globalCompositeOperation='source-over';
    function ribbon(p,lo,hi,color,op,jitter=0,phase=0){
      const f=p.line;
      c.beginPath();
      for(let q=0;q<2;q++){
        for(let j=0;j<f.length;j++){
          const a=f[q?f.length-j-1:j];
          const d=a.r*((q?hi:lo)+(jitter?jitter*sin(a.l*.039+phase):0));
          c.lineTo(a.x+a.u*d,a.y+a.v*d);
        }
      }
      c.closePath();c.fillStyle=color;c.globalAlpha=op*p.depth;c.fill();
    }
    function paint(p){
      const thin=p.level>1;
      if(thin){ribbon(p,-1.42,1.42,'#e0ae69',.74);return}
      ribbon(p,-2.12,2.12,'#efa14f',.045);
      ribbon(p,-1.59,1.59,'#e5913a',.084);
      ribbon(p,-1.05,1.05,'#7c3f21',.99);
      ribbon(p,-1.04,1,'#e6aa63',.87);
      ribbon(p,-.91,.88,'#98461c',.84);
      ribbon(p,-.66,.72,'#be642f',.9);
      ribbon(p,-.37,.51,'#ec9043',.86);
      ribbon(p,-.23,.34,'#f6b756',.9);
      ribbon(p,-.93,-.79,'#ffebbe',.71);
      ribbon(p,.64,.92,'#fbc68c',.9);
      ribbon(p,.71,.79,'#fff7d5',.94);
      ribbon(p,-.39,-.32,'#ffc894',.86);
      for(let q=0;q<(p.level?5:16);q++){
        const s=(rnd()-.5)*1.65;
        ribbon(p,s,s+.017+rnd()*.039,'#fff6d8',.27+rnd()*.44,.14,5.8*rnd());
      }
    }
    for(const p of secondary.reverse())paint(p);
    for(const p of primary)paint(p);
    c.globalCompositeOperation='screen';
    for(const [x,y,r] of [[204,77,27],[198,297,28],[337,175,35],[385,192,37],[500,200,42]])glow(x,y,r,.52);
    for(const p of primary){
      const f=p.line;
      for(let j=0;j<56;j++){
        const a=f[Math.floor(rnd()*f.length)],m=2*(rnd()-.5)*a.r;
        flare(c,a.x+a.u*m,a.y+a.v*m,(.26+rnd()*.72)*z,'255,220,175',rnd()*.82);
      }
    }
    // Let distal capillaries disappear in the field before the title and lower copy.
    c.globalAlpha=1;c.globalCompositeOperation="destination-in";
    const falloff=c.createLinearGradient(0,0,0,h);
    for(const [p,a] of [[0,0],[.1,.27],[.18,1],[.82,1],[.9,.27],[1,0]])falloff.addColorStop(p,"rgba(0,0,0,"+a+")");
    c.fillStyle=falloff;c.fillRect(0,0,w,h);
    // Store each route through the branch junctions for animated pulse transit.
    const routes=primary.slice(0,5).map((p,i)=>{
      const b=primary[7].line.filter(a=>i<3||a.x>=left+dx*385);
      return [...p.line,...(i<2?primary[5].line:i>2?primary[6].line:[]),...b];
    });
    geom={ratio,w,h,left,dx,dy,top,z,dust,primary,routes};
  }
  function paint(t,k=active(),transition=1){
    if(!geom)return;
    const {ratio,w,h,left,dx,dy,top,z,dust,primary,routes}=geom;
    const c=ctx;
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
    c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(layer,0,0);
    c.setTransform(ratio,0,0,ratio,0,0);c.globalCompositeOperation='screen';
    function ray(line,from,to,offset,width,color,alpha){
      if(alpha<.002||to-from<1)return;
      c.globalAlpha=alpha;c.lineWidth=width*z;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';
      c.beginPath();
      for(let j=from;j<=to;j++){const p=line[j];c.lineTo(p.x+p.u*p.r*offset,p.y+p.v*p.r*offset)}
      c.stroke();
    }
    for(const [x,y,r,phase,alpha] of dust){
      c.fillStyle='#ffe8a6';c.globalAlpha=alpha*(.52+.48*sin(t*.83+phase*7));
      c.beginPath();c.arc(x+3*sin(phase+t*.42),y+4*sin(t*.54+phase),r*.52,0,tau);c.fill();
    }
    routes.forEach((line,i)=>{
      const hi=(i===k?transition:0)+(i===old?1-transition:0),selected=k===-1?.78:i===k?1:.43;
      const last=line.length-1;
      ray(line,0,last,0,16,'#ff8d24',hi*.06);
      ray(line,0,last,0,10,'#ff8d24',hi*.1);
      ray(line,0,last,0,5,'#ffad38',hi*.56);
      ray(line,0,last,0,1.62,'#ffe5a9',hi*.98);
      const energy=selected*(1+hi*.32);
      for(let n=0;n<3;n++){
        const p=(t*.322+.11*i+.326*n+.021*sin(i+4*n))%1, head=Math.floor(p*last);
        const offset=(n-1)*.44;
        const brightness=min(1,energy*ease(p/.09)*ease((1-p)/.06));
        const a=line[head],x=a.x+a.u*a.r*offset,y=a.y+a.v*a.r*offset;
        flare(c,x,y,(12+hi*12+n)*z,'255,159,38',.64*brightness);
        for(let b=0;b<6;b++){
          const u=max(0,head-(6-b)*7),v=max(0,head-(5-b)*7);
          ray(line,u,v,offset,1.08+.21*b+hi,'#ffdfa0',brightness*(b+1)*.13);
        }
        flare(c,x,y,(4+hi*4)*z,'255,230,177',brightness);
      }
    });
    flare(c,left+dx*500,top+dy*200,(35+5*sin(5*t))*z,'255,200,106',.38+.13*sin(5*t));
    // On entry, scan from the five roots to the dial. A soft edge follows the lumen.
    if(t<1.95) {
      const e=ease(t/1.95),span=120*dx,edge=left+(w-left+span)*e;
      const mask=c.createLinearGradient(edge-span,0,edge,0);
      mask.addColorStop(0,'rgba(255,255,255,1)');mask.addColorStop(1,'rgba(255,255,255,0)');
      c.globalAlpha=1;c.globalCompositeOperation='destination-in';c.fillStyle=mask;c.fillRect(0,0,w+2,h+2);
      c.globalCompositeOperation='screen';
      if(edge<left+dx*570)for(const seq of routes){
        const sample=seq.find(p=>p.x>=edge-span*.68);
        if(!sample)continue;
        flare(c,sample.x,sample.y,24*z,'255,176,82',.68);
        flare(c,sample.x,sample.y,6*z,'255,249,196',.91);
      }
    }
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
  }
  function pulse(now){
    frame=0;if(section.hidden || document.hidden || !geom || render)return;
    if(now-previous>=31){
      const t=max(0,(now-baseTime)/1000);paint(t,selected,ease((now-changed)/350));previous=now;
    }
    if(!reduced.matches)frame=requestAnimationFrame(pulse);
  }
  function refresh(){
    if(section.hidden){geom=null;cancelAnimationFrame(frame);frame=0;return}
    if(!geom){build();previous=0;baseTime=performance.now()}
    const k=active();
    if(k!==selected){old=selected;selected=k;changed=performance.now()}
    if(reduced.matches||render){paint(directed,k);return}
    if(!frame&&!document.hidden)frame=requestAnimationFrame(pulse);
  }
  if(server){

    let cache='';
    module.exports=function(dest,seconds,k=-1,x=531.2,y=272.8,width=478.8,height=358.4){
      const key=[x,y,width,height].join(',');
      const offsetX=x-width*.21, offsetY=y-height*.36;
      const w=Math.ceil(width*2.6), h=Math.ceil(height*1.72);
      if(cache!==key){
        cache=key;
        canvas=require('@napi-rs/canvas').createCanvas(w,h);
        build({box:{left:offsetX,top:offsetY,width:w,height:h},circle:{width:height*1.139,left:x+width},
          first:{right:x,top:y,height:0},last:{top:y+height}});
        ctx=canvas.getContext('2d');
      }
      paint(seconds,k,1);
      dest.drawImage(canvas,offsetX,offsetY);
    };
    return;
  }
  window.mountTree=()=>{
    if(host)return;
    host=document.querySelector('#s5 .silk');section=document.querySelector('#s5');
    dial=document.querySelector('#dial');keys=[...section.querySelectorAll('[data-factor]')];
    canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
    ctx=canvas.getContext('2d');host.replaceChildren(canvas);selected=-1;old=-1;changed=-1e4;
    const obs=new MutationObserver(refresh);
    obs.observe(section,{attributes:true,attributeFilter:['hidden','aria-pressed'],subtree:true});
    const measure=()=>{geom=null;refresh()};
    if(window.ResizeObserver){const ro=new ResizeObserver(measure);ro.observe(host);ro.observe(dial)}
    else window.addEventListener('resize',measure);
    document.addEventListener('visibilitychange',refresh);
    reduced.addEventListener?.('change',refresh);refresh();
  };
  window.paintTree=(seconds,k)=>{
    if(!host)window.mountTree();
    if(section.hidden)return;
    if(!geom)build();
    directed=Math.max(0,seconds);
    paint(directed,k===undefined?active():k,1);
  };
})();
