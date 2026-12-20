/* The four plates share a camera. Coordinates below trace each intimal edge
   in a detail window, 535,40 in the original 1672 x 941 image. */
window.vesselInit = function vesselInit(host) {
  const clamp = v => Math.max(0, Math.min(1,v));
  const mix = (x,y,w) => x+(y-x)*w;
  const ease = v => (v=clamp(v),v*v*(3-2*v));
  const cycle = x => x-Math.floor(x);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
  const W=980, H=848, ctxLayer=canvas(W,H), ctx=ctxLayer.getContext('2d');
  const setBox = (el,x,y,w,h) => {
    Object.assign(el.style,{position:'absolute',left:x/16.72+'%',top:y/9.41+'%',width:w/16.72+'%',height:h/9.41+'%',pointerEvents:'none',display:'block'});
    host.append(el);
  };
  if (getComputedStyle(host).position==='static') host.style.position='relative';
  const plates=['early','mid','late','pressure-peak'].map((k,i) => {
    const img=new Image();
    img.alt=''; img.draggable=false;
    img.style.opacity=i?'0':'1';
    setBox(img,0,0,1672,941);
    img.src='assets/vessel-'+k+'.webp';
    return img;
  });
  ctxLayer.setAttribute('aria-hidden','true');
  setBox(ctxLayer,535,40,W,H);
  if(!ctx) return function(mode,n) {
    const which=mode==='pressure'?3:mode==='years'?Math.round(2*clamp(n)):n;
    plates.forEach((p,i)=>p.style.opacity=i===which?'1':'0');
  };
  // Row pairs are the far and near edges of the oblique cut, ordered downstream.
  const traces=[
    [[705,179,803,246],[609,209,751,333],[509,239,659,418],[395,284,545,514],[281,352,451,641],[194,439,378,714],[141,539,310,754],[130,641,250,770],[158,725,201,767],[183,752,183,752]],
    [[695,157,804,238],[601,181,754,303],[501,217,657,377],[389,269,553,454],[268,353,445,552],[187,435,406,670],[131,534,316,748],[121,641,252,770],[150,723,201,767],[182,751,182,751]],
    [[695,154,779,211],[601,183,731,274],[500,217,635,335],[389,270,536,398],[268,353,430,464],[187,435,365,551],[131,534,328,647],[121,641,267,730],[150,723,208,767],[182,751,182,751]],
    [[730,124,858,222],[626,147,797,316],[510,192,710,395],[394,244,597,488],[262,332,497,611],[170,427,434,710],[119,534,333,781],[105,653,254,803],[136,746,184,797],[164,787,164,787]]
  ];
  let section, rim, underlay, cells=[];
  function at(t,r) {
    const u=clamp(t)*(section.length-1), k=Math.min(Math.floor(u),section.length-2), p=section[k], q=section[k+1];
    return [mix(mix(p[0],p[2],r),mix(q[0],q[2],r),u-k),
            mix(mix(p[1],p[3],r),mix(q[1],q[3],r),u-k)];
  }
  function edge(a,b) {
    const path=new Path2D();
    const poly=section.map((_,i)=>at(i/(section.length-1),a)).concat(section.map((_,i)=>at(i/(section.length-1),b)).reverse());
    path.moveTo(...poly[0]);
    for(let i=1;i<poly.length-1;i++){
      const p=poly[i], q=poly[i+1];
      path.quadraticCurveTo(...p,(p[0]+q[0])/2,(p[1]+q[1])/2);
    }
    path.lineTo(...poly.at(-1)); path.closePath();
    return path;
  }
  // Replace the motionless central stream, preserving the original wall and floor.
  const bed=canvas(W,H), b=bed.getContext('2d');
  const veil=canvas(200,174), vctx=veil.getContext('2d');
  const mist=vctx.createImageData(200,174);
  let seed=5138;
  for(let i=0;i<mist.data.length;i+=4) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const shade=seed>>>24;
    mist.data[i]=shade;
    mist.data[i+1]=shade*.35;
    mist.data[i+2]=shade*.23;
    mist.data[i+3]=255;
  }
  vctx.putImageData(mist,0,0);
  function geometry(x,press) {
    const k=x<1?0:1;
    section=press?traces[3]:traces[k].map((row,i)=>row.map((v,j)=>mix(v,traces[k+1][i][j],x-k)));
    rim=edge(.005,.995);
    b.clearRect(0,0,W,H);
    const fill=b.createLinearGradient(750,213,180,730);
    for(const [offset,c] of [[0,'#160204'],[.28,'#370608'],[.58,'#561111'],[.87,'#6d1717'],[1,'#94312c']])fill.addColorStop(offset,c);
    b.fillStyle=fill;
    // Graduated opacity maintains the raised, irregular texture of the cutaway.
    for(let i=0;i<13;i++){
      b.globalAlpha=.17;
      b.fill(edge(.015+i*.021,.995-i*.012));
    }
    b.globalAlpha=1;
    b.save(); b.globalCompositeOperation='destination-in';
    const ends=b.createLinearGradient(750,213,180,730);
    ends.addColorStop(0,'#0000'); ends.addColorStop(.085,'#000');
    ends.addColorStop(.86,'#000'); ends.addColorStop(1,'#0000');
    b.fillStyle=ends; b.fillRect(0,0,W,H);
    b.globalCompositeOperation='source-atop'; b.globalAlpha=.09;
    b.drawImage(veil,0,0,W,H);
    b.restore();
    underlay=bed;
  }
  // Sample real cell surfaces from the supplied illustration, with an elliptical silhouette.
  function texture(cx,cy,rx,ry,angle) {
    const layer=canvas(140,140), c=layer.getContext('2d');
    c.translate(70,70);
    c.beginPath(); c.ellipse(0,0,rx*.91,ry*.91,0,0,2*Math.PI); c.clip();
    c.rotate(-angle);
    c.drawImage(plates[0],535+cx-70,40+cy-70,140,140,-70,-70,140,140);
    return layer;
  }
  // Enlarged particles for this diagram. Illuminate the lipid core and its
  // phospholipid mantle independently, then rotate the apoprotein with flow.
  function lipid() {
    const orb=canvas(160,160), c=orb.getContext('2d');
    c.translate(80,80);
    function ball(x,y,r,colors) {
      const g=c.createRadialGradient(x-r*.45,y-r*.52,0,x,y,r);
      for(const [u,color] of colors)g.addColorStop(u,color);
      c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
    }
    ball(0,0,79,[[0,'#fff7cd'],[.56,'#ffbd6760'],[1,'#ffae3600']]);
    ball(0,0,52,[[0,'#fff5c4'],[.35,'#fbae42'],[.65,'#d57221'],[.84,'#bd4919'],[.94,'#faa343'],[1,'#ffe3b4']]);
    const pearl=[[0,'#fffdef'],[.26,'#fff9d5'],[.57,'#ffca88'],[.89,'#be5322'],[1,'#ffc77b']];
    for(let i=0;i<112;i++) {
      const a=i*2.399963,d=51*Math.sqrt((i+.55)/112),x=Math.cos(a)*d,y=Math.sin(a)*d;
      c.globalAlpha=.34+.64*d*d/2601;
      ball(x,y,4+(i%3)*.86,pearl);
    }
    c.globalAlpha=1;
    c.beginPath();c.moveTo(-38,32);c.bezierCurveTo(-35,-6,7,30,8,-7);c.bezierCurveTo(9,-26,31,-13,33,-35);
    c.lineCap='round';c.strokeStyle='#9637108d';c.lineWidth=12;c.stroke();
    c.strokeStyle='#ffbd84';c.lineWidth=9;c.stroke();
    c.translate(-1.25,-2);c.strokeStyle='#ffe5c1';c.lineWidth=4;c.stroke();
    return orb;
  }
  const particle=lipid();
  function dot(t,r,size,opacity,angle) {
    const [x,y]=at(t,r);
    ctx.save();ctx.globalAlpha=clamp(opacity);
    ctx.translate(x,y);
    ctx.save();ctx.rotate(angle);ctx.drawImage(particle,-size,-size,2*size,2*size);ctx.restore();
    const spec=ctx.createRadialGradient(-.27*size,-.31*size,0,-.27*size,-.31*size,.34*size);
    spec.addColorStop(0,'#ffffff');spec.addColorStop(.38,'#fffad2b8');spec.addColorStop(1,'#fffac900');
    ctx.globalCompositeOperation='screen';ctx.fillStyle=spec;ctx.fillRect(-size,-size,size*2,size*2);
    ctx.restore();
  }
  const lanes=[.30,.57,.77,.42,.64,.39,.73,.54,.27,.65,.46,.77,.31,.57,.42,.69,.34,.72,.50];
  function stream(time,beat) {
    ctx.save(); ctx.clip(rim);
    const flow=time*.148-.0065*Math.sin((beat-.24)*6.2832);
    // Each lane has a small, independent distance offset. The axial flow never stops.
    for(let i=0;i<lanes.length;i++) {
      const t=cycle(i/lanes.length+flow*(i<6?.83:1));
      const r=lanes[i]+.036*Math.sin(9*t+4*i);
      const [x,y]=at(t,r);
      const size=(.55+.68*t)*(i<6?.75:.98);
      ctx.save(); ctx.translate(x,y);
      ctx.rotate(.64*Math.sin(i*3.9+t*7)+.5*Math.sin(i*2.34));
      ctx.globalAlpha=(i<6?.45:.68+.4*t)*ease(t/.15)*ease((.902-t)/.18);
      const s=70*size;
      ctx.drawImage(cells[i%cells.length],-s,-s,2*s,2*s);
      ctx.restore();
    }
    ctx.restore();
  }
  function pulse(beat,amount,press) {
    ctx.save();
    const path=beat*1.72-.4;
    if(path<1.3){
      const [x,y]=at(clamp(path),.5);
      const glow=ctx.createRadialGradient(x,y,18,x,y,press?260:212);
      glow.addColorStop(0,'#ffa781'); glow.addColorStop(1,'#ffa78100');
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha=(press?.12+.23*amount:.07)*ease((path+.35)/.45)*ease((1.3-path)/.38);
      ctx.fillStyle=glow; ctx.fillRect(x-265,y-265,530,530);
    }
    ctx.restore();
    if(!press)return;
    // Arrows indicate load normal to the vessel, not a change in heart rate.
    ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round';
    for(const t of [.23,.414,.598]) {
      const strength=Math.pow(Math.max(0,Math.cos((beat-.17-t*.35)*6.2832)),2);
      for(const sign of [-1,1]) {
        const [x0,y0]=at(t,0),[x1,y1]=at(t,1);
        const len=Math.hypot(x1-x0,y1-y0);
        const dist=(12+amount*32)*(1+.72*strength);
        const tip=(len*.5)-5+strength*13;
        ctx.save(); ctx.translate((x0+x1)*.5,(y0+y1)*.5);
        ctx.rotate(Math.atan2(y1-y0,x1-x0)+(sign===1?0:Math.PI));
        ctx.beginPath(); ctx.moveTo(tip-dist,0); ctx.lineTo(tip,0);
        const wing=6+3*amount;
        ctx.moveTo(tip-wing,-wing*.75);ctx.lineTo(tip,0);ctx.lineTo(tip-wing,wing*.75);
        ctx.globalAlpha=.4+.35*amount+.25*strength;
        ctx.strokeStyle='#792515'; ctx.lineWidth=5+amount*2; ctx.stroke();
        ctx.strokeStyle='#fff3d9';ctx.lineWidth=2.1+1.4*amount;ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function lipids(time,stage) {
    const beat=time/.92,flow=time*.158-.0063*Math.sin((beat-.24)*6.2832);
    ctx.save();ctx.clip(rim);
    // The retention zone is lit from inside. The glow tracks the inner edge
    // of the endothelium as plaque encroaches upon the lumen.
    const glow=ease(stage)*(.84+.14*Math.cos(beat*6.2832));
    if(glow>0){
      ctx.save();ctx.globalCompositeOperation='screen';
      for(let i=0;i<5;i++){
        const [x,y]=at(.32+i*.055,.97);
        const g=ctx.createRadialGradient(x,y,0,x,y,76);
        g.addColorStop(0,'#ffb454');g.addColorStop(1,'#ed682400');
        ctx.globalAlpha=.24*glow;ctx.fillStyle=g;ctx.fillRect(x-77,y-77,154,154);
      }
      ctx.restore();
    }
    for(let i=0;i<25;i++){
      const far=i>=11, t=cycle(i*.381966+flow*(far?.79:1));
      const r=.51+.29*Math.sin(i*8+t*3)+.04*Math.sin(t*12-i*3);
      const size=(9+14*t)*(far?.42+.23*cycle(i*.74):.86+.22*cycle(i*.618));
      const strength=(far?.55:.99)*ease(t/.16)*ease((.897-t)/.16);
      dot(t,r,size,strength,i+time*.6*Math.cos(4*i)+.18*Math.sin(beat*3+i));
    }
    ctx.restore();
    if(stage<=0)return;
    // As the deposit matures, the individually enlarged particles dissolve
    // into the existing texture of the lesion. No abrupt size changes.
    for(let i=0;i<15;i++){
      const t=.281+.282*cycle(i*.618);
      const u=ease((stage*1.78-i*.054)/1.03);
      if(u<=0)continue;
      const lateral=mix(.55+.19*Math.sin(i),1.047+.049*Math.cos(i*1.4),u);
      const opacity=ease(u*4)*(.92-.11*u)*(1-ease((stage-1.16-.12*Math.sin(i))/.71));
      dot(t-.137*(1-u),lateral,15.9-i%3*1.35,opacity,i*2+u*3);
    }
  }
  let mode='years', value=0, phase=0, last=0, elapsed=0, running=0, inFrame=true, geomKey='';
  function visible() {
    if(document.hidden||!inFrame||!host.isConnected)return false;
    if(host.checkVisibility)return host.checkVisibility({opacityProperty:true,visibilityProperty:true,checkOpacity:true,checkVisibilityCSS:true});
    for(let n=host;n&&n!==document.body;n=n.parentElement){
      const st=getComputedStyle(n);
      if(st.display==='none'||st.visibility==='hidden'||st.opacity==='0')return false;
    }
    return true;
  }
  function render(now) {
    running=0;
    if(!host.drawing&&!visible()){last=0;return}
    const dt=last?Math.min(.1,(now-last)*.001):0;
    last=now;
    if(!reduced.matches)elapsed+=dt;
    const press=mode==='pressure', lipo=mode==='lipids';
    if(reduced.matches) phase=value;
    else if(lipo)phase+=Math.sign(value-phase)*Math.min(Math.abs(value-phase),dt*.81);
    else phase=mix(phase,value,1-Math.exp(-dt*(press?17:9)));
    if(Math.abs(phase-value)<.001)phase=value;
    const progress=press?0:lipo?(.19*ease(phase)+1.81*ease(phase-1)):2*phase;
    const k=Math.round(progress*100)+(press?1000:0);
    if(geomKey!==k) {
      geomKey=k; geometry(progress,press);
      plates[1].style.opacity=String(clamp(progress));
      plates[2].style.opacity=String(clamp(progress-1));
      plates[3].style.opacity=String(+press);
    }
    ctx.clearRect(0,0,W,H);
    if(cells.length) {
      ctx.drawImage(underlay,0,0);
      stream(elapsed,cycle(elapsed/.92));
    }
    pulse(reduced.matches?.31:cycle(elapsed/.92),phase,press);
    if(lipo)lipids(elapsed,phase);
    if(!reduced.matches)running=requestAnimationFrame(render);
  }
  function wake() {
    if(!host.drawAt&&!running&&!document.hidden&&inFrame)running=requestAnimationFrame(render);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{inFrame=entry.isIntersecting;wake()}).observe(host);
  }
  // A scene may be hidden with opacity alone, which IntersectionObserver ignores.
  if('MutationObserver' in window) {
    const watch=new MutationObserver(wake);
    for(let n=host;n;n=n.parentElement)watch.observe(n,{attributes:true,attributeFilter:['class','style','hidden','aria-hidden']});
  }
  document.addEventListener('visibilitychange',wake);
  document.addEventListener('transitionend',wake);
  reduced.addEventListener?.('change',wake);
  function prepare() {
    if(!plates[0].naturalWidth)return;
    cells=[texture(285,675,59,42,-.5),texture(359,495,54,40,.02),texture(274,581,47,30,.31),texture(486,485,39,22,-.24)];
    wake();
  }
  if(new URLSearchParams(location.search).has('render')){
    host.drawAt=(t,frac)=>{cancelAnimationFrame(running);running=last=0;phase=frac;elapsed=t;host.drawing=true;render(t*1000);host.drawing=false;cancelAnimationFrame(running);running=0};
  }
  if(plates[0].complete)prepare(); else plates[0].addEventListener('load',prepare,{once:true});
  wake();
  return function setState(next,n) {
    const v=next==='pressure'?clamp((n-110)/60):next==='lipids'?clamp(n/2)*2:clamp(n);
    if(next!==mode || !visible())phase=v;
    value=v; mode=next; wake();
  };
};
