// Use the very same map projection, sampler and city geometry as the
// synchronous renderer. The offline build inlines these dependencies.
importScripts('../engine/detail.js?v=2166d90489f0','terrain.js?v=ef958881b9d6','desert.js?v=6e2f3726488b','city.js?v=310253993bf4','landscape.js?v=1aef4f5c6846','earth.js?v=dbb45fc4ff87');

let land,job;
const channel=new MessageChannel();
channel.port1.onmessage=()=>{
  if(!job) return;
  const {id,bounds,row,data}=job,{w,h,y0,dy}=bounds;
  const deadline=performance.now()+6;
  do {
    const j=job.j++;
    row(data,j,y0+(j+.5)*dy);
    if(job.j===h) {
      postMessage({id,w,h,data,final:!job.next},[data.buffer]);
      job=job.next?.();
      if(!job) return;
      break;
    }
  } while(performance.now()<deadline);
  // Yield between batches so another request can replace an old view.
  channel.port2.postMessage(null);
};
self.onmessage=({data})=>{
  if(data.origin) {
    const globe=earthProjection(data.origin);
    land=landscapes(globe,decodeCover(data.cover),data.tones,globe.position(...fieldSite),data.stalk,cityScene(globe));
    return;
  }
  if(data.cancel) {
    job=null;
    return;
  }
  const {id,centre,width,height,spanX,spanY,pixel}=data;
  const passes=mapQuality.passes(pixel,width,height);
  function pass() {
    const {limit,quick}=passes.shift();
    const bounds=terrain.bounds(centre,pixel,width,height,spanX,spanY,limit);
    const row=land.prepare(bounds,centre,quick);
    return {id,bounds,row,data:new Uint8ClampedArray(4*bounds.w*bounds.h),j:0,
      next:passes.length ? pass : null};
  }
  if(!job) channel.port2.postMessage(null);
  job=pass();
};
