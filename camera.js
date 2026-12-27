// Positions and extents in metres, screen distances in CSS pixels.
class Camera {
  constructor(scene) {
    this.scene = scene;
    this.z = 0;
  }
  resize(w, h) {
    // Keep the physical span of the short side across a phone rotation.
    // At home, refit the whole specimen to the new viewport instead.
    const span=this.z>0 && this.pixel*Math.min(this.w,this.h);
    this.w = w;
    this.h = h;
    this.base = this.scene.fit ?
      Math.max(this.scene.width/(w*.91),this.scene.height/(h*.79)) :
      Math.min(this.scene.width/w,this.scene.height/h);
    if(span) this.z=Math.max(0,Math.min(this.maxZoom,Math.log10(this.base*Math.min(w,h)/span)));
    if (!this.centre) this.centre = this.home;
  }
  get home() {
    const {width, height, focus} = this.scene;
    if(this.scene.fit) return {x:focus,y:height/2};
    const inset = this.w * this.base / 2;
    return {x: Math.max(inset, Math.min(width - inset, focus)), y: height / 2};
  }
  get maxZoom() { return this.scene.maxZoom ?? 3; }
  get pixel() { return this.base * 10 ** -this.z; }
  get middle() { return {x:this.w / 2, y:this.h / 2}; }
  world({x,y}) {
    return {x:this.centre.x + (x - this.w / 2) * this.pixel,
            y:this.centre.y + (y - this.h / 2) * this.pixel};
  }
  screen({x,y}) {
    return {x:this.w / 2 + (x - this.centre.x) / this.pixel,
            y:this.h / 2 + (y - this.centre.y) / this.pixel};
  }
  // Put a fixed world point under the current pointer or pinch midpoint.
  place(anchor, pointer, z) {
    this.z = Math.max(0, Math.min(this.maxZoom, z));
    const {width,height} = this.scene;
    this.centre = {
      x: Math.max(0, Math.min(width, anchor.x - (pointer.x - this.w / 2) * this.pixel)),
      y: Math.max(0, Math.min(height, anchor.y - (pointer.y - this.h / 2) * this.pixel))
    };
  }
  get viewport() {
    return {min:this.world({x:0,y:0}), max:this.world({x:this.w,y:this.h}), pixel:this.pixel};
  }
}

// Share the expensive specimen caches with the comparison canvases. Only
// the interactive canvas gets a lower-resolution preview during a gesture.
function interactiveRenderer(canvas,draw,previewWhen,{budget=420000,warm=[]}={}) {
  const output=canvas.getContext('2d',{alpha:false});
  const preview=document.createElement('canvas');
  const draft=preview.getContext('2d',{alpha:false});
  let pending,idle;
  function prefetch() {
    if(!warm.length || !window.requestIdleCallback) return;
    idle=requestIdleCallback(()=>{
      warm.shift()();
      prefetch();
    });
  }
  prefetch();
  function render(viewport,dpr,moving,trace) {
    clearTimeout(pending);
    const factor=moving && previewWhen(viewport)
      ? Math.min(1,Math.sqrt(budget/(canvas.width*canvas.height))) : 1;
    if(factor===1) return draw(output,viewport,dpr,trace);
    const w=Math.ceil(canvas.width*factor), h=Math.ceil(canvas.height*factor);
    if(preview.width!==w || preview.height!==h) {
      preview.width=w;
      preview.height=h;
    }
    draw(draft,viewport,dpr*factor,trace,true);
    output.resetTransform();
    output.drawImage(preview,0,0,w/factor,h/factor);
    pending=setTimeout(()=>draw(output,viewport,dpr,trace),75);
  }
  render.drawTo=draw;
  render.cancel=()=>{
    clearTimeout(pending);
    if(idle!==undefined) cancelIdleCallback(idle);
    preview.width=preview.height=0;
  };
  return render;
}
