// Deterministic fields in physical coordinates. A surface supplies a row
// sampler that writes RGBA directly. Only the sample count varies with
// device and gesture state. Picking never reads the raster.
const terrain=(()=>{
  const fraction=x=>x-Math.floor(x);
  const clip=x=>x<0?0:x>1?1:x;
  const ease=x=>x*x*(3-2*x);
  function hash(x,y) {
    let n=Math.imul(x,0x1f123bb5)^Math.imul(y,0x5f356495)^0x69a1f34d;
    n=Math.imul(n^(n>>>16),0x7feb352d);
    n=Math.imul(n^(n>>>15),0x846ca68b);
    return (n^(n>>>16))>>>0;
  }
  function noise(x,y) {
    const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j);
    const a=hash(i,j)*(1-u)+hash(i+1,j)*u;
    const b=hash(i,j+1)*(1-u)+hash(i+1,j+1)*u;
    return (a+(b-a)*v)/4294967296-.5;
  }

  // Every pass covers the same physical rectangle. Only its sample
  // spacing changes. Keep this calculation identical on both threads.
  function bounds(centre,pixel,width,height,spanX,spanY,limit) {
    const scale=Math.min(1,Math.sqrt(limit/(width*height)));
    const w=Math.ceil(width*scale),h=Math.ceil(height*scale);
    return {w,h,pixel,x0:centre.x-spanX/2,y0:centre.y-spanY/2,dx:spanX/w,dy:spanY/h};
  }

  // Composite layers and exports draw synchronously. An opaque surface
  // can keep its preview while it computes the final image in short runs.
  function raster({preview=38000,full=465000,blend=full}={}) {
    let canvas,scratch;
    return (c,view,dpr,centre,alpha,moving,prepare,overlay,underlay)=>{
      const {width,height}=c.canvas;
      canvas??=document.createElement('canvas');
      const g=canvas.getContext('2d');
      function paint(limit,later) {
        const resolution=view.pixel/dpr;
        const area=bounds(centre,view.pixel,width,height,width*resolution,height*resolution,limit);
        const {w,h,y0,dy}=area;
        const row=prepare(area);
        // A synchronous comparison may use this canvas between steps.
        // Leave the pending frame in its own buffer until it is complete.
        const image=!later && scratch?.width===w && scratch.height===h ?
          scratch : g.createImageData(w,h);
        let j=0;
        function step() {
          row(image.data,j,y0+(j+.5)*dy);
          if(++j<h) return false;
          if(canvas.width!==w || canvas.height!==h) {canvas.width=w;canvas.height=h;}
          g.putImageData(image,0,0);
          // A translucent canopy needs a fresh ground layer for each
          // pass, otherwise the preview remains visible through the gaps.
          underlay?.();
          c.save();c.resetTransform();c.globalAlpha=alpha;
          c.drawImage(canvas,0,0,width,height);
          c.restore();
          // A deferred pass replaces the preview. Its foreground has
          // to be redrawn in the same frame, including on direct links.
          overlay?.();
          if(!later) scratch=image;
          return true;
        }
        if(later) view.defer(step);
        else while(!step()) {}
      }
      // The background of a translucent pass may change before a
      // deferred job finishes. Bound that pass separately in the viewer.
      const limit=view.defer && alpha<1 ? blend : full;
      const later=!moving && view.defer && alpha===1 && view.pixel>=.13e-6 && width*height>preview;
      if(later && !view.hasPreview) paint(preview,false);
      // When most of the view is still satellite imagery, spend
      // proportionally less on the first terrain pass.
      paint(moving ? preview*(.4+.6*alpha) : limit,later);
    };
  }
  // A band is a horizontal interval at a given y, or absent. Join its
  // two edges in opposite order. This handles both a half-plane and a
  // closed pool, including several disjoint intervals on the same row.
  // Return true for a covering material and false for an invisible one.
  function mask(bands,min,step,w,h) {
    const path=new Path2D();
    let visible=false;
    const screen=x=>Math.max(-1,Math.min(w+1,(x-min.x)/step));
    for(const band of bands) {
      let full=true,start=0;
      const right=[];
      function end() {
        for(let i=right.length-1;i>=0;i--) path.lineTo(right[i],start+i);
        if(right.length) path.closePath();
        right.length=0;
      }
      for(let j=0;j<=h;j++) {
        const span=band(min.y+j*step);
        if(!span) {
          full=false;
          end();
          continue;
        }
        const a=screen(span.left),b=screen(span.right);
        if(a>0 || b<w) full=false;
        if(b>0 && a<w) visible=true;
        if(!right.length) {start=j;path.moveTo(a,j);}
        else path.lineTo(a,j);
        right.push(b);
      }
      if(full) return true;
      end();
    }
    return visible && path;
  }
  const scene=(topic,title,...trail)=>({topic,title,trail,layers:[],illustration:true});
  return {fraction,clip,ease,hash,noise,bounds,raster,mask,scene,grainPixel:.034e-6};
})();
