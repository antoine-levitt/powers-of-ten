// Orthographic illustrations. All textures are made in disc coordinates
// and filtered on reduction. Generating a small disc never decodes a map.
function* planetDisc(body,size) {
  const tile=document.createElement('canvas');
  tile.width=tile.height=size;
  const c=tile.getContext('2d'),image=c.createImageData(size,size);
  const {noise,clip}=terrain;
  const id=body.topic;
  const gas=id==='jupiter' || id==='saturn' || id==='uranus' || id==='neptune';
  const axis={jupiter:.07,saturn:-.31,uranus:1.43,neptune:.29,mars:-.26,venus:.16}[id]??0;
  const cs=Math.cos(axis),sn=Math.sin(axis);
  const bands=[.22,.55,.44,.49,.59,.56,.64,.81,.74,.34,.28,.69,.76,.31,.23,.49,.77,.71,.64,.72,.56,.49,.34,.39,.2];
  const base={
    jupiter:[120,57,38,151,179,164],saturn:[161,120,70,100,111,120],
    uranus:[63,148,174,134,103,84],neptune:[28,76,151,80,122,98],
    venus:[172,88,31,104,161,169],mercury:[87,79,80,128,124,118],
    mars:[110,44,28,155,119,76],sun:[221,69,4,50,157,94]
  }[id];
  for(let j=0,k=0;j<size;j++) {
    if(j%8===0) yield;
    for(let i=0;i<size;i++,k+=4) {
      const x=(i+.5)*2/size-1,y=(j+.5)*2/size-1,d=x*x+y*y;
      if(d>1) continue;
      const z=Math.sqrt(1-d),u=(cs*x+sn*y)*2/(1+z),v=(cs*y-sn*x)*2/(1+z);
      const a=noise(u*4,v*4),b=noise(u*13,v*13),f=noise(u*45,v*45),dust=noise(187*u,187*v);
      let mix=.5,white=0,light=.36+.74*Math.sqrt(Math.max(0,.92*z-.31*x-.19*y));
      if(gas) {
        // Warp nearby cloud bands around the large oval on Jupiter.
        const spot=id==='jupiter' ? ((u-.31)/.147)**2+((v-.34)/.079)**2 : 30;
        const lat=Math.asin(cs*y-sn*x)+(.03*a+.02*b+.006*f)*(id==='jupiter'?1:.56)
          + (v-.34)*.83*Math.exp(-spot*.46);
        const streak=noise(u*6,lat*105)*.16+noise(u*2,lat*35)*.19+noise(u*13,lat*290)*.1;
        const t=clip(lat*.49+.5)*23,m=Math.floor(t);
        const band=bands[m]+(bands[m+1]-bands[m])*refinement(t-m,.18,.89);
        if(id==='jupiter') {
          mix=band+streak+f*.08;
          if(spot<3) {
            const s=Math.sqrt(spot)+.065*b+.07*f;
            const swirl=Math.atan2((v-.34)*1.84,u-.31)+s*6;
            const cloud=noise(s*3+Math.cos(swirl),s*3+Math.sin(swirl));
            const rim=clip(1-Math.abs(s-1.11)*4);
            const storm=.18+.2*cloud+.1*f+.05*Math.sin(s*26+swirl);
            mix+=(storm-mix)*clip(6*(1.09-s))+.34*rim;
          }
          if(Math.abs(lat)>.8) white=.1;
        } else if(id==='saturn') mix=.52+.35*band-.24*Math.abs(lat)+streak*.56;
        else {
          const storm=((u+.31)/.2)**2+((v-.21)/.095)**2;
          mix=(id==='uranus'?.65:.4)+.11*band+.07*Math.sin(10*lat)+.48*streak;
          if(id==='neptune') {
            mix-=.32*Math.exp(-storm);
            white=.64*clip(8*(noise(u*3,lat*86)+.14*b-.33))*clip(.36+.6*Math.sin(lat*16));
          }
        }
      } else if(id==='sun') {
        mix=.68+.22*a+.21*b+.29*f+.39*dust;
        light=.67+.36*Math.sqrt(z);
        const pores=noise(17*u+f,17*v+b)+.24*f;
        if(pores>.45 && Math.abs(v)<.59) light*=1-.75*clip((pores-.45)*11);
      } else if(id==='mercury') mix=.54+.55*a+.45*b+.25*f+.22*dust;
      else if(id==='venus') {
        const wind=v+.16*a+.17*u*u*Math.sin(3*v)+.033*b;
        mix=.64+.29*noise(u*1.9,wind*13)+.18*noise(u*5,wind*52)+.23*a+.06*f;
      } else {
        const ground=a+.58*b+.19*f+.09*dust;
        mix=.26+.36*clip((ground+.2)*3)+.49*ground+.07*dust;
        white=.9*clip(18*(Math.abs(cs*y-sn*x)+.035*b+.018*f-.92));
      }
      for(let n=0;n<3;n++) image.data[k+n]=light*((base[n]+base[n+3]*mix)*(1-white)+white*250);
      image.data[k+3]=255;
    }
  }
  c.putImageData(image,0,0);
  if(id==='mercury' || id==='mars') {
    c.translate(size/2,size/2);c.scale(size/2,size/2);
    c.beginPath();c.arc(0,0,1,0,2*Math.PI);c.clip();
    for(let i=0;i<(id==='mars'?320:3300);i++) {
      if(i%180===0) yield;
      const h=terrain.hash(i,49),angle=(h&65535)/65536*2*Math.PI,d=Math.sqrt((h>>>16)/65536);
      const r=.002+.037*(terrain.hash(i,7)/4294967296)**13;
      c.save();c.rotate(angle);c.translate(d,0);c.scale(r*Math.sqrt(1-d*d),r);
      c.fillStyle='#37202b47';c.beginPath();c.arc(0,0,1,0,2*Math.PI);c.fill();
      c.strokeStyle='#ffe6bb73';c.lineWidth=.2;c.beginPath();c.arc(0,0,1,-.8-angle,2.1-angle);c.stroke();
      c.restore();
    }
  }
  return filteredImage(tile);
}
