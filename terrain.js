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

  // Composite layers and exports draw synchronously. An opaque surface
  // can keep its preview while it computes the final image in short runs.
  function raster() {
    let canvas,scratch;
    return (c,view,dpr,centre,alpha,moving,prepare)=>{
      const {width,height}=c.canvas;
      canvas??=document.createElement('canvas');
      const g=canvas.getContext('2d');
      function paint(limit,later) {
        const scale=Math.min(1,Math.sqrt(limit/(width*height)));
        const w=Math.ceil(width*scale),h=Math.ceil(height*scale);
        const dx=view.pixel*width/(w*dpr),dy=view.pixel*height/(h*dpr);
        const x0=centre.x-dx*w*.5,y0=centre.y-dy*h*.5;
        const row=prepare({x0,y0,dx,dy,w,h,pixel:view.pixel});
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
          c.save();c.resetTransform();c.globalAlpha=alpha;
          c.drawImage(canvas,0,0,width,height);
          c.restore();
          if(!later) scratch=image;
          return true;
        }
        if(later) view.defer(step);
        else while(!step()) {}
      }
      const preview=38000,full=465000;
      const later=!moving && view.defer && alpha===1 && view.pixel>=.13e-6 && width*height>preview;
      if(later && !view.hasPreview) paint(preview,false);
      paint(moving ? preview : full,later);
    };
  }
  const scene=(topic,title,...trail)=>({topic,title,trail,layers:[],illustration:true});
  return {fraction,clip,ease,hash,noise,raster,scene};
})();
