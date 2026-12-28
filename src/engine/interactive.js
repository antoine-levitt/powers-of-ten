// Share the expensive specimen caches with the comparison canvases. Only
// the interactive canvas gets a lower-resolution preview during a gesture.
function interactiveRenderer(canvas,draw,previewWhen,{budget=420000,reuse=false,refine}={}) {
  const output=canvas.getContext('2d',{alpha:false});
  const preview=document.createElement('canvas');
  const draft=preview.getContext('2d',{alpha:false});
  const sharpBudget=4200000;
  let pending,settle,previous,lastTime=0,slow=false;
  // Measure the displacement of opposite corners as a fraction of
  // the view. A small off-centre zoom moves one much more than the other.
  // Use two thresholds so uneven wheel events don't alternate quality.
  function gentle(v,moving) {
    const now=globalThis.performance?.now()??0,old=previous;
    const elapsed=Math.max(12,Math.min(40,now-lastTime));
    previous=v;
    lastTime=now;
    if(!moving || !old || old.frame!==v.frame) return false;
    const travel=Math.max(
      Math.abs(v.min.x-old.min.x),Math.abs(v.max.x-old.max.x),
      Math.abs(v.min.y-old.min.y),Math.abs(v.max.y-old.max.y));
    const span=Math.max(v.max.x-v.min.x,v.max.y-v.min.y);
    return travel/span < elapsed*(slow ? .00068 : .00038);
  }
  // A full-screen sampler can submit one short step at a time. A new
  // camera move cancels the very next step, including the final blit.
  // drawTo remains synchronous for exports and comparisons.
  function defer(step) {
    function resume() {
      const stop=performance.now()+5;
      do {
        if(step()) {pending=null;return;}
      } while(performance.now()<stop);
      pending=setTimeout(resume,0);
    }
    pending=setTimeout(resume,0);
  }
  // During a gesture, translate and scale one overscanned image until
  // the viewport outgrows it. Always sample from the original render, so
  // a sequence of small adjustments never accumulates blur or drift.
  let cached,detail,bounds,draftBounds;
  function discard() {
    clearTimeout(pending);
    pending=null;
    cached?.cancel?.();
    cached=null;
  }
  function full(viewport,dpr,hasPreview=false) {
    discard();
    draw(output,{...viewport,defer,hasPreview},dpr);
    // An inward zoom can start with the actual pixels on screen.
    // Wait until a crop is requested before paying for the copy.
    if(reuse && canvas.width*canvas.height<=sharpBudget) cached={
      sharp:true,initial:viewport,frame:viewport.frame,site:viewport.site,
      width:canvas.width,height:canvas.height,dpr,factor:1,hideCoverage:viewport.hideCoverage,
      x:viewport.min.x,y:viewport.min.y,pixel:viewport.pixel,progressive:false,native:true,onscreen:true};
  }
  // A sharper image can still cover a closer view while its replacement
  // is being computed. Use world coordinates to crop it without drift.
  function crop(source,area,limit) {
    if(!area || !cached.progressive) return;
    const {min,max,pixel}=cached.latest;
    if(area.frame!==cached.latest.frame || area.site!==cached.latest.site ||
       area.pixel>pixel*limit || min.x<area.min.x || min.y<area.min.y ||
       max.x>area.max.x || max.y>area.max.y) return;
    const sx=source.width/(area.max.x-area.min.x),sy=source.height/(area.max.y-area.min.y);
    return [(min.x-area.min.x)*sx,(min.y-area.min.y)*sy,(max.x-min.x)*sx,(max.y-min.y)*sy];
  }
  function present() {
    const {rect,width,height}=cached;
    const sharp=crop(detail,bounds,2);
    // Start the next worker pass without first blocking on a preview
    // we may never need. Recheck coverage on every frame of the gesture.
    let sample=sharp;
    if(!sample && cached.prepare) {
      sample=crop(preview,draftBounds,1.55);
      if(!sample) {
        cached.prepare();
        cached.prepare=null;
      }
    }
    output.resetTransform();
    output.drawImage(sharp?detail:preview,...(sample??rect),0,0,width,height);
  }
  function render(viewport,dpr,moving) {
    clearTimeout(settle);
    const {width,height}=canvas;
    slow=gentle(viewport,moving);
    const progressive=!!refine?.accepts(viewport);
    if(!progressive && (!moving || !previewWhen(viewport))) {
      bounds=draftBounds=null;
      return full(viewport,dpr);
    }
    const {min,pixel,hideCoverage}=viewport;
    // Slow exploration can amortise a sharp frame over many tiny
    // movements. Keep the worker's independent progressive passes.
    const sharp=slow && reuse && !progressive;
    const margin=!reuse ? 0 : sharp ? .05 : .13;
    const pixels=sharp ? sharpBudget : typeof budget==='function' ? budget(viewport) : budget;
    const factor=Math.min(1,Math.sqrt(pixels/(width*height))/(1+2*margin));
    if(factor===1 && !reuse) {discard();return draw(output,viewport,dpr);}
    const w=Math.ceil(width*factor*(1+2*margin)),h=Math.ceil(height*factor*(1+2*margin));
    let rect;
    if(reuse && cached && cached.progressive===progressive && cached.frame===viewport.frame &&
       cached.sharp===sharp && (cached.site===viewport.site || sharp && viewport.sameSite?.(cached.site)) &&
       (cached.native || cached.factor===factor) && cached.dpr===dpr && cached.width===width && cached.height===height &&
       cached.hideCoverage===hideCoverage) {
      const ratio=cached.pixel/pixel;
      if(sharp ? Math.abs(ratio-1)<.064 : ratio>=.81 && ratio<=1.23) {
        const scale=cached.factor;
        const s=dpr*scale/cached.pixel;
        const x=(min.x-cached.x)*s,y=(min.y-cached.y)*s;
        const sw=width*scale/ratio,sh=height*scale/ratio;
        const ow=cached.native?width:w,oh=cached.native?height:h;
        if(x>=0 && y>=0 && x+sw<=ow && y+sh<=oh && !(cached.onscreen && pending!=null)) {
          if(cached.onscreen) {
            preview.width=width;preview.height=height;
            draft.drawImage(canvas,0,0);
            cached.onscreen=false;
          }
          rect=[x,y,sw,sh];
        }
      }
    }
    if(!rect) {
      discard();
      if(!progressive) bounds=null;
      const dx=width*margin/dpr*pixel,dy=height*margin/dpr*pixel;
      const x=min.x-dx,y=min.y-dy;
      const padded=reuse ? {...viewport,min:{x,y},max:{x:viewport.max.x+dx,y:viewport.max.y+dy}} : viewport;
      const prepare=()=>{
        if(preview.width!==w || preview.height!==h) {
          preview.width=w;
          preview.height=h;
        }
        if(sharp) {
          // A row sampler can finish while the same image is being
          // cropped. Only changing images, not each crop, cancels it.
          draw(draft,{...padded,defer:step=>defer(()=>{
            if(!step()) return false;
            present();
            return true;
          })},dpr*factor,false);
        } else draw(draft,padded,dpr*factor,true);
        draftBounds=progressive?padded:null;
      };
      cached={sharp,initial:viewport,frame:viewport.frame,site:viewport.site,width,height,dpr,factor,hideCoverage,x,y,pixel,progressive};
      if(!progressive) prepare();
      else {
        const job=cached;
        job.prepare=prepare;
        job.cancel=refine.start(padded,width*(1+2*margin),height*(1+2*margin),(image,overlay,final)=>{
          if(job!==cached) return;
          if(!image) {
            // The worker failed to load. Repaint the current crop with
            // the normal main-thread sampler, even if the camera stopped.
            return render(job.latest,dpr,false);
          }
          // Never replace a detailed crop with a coarser first pass.
          if(!final && crop(detail,bounds,2) && detail.width/(bounds.max.x-bounds.min.x)>image.width/(padded.max.x-padded.min.x)) return;
          detail??=document.createElement('canvas');
          detail.width=image.width;
          detail.height=image.height;
          const ctx=detail.getContext('2d');
          ctx.putImageData(image,0,0);
          overlay?.(ctx);
          bounds=padded;
          present();
        });
      }
      rect=[width*factor*margin,height*factor*margin,width*factor,height*factor];
    }
    cached.rect=rect;
    cached.latest=viewport;
    present();
    // Work belongs to this image, not to an individual gesture frame.
    // Small pans and zooms change only the crop, even while it sharpens.
    const worker=!!cached.cancel;
    if(worker && cached.pixel===pixel) {
      const first=cached.initial.min;
      if((first.x===min.x && first.y===min.y) || !refine.reproject?.(viewport)) return;
    }
    // A crop is useful in motion, but it may contain a different
    // level of detail or a projection centred on a previous position.
    // Once idle, keep the old image visible while resolving this view.
    settle=setTimeout(()=>{
      if(worker) {discard();render(viewport,dpr,false);}
      else full(viewport,dpr,true);
    },75);
  }
  render.drawTo=draw;
  render.cancel=()=>{
    discard();
    refine?.stop();
    bounds=detail=draftBounds=null;
    clearTimeout(settle);
    previous=null;slow=false;
    preview.width=preview.height=0;
  };
  return render;
}
