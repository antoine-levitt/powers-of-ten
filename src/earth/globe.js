// Orthographic Earth. Shading and cloud opacity fall away on approach.
// Radii, offsets and angular differences enter the shader in local units.
function globePass() {
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,depth:false,antialias:false,failIfMajorPerformanceCaveat:true});
  if(!gl) return;
  const program=gl.createProgram();
  function attach(type,code) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,'#version 300 es\n'+code);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,`out vec2 uv;
    void main() {
      vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
      uv=p-.5;
      gl_Position=vec4(2.*p-1.,0.,1.);
    }`);
  attach(gl.FRAGMENT_SHADER,`precision highp float;
    in vec2 uv;
    uniform vec2 span,centre,stretch;
    uniform sampler2D earth,clouds,patch0,patch1,patch2,patch3,fine0,fine1,fine2,fine3;
    uniform vec4 patches,details;
    uniform float air,regional,closeup;
    out vec4 result;
    vec3 window(vec3 base,vec2 p,float width,vec4 ids,sampler2D a,sampler2D b,sampler2D c,sampler2D d) {
      float id=floor(p.x)+width*floor(p.y);
      vec2 q=fract(p);
      if(id==ids.x) return textureLod(a,q,0.).rgb;
      if(id==ids.y) return textureLod(b,q,0.).rgb;
      if(id==ids.z) return textureLod(c,q,0.).rgb;
      if(id==ids.w) return textureLod(d,q,0.).rgb;
      return base;
    }
    float hash(vec2 p) {
      vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    void main() {
      vec2 p=uv*span;
      float r=length(p);
      float edge=max(.00001,fwidth(r));
      float z=sqrt(max(0.,1.-r*r));
      vec2 tilt=vec2(cos(centre.y),sin(centre.y));
      float lon=centre.x+stretch.x*atan(p.x,z*tilt.x-p.y*tilt.y);
      float lat=clamp(stretch.y*asin(clamp(p.y*tilt.x+z*tilt.y,-1.,1.)),-1.570796327,1.570796327);
      vec2 st=vec2(.5+lon/6.283185307,.5-lat/3.141592654);
      vec3 land=texture(earth,st).rgb;
      vec2 grid=vec2(fract(st.x)*8.,min(st.y*4.,3.999999));
      if(regional>0.) land=mix(land,window(land,grid,8.,patches,patch0,patch1,patch2,patch3),regional);
      if(closeup>0.) land=mix(land,window(land,grid*6.,48.,details,fine0,fine1,fine2,fine3),closeup);
      float ocean=1.-smoothstep(.0,.105,land.g-land.b*.3);
      land=mix(land*1.22,vec3(.018,.15,.265)+land*.85,ocean);
      float pole=smoothstep(.475,.499,abs(st.y-.5));
      land=mix(land,lat>0.?vec3(.47,.67,.77):vec3(.95),pole);
      float cloud=mix(texture(clouds,st).r,.58,pole);
      // Near the surface neither sky nor atmosphere is visible.
      if(air==0. && r<1.-edge) { result=vec4(land,1.); return; }
      vec3 n=vec3(p,z);
      float sun=dot(n,normalize(vec3(-.62,.49,.79)));
      float light=.18+.86*sqrt(max(.0,sun));
      float rim=pow(1.-z,3.);
      vec3 color=mix(land,vec3(1.,.992,.96),air*min(1.,cloud*1.28));
      color+=air*ocean*.17*pow(max(0.,dot(n,normalize(vec3(-.34,.23,1.)))),40.);
      color=color*mix(1.,light,air)+air*vec3(.11,.35,.76)*(.07+rim*.81);
      color+=vec3(.37,.75,1.)*exp(-abs(r-1.)*160.)*air*.58;
      vec2 cell=gl_FragCoord.xy/9.;
      vec2 id=floor(cell);
      float star=hash(id);
      float d=length(fract(cell)-.15-.7*vec2(hash(id+9.),hash(id-3.)));
      float stars=smoothstep(.94,1.,star)*exp(-d*d*170.);
      vec3 sky=vec3(.009,.021,.047)+vec3(.006,.015,.033)*exp(-max(0.,r-1.))
        +stars*vec3(.5,.63,.74)+vec3(.15,.43,.85)*exp(-abs(r-1.)*65.);
      result=vec4(mix(color,sky,smoothstep(1.-edge,1.+edge,r)),1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);return;
  }
  gl.useProgram(program);
  const uniform=name=>gl.getUniformLocation(program,name);
  const span=uniform('span'),centre=uniform('centre'),stretch=uniform('stretch'),air=uniform('air'),regional=uniform('regional');
  const patches=uniform('patches'),details=uniform('details'),closeup=uniform('closeup');
  const textures=['earth','clouds','patch0','patch1','patch2','patch3','fine0','fine1','fine2','fine3'].map((name,i)=>{
    gl.uniform1i(uniform(name),i);
    let texture,last;
    return image=>{
      // Deleting the texture also frees its mip levels. Redefining
      // level zero alone leaves those allocations behind.
      if(image===undefined) {
        if(texture) gl.deleteTexture(texture);
        last=texture=undefined;
        return;
      }
      if(last===image) return;
      last=image;
      texture??=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      if(!image) {
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        return;
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      if(i>=2) gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i>=2?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
      if(i<2) gl.generateMipmap(gl.TEXTURE_2D);
    };
  });
  return {
    draw(c,images,angle,haze,ids,blend,fine) {
      if(gl.isContextLost()) return false;
      const {width:w,height:h}=c.canvas;
      if(canvas.width!==w || canvas.height!==h) {
        canvas.width=w;canvas.height=h;
        if(gl.drawingBufferWidth!==w || gl.drawingBufferHeight!==h) return false;
        gl.viewport(0,0,w,h);
      }
      textures.forEach((upload,i)=>upload(images[i]));
      gl.uniform4fv(patches,ids,0,4);gl.uniform4fv(details,ids,4,4);
      gl.uniform2f(span,w*angle.k,h*angle.k);
      gl.uniform2f(stretch,angle.east,angle.north);
      gl.uniform2f(centre,angle.lon,angle.lat);
      gl.uniform1f(air,haze);gl.uniform1f(regional,blend);gl.uniform1f(closeup,fine);
      gl.drawArrays(gl.TRIANGLES,0,3);
      c.drawImage(canvas,0,0);
      return true;
    },
    release(){
      textures.forEach(upload=>upload());
      canvas.width=canvas.height=1;
    },
    cancel(){gl.getExtension('WEBGL_lose_context')?.loseContext();}
  };
}

// A software projection for browsers without accelerated WebGL. Bound
// the number of rays independently of the phone's backing resolution.
function softwareGlobe() {
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const cache=new WeakMap();
  function pixels(image) {
    if(cache.has(image)) return cache.get(image);
    const tmp=document.createElement('canvas');
    const w=tmp.width=image.width,h=tmp.height=image.height;
    const c=tmp.getContext('2d',{willReadFrequently:true});
    c.drawImage(image,0,0);
    const data=c.getImageData(0,0,w,h).data;
    const layer={w,h,data};
    cache.set(image,layer);
    return layer;
  }
  const index=(a,x,y)=>4*((x*a.w|0)+Math.min(a.h-1,y*a.h|0)*a.w);
  return (c,images,angle,haze,ids,blend,fine)=>{
    const {k,east,north}=angle;
    const [earth,cloud,...tiles]=images.map(image=>image && pixels(image));
    const {width,height}=c.canvas;
    // During terrain refinement only the low-frequency satellite colour
    // remains. Keep its software pass within the main-thread budget.
    const limit=c.globalAlpha<1 ? 105000 : 650000;
    const scale=Math.min(1,Math.sqrt(limit/(width*height)));
    const w=canvas.width=Math.ceil(width*scale),h=canvas.height=Math.ceil(height*scale);
    const frame=ctx.createImageData(w,h),out=frame.data;
    const cs=Math.cos(angle.lat),sn=Math.sin(angle.lat),pi=Math.PI;
    for(let j=0,a=0;j<h;j++) for(let i=0;i<w;i++,a+=4) {
      const x=((i+.5)/w-.5)*width*k,y=(.5-(j+.5)/h)*height*k,r=x*x+y*y;
      out[a+3]=255;
      if(r>1) {
        const glow=160*Math.exp((1-r)*32);
        out[a]=3+glow*.2;out[a+1]=8+glow*.54;out[a+2]=17+glow;
        continue;
      }
      const z=Math.sqrt(1-r),lon=angle.lon+east*Math.atan2(x,z*cs-y*sn),lat=north*Math.asin(y*cs+z*sn);
      const u=repeatOffset(.5+lon/(2*pi),1),v=Math.max(0,Math.min(1,.5-lat/pi));
      let base=earth.data,b=index(earth,u,v),tile,offset,alpha;
      // Blend the native map over its regional parent, as in WebGL.
      for(let layer=0;blend && layer<=(fine?1:0);layer++) {
        const width=layer?48:8,s=u*width,t=Math.min(v*width/2,width/2-.000001);
        const col=Math.floor(s),row=Math.floor(t),slot=4*layer+(col&1)+2*(row&1);
        if(ids[slot]!==row*width+col) continue;
        const source=tiles[slot],at=index(source,s-col,t-row);
        alpha=layer?fine:blend;
        if(alpha===1) {base=source.data;b=at;}
        else {tile=source.data;offset=at;}
      }
      const q=haze*Math.min(1,cloud.data[index(cloud,u,v)]/199);
      const sun=1+haze*(.86*Math.sqrt(Math.max(0,(-.62*x+.49*y+.79*z)/1.12))-.82);
      const glow=haze*(.07+.81*(1-z)**3);
      const rgb=tile && alpha>.5?tile:base,l=rgb===base?b:offset;
      const ocean=rgb[l+1]<24 && rgb[l+2]>rgb[l+1];
      for(let m=0;m<3;m++) {
        const coarse=base[b+m],value=tile?coarse+(tile[offset+m]-coarse)*alpha:coarse;
        const land=ocean?value*.9+(m===0?4:m===1?38:68):value*1.22;
        out[a+m]=(land*(1-q)+255*q)*sun+(m===0?28:m===1?89:194)*glow;
      }
    }
    ctx.putImageData(frame,0,0);
    c.drawImage(canvas,0,0,width,height);
  };
}

// The globe uses NASA imagery until the terrain takes over.
function planetRenderer(scene,invalidate,child) {
  const {globe}=scene,{sheet}=globe;
  let cancelled=false;
  const sources=['assets/earth/world.webp?v=3de1b157c039','assets/earth/clouds.webp?v=0ce6ffb95638',
    'assets/earth/regions/00.webp?v=c9928d8eb5da', 'assets/earth/regions/01.webp?v=3ff8a651c262',
    'assets/earth/regions/02.webp?v=ee97aa476801', 'assets/earth/regions/03.webp?v=d8e8d2a29a21',
    'assets/earth/regions/04.webp?v=1c6100b040e5', 'assets/earth/regions/05.webp?v=3e256b0b76ba',
    'assets/earth/regions/06.webp?v=a29f1d852eb7', 'assets/earth/regions/07.webp?v=d800ff0b224a',
    'assets/earth/regions/08.webp?v=5e2b04421de9', 'assets/earth/regions/09.webp?v=a6a04d9c626f',
    'assets/earth/regions/10.webp?v=4c618a2bbc26', 'assets/earth/regions/11.webp?v=3ef837e104e5',
    'assets/earth/regions/12.webp?v=a98172f13367', 'assets/earth/regions/13.webp?v=a6daaa291958',
    'assets/earth/regions/14.webp?v=554d9cfc7e39', 'assets/earth/regions/15.webp?v=1c021c13902b',
    'assets/earth/regions/16.webp?v=82832adedc38', 'assets/earth/regions/17.webp?v=0b73b9e39916',
    'assets/earth/regions/18.webp?v=8705724d598a', 'assets/earth/regions/19.webp?v=c054f949d940',
    'assets/earth/regions/20.webp?v=3ebb7ab20c9d', 'assets/earth/regions/21.webp?v=0735780b63f8',
    'assets/earth/regions/22.webp?v=ad05f7f36277', 'assets/earth/regions/23.webp?v=77b304803f50',
    'assets/earth/regions/24.webp?v=d1889aceb27d', 'assets/earth/regions/25.webp?v=4e28598ec0af',
    'assets/earth/regions/26.webp?v=c9e2590f54e0', 'assets/earth/regions/27.webp?v=dea3c294581b',
    'assets/earth/regions/28.webp?v=513706b2a85c', 'assets/earth/regions/29.webp?v=627cb70e5e05',
    'assets/earth/regions/30.webp?v=65bbd4777d28', 'assets/earth/regions/31.webp?v=2dbd026de830'
  ];
  const pending=new Map(),active=new Map(),previews=[];
  let gpu,cpu,started=false;
  function preview(i) {
    if(previews[i]) return previews[i];
    const c=document.createElement('canvas');
    c.width=sheet.width/2;c.height=sheet.height;
    c.getContext('2d').drawImage(sheet,-i*c.width,0);
    return previews[i]=c;
  }
  const wanted=new Set(),published=new Set();
  function releaseUnused() {
    for(const i of active.keys()) if(!wanted.has(i)) {
      active.delete(i);
      published.delete(i);
    }
    for(const [i,request] of pending) if(!wanted.has(i)) {
      request.abort();
      pending.delete(i);
    }
  }
  function image(i,visible) {
    if(!visible) return preview(i);
    wanted.add(i);
    if(active.get(i)===null) return i<2?preview(i):null;
    const id=i-sources.length;
    const src=i<sources.length?sources[i]:'assets/earth/detail/'+id+'.webp?v='+earthTiles[id];
    const hit=active.get(i) ?? images.get(src);
    if(hit) {
      active.set(i,hit);
      return hit;
    }
    if(!pending.has(i) && !cancelled) {
      const request=new AbortController();
      pending.set(i,request);
      loadImage(src,request.signal).then(result=>{
        if(request.signal.aborted) return;
        pending.delete(i);
        active.set(i,result);
        // A cold bookmark starts with a tiny embedded globe. Publish a
        // complete level together instead of exposing one sharp square.
        if(i>=2 && [...pending.keys()].some(j=>j>=2 && (i<sources.length)===(j<sources.length))) return;
        draw.revision++;
        invalidate?.();
      },error=>{
        if(!request.signal.aborted) {
          pending.delete(i);
          // Retry when this tile next enters the viewport.
          active.set(i,null);
          draw.revision++;
          invalidate?.();
          console.warn('Using Earth preview',i,error.message);
        }
      });
    }
    return i<2?preview(i):null;
  }
  function satellite(c,p,pixel,step) {
    if(!started) {
      started=true;
      if(new URLSearchParams(location.search).get('renderer')!=='canvas') gpu=globePass();
    }
    wanted.clear();
    const haze=refinement(pixel,earthScale.regional,12500);
    const angle=globe.projection(p,globe.curvature(pixel),step);
    const ids=new Float32Array(8).fill(-1);
    const maps=Array(10).fill(null);
    const radius=.5*Math.hypot(c.canvas.width,c.canvas.height)*angle.k;
    const cosLat=Math.cos(angle.lat);
    // Even/odd slots retain the same texture across a pan. Each layer
    // needs at most the four tiles nearest to the viewport centre.
    function selectTiles(width,start,slot) {
      let waiting=false,missing=false;
      const unit=2*Math.PI/width,x=width/2+angle.lon/unit,y=width/4-angle.lat*angle.north/unit;
      // Bound the viewport by a spherical cap. A regional window
      // covering the cap can stand alone on a cold deep link.
      const halfX=angle.east*Math.asin(Math.min(1,radius/cosLat))/unit;
      const halfY=angle.north*Math.asin(Math.min(1,radius))/unit;
      const rx=Math.min(.5,.06+halfX),ry=Math.min(.5,.06+halfY);
      for(let j=Math.max(0,Math.floor(y-ry));j<=Math.min(width/2-1,Math.floor(y+ry));j++)
        for(let i=Math.floor(x-rx);i<=Math.floor(x+rx);i++) {
          const id=width*j+repeatOffset(i,width),index=slot+(i&1)+2*(j&1);
          if(slot && !earthTiles[id]) continue;
          const tile=image(start+id,true);
          if(tile) {ids[index]=id;maps[2+index]=tile;}
          else if(pending.has(start+id)) waiting=true;
          else missing=true;
        }
      // During a pan keep previously displayed tiles in place.
      for(let k=slot;k<slot+4;k++) if(ids[k]>=0) {
        const key=start+ids[k];
        if(!waiting) published.add(key);
        else if(!published.has(key)) {
          ids[k]=-1;
          maps[2+k]=null;
        }
      }
      return !missing && halfX<.5 && halfY<.5;
    }
    const blend=navigator.connection?.saveData?0:1-refinement(pixel,earthScale.regional,earthScale.overview);
    const fine=blend && !sources[0].startsWith('data:') ? 1-refinement(pixel,earthScale.native,earthScale.regional) : 0;
    const covered=blend && selectTiles(8,2,0);
    // Keep an existing overview during a zoom. A regional bookmark
    // doesn't need to decode and upload the whole 4096 px image.
    maps[0]=image(0,blend<1 || !covered || active.has(0));
    maps[1]=image(1,haze>0);
    if(fine) selectTiles(48,sources.length,4);
    releaseUnused();
    const args=[c,maps,angle,haze,ids,blend,fine];
    if(!gpu?.draw(...args)) (cpu??=softwareGlobe())(...args);
  }
  function release() {
    if(!active.size && !pending.size) return;
    wanted.clear();
    releaseUnused();
    gpu?.release();
    // The bitmap cache may keep the images alive. Their software
    // pixel copies are useful only while the map is on screen.
    cpu=null;
  }
  let clearing;
  function draw(c,v,dpr,moving) {
    const {width:w,height:h}=c.canvas,px=v.pixel/dpr;
    const p={x:v.min.x+px*w/2,y:v.min.y+px*h/2,site:v.site};
    const {mix,region,model,reference}=v.plan ?? globe.plan(p,v.pixel);
    if(mix===1) release();
    if(reference===1) {
      clearing=null;
      return child.draw(c,v,dpr,false);
    }
    c.save();c.resetTransform();
    if(mix<1) satellite(c,p,v.pixel,px);
    // Only the top opaque layer may publish a deferred replacement.
    if(model && region<1)
      model.paint(c,region ? {...v,defer:null} : v,dpr,p,mix,moving,child);
    if(region)
      globe.land.paint(c,reference ? {...v,defer:null} : v,dpr,globe.absolute(p),mix*region,moving);
    if(reference) {
      // The ground illustration and leaf have their own shadows. Fade
      // them as a single layer over the clearing.
      clearing??=document.createElement('canvas');
      if(clearing.width!==w || clearing.height!==h) {clearing.width=w;clearing.height=h;}
      const layer=clearing.getContext('2d');
      layer.clearRect(0,0,w,h);
      child.draw(layer,v,dpr,false);
      c.globalAlpha=reference;
      c.drawImage(clearing,0,0);
    }
    c.restore();
  }
  // At interplanetary scales a few pixels of Earth should not initialise
  // a graphics context or fetch two full-size maps.
  draw.thumbnail=(c,p,step)=>(cpu??=softwareGlobe())(c,[preview(0),preview(1)],
    globe.projection(p,1,step),1,null,0,0);
  draw.satellite=satellite;
  draw.release=release;
  draw.revision=0;
  draw.refine=landscapeRefinement(globe,satellite);
  draw.cancel=()=>{cancelled=true;wanted.clear();releaseUnused();gpu?.cancel();};
  return draw;
}
