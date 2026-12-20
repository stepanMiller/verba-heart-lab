/* Scene 10. Transparent teaching overlay for the 768 x 512 profile in objects.webp.
   The timings distinguish perfused territory from compromised branches.
   They do not encode patient velocity, oxygen saturation or infarct volume. */
window.brainInit = function brainInit(host) {
  if (host._brainStage) return host._brainStage;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none';
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const min = Math.min, max = Math.max;
  const clamp = x => min(1, max(0, x));
  const ease = x => (x = clamp(x), x * x * (3 - 2 * x));
  const lerp = (a, b, f) => a + (b - a) * f;
  const TAU = Math.PI * 2;
  const arteries = [];

  // Cardinal splines pass through each hand-traced point. The third coordinate is
  // the width in the source photograph. Daughter vessels inherit the wave phase.
  function branch(parent, coords, blocked = false, opacity = 1) {
    let d = 0;
    if (parent) {
      let closest = Infinity;
      for (const p of parent) {
        const delta = Math.hypot(coords[0] - p.x, coords[1] - p.y);
        if (delta < closest) { closest = delta; d = p.d; }
      }
    }
    const pts = [];
    function sample(i, k, t) {
      const a = coords[max(i - 3, 0) + k], b = coords[i + k];
      const c = coords[i + 3 + k], e = coords[min(i + 6, coords.length - 3) + k];
      return b + 0.5 * t * ((c - a) + t * (2*a - 5*b + 4*c - e + t * (3*b - a - 3*c + e)));
    }
    for (let i = 0; i < coords.length - 3; i += 3) {
      const n = Math.ceil(Math.hypot(coords[i] - coords[i+3], coords[i+1] - coords[i+4]) / 1.1);
      for (let j = i ? 1 : 0; j <= n; j++) {
        const x = sample(i, 0, j/n), y = sample(i, 1, j/n);
        const last = pts[pts.length - 1];
        if (last) d += Math.hypot(x - last.x, y - last.y);
        pts.push({x,y,w:sample(i,2,j/n),d});
      }
    }
    pts.forEach((p, i) => {
      const a = pts[max(0,i-1)], b = pts[min(pts.length-1,i+1)];
      const r = .5 * p.w / Math.hypot(b.x-a.x,b.y-a.y);
      p.nx = (b.y-a.y) * r; p.ny = (a.x-b.x) * r;
    });
    arteries.push({pts, blocked, opacity});
    return pts;
  }

  const neck = branch(null,[535,429,.1, 533.5,401,4.5, 533,355,5, 538,308,6, 547,281,7, 557,263,7, 564,241,7.5],false,.58);
  const trunk = branch(neck,[564,241,7, 561,224,7.2, 550,210,6.4, 527,196,5.9, 508,185,6.4, 497,175,6, 491,162,5.8]);
  const temporal = branch(neck,[564,241,4.4, 577,227,4, 585,208,5.3, 583,192,5.2, 575,181,4.5, 566,175,4, 550,172,3.8, 534,176,2.7, 526,183,1.4, 525,194,.5],false,.91);
  const tail = branch(temporal,[578,184,3.1, 595,182.4,3.4, 610,185,3.3, 627,196,2.3, 643,203,1.5, 655,211,.45],false,.84);
  branch(tail,[610,185,2.5, 626,180,2.1, 645,180,1.6, 656,175,.8, 665,162,.2],false,.83);
  branch(temporal,[567,175,3, 578,169,2.6, 589,157,2.3, 595,143,2, 606,136,1.1, 624,132,.3],false,.85);
  branch(temporal,[578,228,2, 599,220,1.7, 612,214,1.1, 629,212,.25],false,.66);
  branch(temporal,[549,172,1.9, 551,160,1.6, 547,155,1.15, 538,147,.2],false,.7);
  branch(trunk,[497,175,3, 479,178,2.2, 469,178,1.6, 455,185,1, 439,191,.2],false,.8);
  const front = branch(trunk,[491,162,5, 480,152,4.2, 463,142,3.8, 453,134,3.4, 443,122,3, 432,117,2.4, 419,114,2.2, 403,117,1.5, 390,126,1, 380,130,.2]);
  branch(front,[432,117,2.2, 421,101,2.1, 421,80,1.9, 429,63,1.4, 441,56,.4],false,.88);
  branch(front,[443,122,2.3, 443,108,2.1, 446,97,1.8, 448,78,1.1, 457,68,.2],false,.9);
  branch(trunk,[491,162,3.6, 487,143,3, 481,131,2.6, 476,109,1.8, 467,97,.3],false,.85);
  const feed = branch(trunk,[491,162,5.7, 494,154,5.4, 500,148,5, 510.8,142.8,5]);
  const vertex = branch(feed,[495,153,3.6, 500,132,3.3, 500,105,3.8, 506,91,4.7, 518,81,3.1, 530,68,2.3, 539,53,1.8, 551,48,1, 567,47,.2]);
  branch(vertex,[506,91,2.5, 506,74,2.1, 505,62,1.7, 509,51,1.1, 521,43,.16],false,.82);
  const top = branch(feed,[510.8,142.8,5, 522,136,4.8, 535,124,4.3, 543,108,3.8, 551,95,3.2, 571,84.5,3, 591,83,2.6, 606,85,2.2, 620,93,1.6, 634,101,.35],true);
  const side = branch(top,[522,136,2.8, 539,134,2.6, 558,131,2.5, 577,116,2.2, 593,111,2, 614,112,1.55, 631,118,.32],true);
  branch(top,[571,84.5,2.6, 580,72,2.25, 586,60,1.65, 600,56,.85, 611,60,.16],true);
  branch(top,[546,103,2.1, 546,88,1.8, 551,78,1.25, 563,72,.2],true);
  branch(side,[575,118,1.9, 578,104,1.45, 591,97,.3],true);

  function ribbon(pts, width, color, opacity, off = 0, start = 0, end = pts.length) {
    if (end - start < 2 || opacity < .004) return;
    ctx.beginPath();
    for (let i=start; i<end; i++) {
      const p=pts[i], w=p.amplitude * width + off;
      ctx.lineTo(p.x+w*p.nx, p.y+w*p.ny);
    }
    for (let i=end-1; i>=start; i--) {
      const p=pts[i], w=off-p.amplitude * width;
      ctx.lineTo(p.x+w*p.nx, p.y+w*p.ny);
    }
    ctx.closePath();
    ctx.fillStyle=color;
    ctx.globalAlpha=opacity;
    ctx.fill();
  }

  function blood(t, block) {
    for (const {pts,blocked,opacity} of arteries) {
      const perfusion = blocked ? 1 - block : 1;
      for (const p of pts) {
        // Widen briefly with each travelling pressure wave.
        const v = (t * 212 - p.d + 2065) % 200 - 65;
        p.amplitude = 1 + perfusion * .21 * ease((66 - Math.abs(v-35))/60);
        p.phase = v;
      }
      ribbon(pts,1.07,'#822015', .34*opacity*perfusion);
      if (blocked && block) {
        ribbon(pts,1.28,'#c19783', .63*block);
        ribbon(pts,.67,'#70483c', .27*block);
      }
      if (perfusion < .01) continue;
      // The flow is a travelling, tapered reflection, not a trail of particles.
      let start=pts.length, end=0;
      for (let i=0; i<pts.length; i++) {
        const p=pts[i];
        const u = (p.phase - 25) / 39;
        p.amplitude = Math.pow(max(0, 1-u*u),2);
        if (p.amplitude > 0) {
          start=min(start,max(0,i-1)); end=min(pts.length,i+2);
        }
      }
      // Warm scattering around the travelling peak follows the same branch
      // as the reflection. Both cease downstream when the branch occludes.
      const light=opacity*perfusion;
      ribbon(pts,3.75,'#ffbc72',.089*light,0,start,end);
      ribbon(pts,2.39,'#ffac54',.139*light,0,start,end);
      ribbon(pts,1.49,'#ff8c4a',.204*light,0,start,end);
      ribbon(pts,1.07,'#db3b20',.71*light,0,start,end);
      ribbon(pts,.75,'#ffa15a',.8*light,-.075,start,end);
      ribbon(pts,.49,'#ffcb83',.93*light,-.15,start,end);
      ribbon(pts,.195,'#fff3ca',.95*light,-.24,start,end);
    }
  }

  function territory(x) {
    if (x <= .001) return;
    ctx.save();
    ctx.translate(566,98);
    ctx.rotate(-.43);
    ctx.scale(1.48,.96);
    const tone=ctx.createRadialGradient(-6,2,3, 0,0,52);
    tone.addColorStop(0,'#4a443f');
    tone.addColorStop(.43,'#595450');
    tone.addColorStop(.69,'rgba(83,79,77,.76)');
    tone.addColorStop(.90,'rgba(95,85,75,.2)');
    tone.addColorStop(1,'rgba(105,90,75,0)');
    ctx.fillStyle=tone; ctx.globalAlpha=.59*x;
    ctx.fillRect(-54,-54,108,108);
    ctx.restore();
  }

  function embolus(b,t) {
    if (b <= .001) return;
    ctx.save();
    ctx.translate(510.8,142.8);
    ctx.rotate(-.49);
    ctx.globalAlpha = b;
    ctx.scale(.45+.55*b,.67+.33*b);
    const clot = ctx.createRadialGradient(-1,-1.8,.1,0,0,6);
    clot.addColorStop(0,'#be4937');clot.addColorStop(.31,'#8a211e');
    clot.addColorStop(.72,'#551115');clot.addColorStop(1,'#330d12');
    ctx.fillStyle=clot;
    ctx.beginPath();ctx.moveTo(-6,.2);
    ctx.bezierCurveTo(-6,-2,-4,-2.9,-2.4,-2.65);
    ctx.bezierCurveTo(.2,-3.3,4,-2.9,5,-1.3);
    ctx.bezierCurveTo(7,1,4.2,3.1,1.9,2.7);
    ctx.bezierCurveTo(-1.6,3.4,-5.7,2.8,-6,.2);
    ctx.fill();
    ctx.lineWidth=.56; ctx.strokeStyle='rgba(85,13,14,.85)';ctx.stroke();
    // An annotation ring stays distinct from the underlying microvasculature.
    const r=14.6 + (1-b)*11;
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);
    ctx.strokeStyle='rgba(85,27,16,.52)';ctx.lineWidth=2;ctx.stroke();
    ctx.strokeStyle='#fff2d1';ctx.lineWidth=1.15;ctx.stroke();
    if (!reduce.matches) {
      const f=(t/2.65)%1;
      ctx.globalAlpha=.55*b*(1-f)*(1-f);
      ctx.beginPath();ctx.arc(0,0,r+f*12,0,TAU);
      ctx.strokeStyle='#fff0cd';ctx.lineWidth=.9;ctx.stroke();
    }
    ctx.restore();
  }

  let stage=0, startBlock=0, startZone=0, block=0, zone=0, changed=0;
  let frame=0, clock=.5, last=0, visible=true;
  function paint() {
    ctx.setTransform(canvas.width/768,0,0,canvas.height/512,0,0);
    ctx.clearRect(0,0,768,512);
    territory(zone);
    blood(clock,block);
    embolus(block,clock);
    ctx.globalAlpha=1;
  }
  function step(ts) {
    frame=0;
    if (!visible || document.hidden || !host.isConnected) return;
    if (!host.getClientRects().length ||
        (host.checkVisibility && !host.checkVisibility({opacityProperty:true,visibilityProperty:true}))) {
      last=0;
      return;
    }
    if (reduce.matches) {
      block=+(stage>0);zone=+(stage===2);paint();return;
    }
    if (!last || ts-last>=30) {
      if(last) clock+=min(.08, (ts-last)/1000);
      last=ts;
      const delta=clock-changed;
      block=lerp(startBlock,+(stage>0),ease(delta/.58));
      const delay=stage===2 ? .55*(1-startBlock) : 0;
      zone=lerp(startZone,+(stage===2),ease((delta-delay)/(stage===2?1.7:.68)));
      paint();
    }
    frame=requestAnimationFrame(step);
  }
  function wake() {
    if (!host.drawAt && !frame && visible && !document.hidden) frame=requestAnimationFrame(step);
  }
  function resize() {
    const rect=host.getBoundingClientRect();
    if(!rect.width) return;
    const w=Math.min(2304, Math.max(768,Math.round(rect.width*(window.devicePixelRatio||1))));
    if(canvas.width!==w) {canvas.width=w;canvas.height=Math.round(w*2/3)}
    last=0;wake();
  }
  if (window.IntersectionObserver) new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible) resize();
    else {cancelAnimationFrame(frame);frame=0;last=0}
  }).observe(host);
  if(window.ResizeObserver) new ResizeObserver(resize).observe(host);
  else window.addEventListener('resize',resize);
  // Handles stacked slides that fade by a class change without leaving the viewport.
  const observer = new MutationObserver(wake);
  for(let el=host;el;el=el.parentElement) {
    observer.observe(el,{attributes:true,attributeFilter:['class','hidden','aria-hidden','style']});
    el.addEventListener('transitionend',wake);
    el.addEventListener('animationend',wake);
  }
  document.addEventListener('visibilitychange',wake);
  if(reduce.addEventListener) reduce.addEventListener('change',wake);
  else if(reduce.addListener) reduce.addListener(wake);
  host._brainStage = n => {
    const next = n===2 ? 2 : n===1 ? 1 : 0;
    if (next!==stage) {
      startBlock=block;startZone=zone;stage=next;changed=clock;last=0;
    }
    wake();
  };
  if(new URLSearchParams(location.search).has('render')){
    host.drawAt=(t,b,z)=>{cancelAnimationFrame(frame);clock=t;block=b;zone=z;frame=0;paint()};
  }
  resize();
  return host._brainStage;
};
