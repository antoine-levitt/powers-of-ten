// Use the very same map projection, sampler and city geometry as the
// synchronous renderer. The offline build inlines these dependencies.
importScripts('../engine/detail.js?v=39','terrain.js?v=44','desert.js?v=49','city.js?v=49','landscape.js?v=49','earth.js?v=49');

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
      postMessage({id,w,h,data},[data.buffer]);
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
  function pass(limit,next,quick=false) {
    const scale=Math.min(1,Math.sqrt(limit/(width*height)));
    const w=Math.ceil(width*scale),h=Math.ceil(height*scale);
    const bounds={w,h,pixel,x0:centre.x-spanX/2,y0:centre.y-spanY/2,dx:spanX/w,dy:spanY/h};
    return {id,bounds,row:land.prepare(bounds,centre,quick),data:new Uint8ClampedArray(4*w*h),j:0,next};
  }
  if(!job) channel.port2.postMessage(null);
  const full=()=>pass(1650000);
  const medium=()=>width*height>600000 ? pass(420000,full) : full();
  const first=()=>width*height>140000 ? pass(92000,medium) : full();
  job=pixel>.04 && pixel<24 ? pass(36000,first,true) : first();
};
