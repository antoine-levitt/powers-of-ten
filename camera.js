// Positions and extents in metres, screen distances in CSS pixels.
class Camera {
  constructor(scene) {
    this.scene = scene;
    this.z = 0;
  }
  resize(w, h) {
    // Keep the physical span of the short side across a phone rotation.
    // At home, refit the whole specimen to the new viewport instead.
    const wide=this.z<0 && this.z===this.minZoom;
    const span=this.z!==0 && this.pixel*Math.min(this.w,this.h);
    this.w = w;
    this.h = h;
    this.base = this.scene.fit ?
      Math.max(this.scene.width/(w*.91),this.scene.height/(h*.79)) :
      Math.min(this.scene.width/w,this.scene.height/h);
    if(wide) this.z=this.minZoom;
    else if(span) this.z=Math.max(this.minZoom,Math.min(this.maxZoom,Math.log10(this.base*Math.min(w,h)/span)));
    if (!this.centre) this.centre = this.home;
  }
  get home() {
    const {width, height, focus} = this.scene;
    if(this.scene.fit) return {x:focus,y:height/2};
    const inset = this.w * this.base / 2;
    return {x: Math.max(inset, Math.min(width - inset, focus)), y: height / 2};
  }
  // The familiar specimen framing stays at zero. An enclosing scene
  // extends the range below it without changing the existing zoom scale.
  get minZoom() {
    return this.scene.overview ? Math.min(0,Math.log10(this.base/this.scene.overview(this.w,this.h))) : 0;
  }
  get forestZoom() {
    return this.scene.woodland ? Math.log10(this.base/this.scene.woodland(this.w,this.h)) : this.minZoom;
  }
  get maxZoom() { return this.scene.maxZoom ?? 3; }
  get pixel() { return this.base * 10 ** -this.z; }
  get middle() { return {x:this.w / 2, y:this.h / 2}; }
  world({x,y}) {
    const t=this.scene.globe?.curvature(this.pixel);
    if(t) return this.scene.globe.offset(this.centre,(x-this.w/2)*this.pixel,(y-this.h/2)*this.pixel,false,t);
    return {site:this.centre.site,x:this.centre.x + (x - this.w / 2) * this.pixel,
            y:this.centre.y + (y - this.h / 2) * this.pixel};
  }
  screen(point) {
    const globe=this.scene.globe,t=globe?.curvature(this.pixel);
    const {x,y}=globe ? globe.relative(point,this.centre.site) : point;
    if(t) {
      const q=globe.screen(this.centre,{x,y},t);
      return {x:this.w/2+q.x/this.pixel,y:this.h/2+q.y/this.pixel};
    }
    return {x:this.w / 2 + (x - this.centre.x) / this.pixel,
            y:this.h / 2 + (y - this.centre.y) / this.pixel};
  }
  // Put a fixed world point under the current pointer or pinch midpoint.
  place(anchor, pointer, z) {
    this.z = Math.max(this.minZoom, Math.min(this.maxZoom, z));
    const {width,height,extent,globe} = this.scene;
    if(globe) {
      const dx=(pointer.x-this.w/2)*this.pixel,dy=(pointer.y-this.h/2)*this.pixel;
      const t=globe.curvature(this.pixel);
      if(t) this.centre=globe.offset(globe.absolute(anchor),dx,dy,true,t);
      else this.centre=globe.place(anchor,dx,dy,this.pixel,this.centre.site ?? this.lastPlot);
      // Keep one nearby stand through a zoom reversal. A different
      // camera (including a search preview) has its own independent plot.
      if(this.centre.site?.habitat) this.lastPlot=this.centre.site;
      else if(this.lastPlot) {
        const p=globe.absolute(this.centre);
        if(t || Math.hypot(p.x-this.lastPlot.x,p.y-this.lastPlot.y)>100) this.lastPlot=null;
      }
      return;
    }
    const min=extent?.min ?? {x:0,y:0},max=extent?.max ?? {x:width,y:height};
    this.centre = {
      x: Math.max(min.x, Math.min(max.x, anchor.x - (pointer.x - this.w / 2) * this.pixel)),
      y: Math.max(min.y, Math.min(max.y, anchor.y - (pointer.y - this.h / 2) * this.pixel))
    };
  }
  get viewport() {
    // A renderer receives a tangent plane. The globe shader performs
    // the same spherical projection as screen() and world().
    const {x,y}=this.centre,w=this.w*this.pixel/2,h=this.h*this.pixel/2;
    return {min:{x:x-w,y:y-h},max:{x:x+w,y:y+h},pixel:this.pixel,site:this.centre.site};
  }
}

// Share the expensive specimen caches with the comparison canvases. Only
// the interactive canvas gets a lower-resolution preview during a gesture.
function interactiveRenderer(canvas,draw,previewWhen,{budget=420000,reuse=false}={}) {
  const output=canvas.getContext('2d',{alpha:false});
  const preview=document.createElement('canvas');
  const draft=preview.getContext('2d',{alpha:false});
  let pending;
  // A full-screen sampler can submit one short step at a time. A new
  // camera move cancels the very next step, including the final blit.
  // drawTo remains synchronous for exports and comparisons.
  function defer(step) {
    function resume() {
      const stop=performance.now()+5;
      do {
        if(step()) return;
      } while(performance.now()<stop);
      pending=setTimeout(resume,0);
    }
    pending=setTimeout(resume,0);
  }
  // During a gesture, translate and scale one overscanned image until
  // the viewport outgrows it. Always sample from the original render, so
  // a sequence of small adjustments never accumulates blur or drift.
  let cached;
  function render(viewport,dpr,moving,trace) {
    clearTimeout(pending);
    const {width,height}=canvas;
    if(!moving || !previewWhen(viewport)) {
      cached=null;
      return draw(output,{...viewport,defer},dpr,trace);
    }
    const {min,pixel,hideCoverage}=viewport;
    const margin=reuse ? .13 : 0;
    const pixels=typeof budget==='function' ? budget(viewport) : budget;
    const factor=Math.min(1,Math.sqrt(pixels/(width*height))/(1+2*margin));
    if(factor===1 && !reuse) return draw(output,viewport,dpr,trace);
    const w=Math.ceil(width*factor*(1+2*margin)),h=Math.ceil(height*factor*(1+2*margin));
    let rect;
    if(reuse && cached && cached.site===viewport.site && cached.factor===factor && cached.dpr===dpr && cached.width===width && cached.height===height &&
       cached.hideCoverage===hideCoverage && cached.trace===trace) {
      const ratio=cached.pixel/pixel;
      if(ratio>=.81 && ratio<=1.23) {
        const s=dpr*factor/cached.pixel;
        const x=(min.x-cached.x)*s,y=(min.y-cached.y)*s;
        const sw=width*factor/ratio,sh=height*factor/ratio;
        if(x>=0 && y>=0 && x+sw<=w && y+sh<=h) rect=[x,y,sw,sh];
      }
    }
    if(!rect) {
      if(preview.width!==w || preview.height!==h) {
        preview.width=w;
        preview.height=h;
      }
      const dx=width*margin/dpr*pixel,dy=height*margin/dpr*pixel;
      const x=min.x-dx,y=min.y-dy;
      const padded=reuse ? {...viewport,min:{x,y},max:{x:viewport.max.x+dx,y:viewport.max.y+dy}} : viewport;
      draw(draft,padded,dpr*factor,trace,true);
      cached={site:viewport.site,width,height,dpr,factor,hideCoverage,trace,x,y,pixel};
      rect=[width*factor*margin,height*factor*margin,width*factor,height*factor];
    }
    output.resetTransform();
    output.drawImage(preview,...rect,0,0,width,height);
    pending=setTimeout(()=>{
      cached=null;
      draw(output,{...viewport,defer,hasPreview:true},dpr,trace);
    },75);
  }
  render.drawTo=draw;
  render.cancel=()=>{
    cached=null;
    clearTimeout(pending);
    preview.width=preview.height=0;
  };
  return render;
}
