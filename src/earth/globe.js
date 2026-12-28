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
    uniform vec2 span,centre;
    uniform sampler2D earth,clouds,france;
    uniform float air,regional;
    out vec4 result;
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
      float lon=centre.x+atan(p.x,z*tilt.x-p.y*tilt.y);
      float lat=asin(clamp(p.y*tilt.x+z*tilt.y,-1.,1.));
      vec2 st=vec2(.5+lon/6.283185307,.5-lat/3.141592654);
      vec3 land=texture(earth,st).rgb;
      vec2 f=(degrees(vec2(lon,-lat))+vec2(9.,57.))/vec2(24.,17.);
      float border=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
      land=mix(land,texture(france,f).rgb,regional*smoothstep(.01,.13,border));
      float ocean=1.-smoothstep(.0,.105,land.g-land.b*.3);
      land=mix(land*1.22,vec3(.018,.15,.265)+land*.85,ocean);
      float cloud=texture(clouds,st).r;
      float pole=smoothstep(.475,.499,abs(st.y-.5));
      land=mix(land,lat>0.?vec3(.47,.67,.77):vec3(.95),pole);
      cloud=mix(cloud,.58,pole);
      vec3 n=vec3(p,z);
      float sun=dot(n,normalize(vec3(-.62,.49,.79)));
      float light=.18+.86*sqrt(max(.0,sun));
      float rim=pow(1.-z,3.);
      vec3 color=mix(land,vec3(1.,.992,.96),air*min(1.,cloud*1.28));
      color+=ocean*.17*pow(max(0.,dot(n,normalize(vec3(-.34,.23,1.)))),40.);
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
  const span=uniform('span'),centre=uniform('centre'),air=uniform('air'),regional=uniform('regional');
  const textures=['earth','clouds','france'].map((name,i)=>{
    gl.uniform1i(uniform(name),i);
    const texture=gl.createTexture();
    let last;
    return image=>{
      if(last===image) return;
      last=image;
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
    };
  });
  return {
    maxTexture:gl.getParameter(gl.MAX_TEXTURE_SIZE),
    draw(c,images,angle,k,haze,alpha) {
      if(gl.isContextLost()) return false;
      const {width:w,height:h}=c.canvas;
      if(canvas.width!==w || canvas.height!==h) {
        canvas.width=w;canvas.height=h;
        if(gl.drawingBufferWidth!==w || gl.drawingBufferHeight!==h) return false;
        gl.viewport(0,0,w,h);
      }
      textures.forEach((upload,i)=>upload(images[i]));
      gl.uniform2f(span,w*k,h*k);
      gl.uniform2f(centre,angle.lon,angle.lat);
      gl.uniform1f(air,haze);gl.uniform1f(regional,alpha);
      gl.drawArrays(gl.TRIANGLES,0,3);
      c.drawImage(canvas,0,0);
      return true;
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
  return (c,images,angle,k,haze,alpha)=>{
    const [earth,cloud,region]=images.map(pixels);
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
      const z=Math.sqrt(1-r),lon=angle.lon+Math.atan2(x,z*cs-y*sn),lat=Math.asin(y*cs+z*sn);
      const u=(1.5+lon/(2*pi))%1,v=.5-lat/pi;
      const b=index(earth,u,v),f=(lon*180/pi+9)/24,g=(57-lat*180/pi)/17;
      const t=alpha*Math.max(0,Math.min(1,9*Math.min(f,g,1-f,1-g)));
      const d=index(region,f,g),q=haze*Math.min(1,cloud.data[index(cloud,u,v)]/199);
      const sun=1+haze*(.86*Math.sqrt(Math.max(0,(-.62*x+.49*y+.79*z)/1.12))-.82);
      const glow=haze*(.07+.81*(1-z)**3);
      const ocean=earth.data[b+1]<24 && earth.data[b+2]>earth.data[b+1];
      for(let m=0;m<3;m++) {
        const base=t?earth.data[b+m]*(1-t)+region.data[d+m]*t:earth.data[b+m];
        const land=ocean?base*.9+(m===0?4:m===1?38:68):base*1.22;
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
  const abort=new AbortController();
  const sources=['assets/earth/world.webp?v=e8869e6fae3c','assets/earth/clouds.webp?v=0ce6ffb95638','assets/earth/france.webp?v=4d069f80ec1d'];
  const pending=new Map(),active=new Map(),previews=[];
  let gpu,cpu,started=false;
  function preview(i) {
    if(previews[i]) return previews[i];
    const c=document.createElement('canvas');
    c.width=sheet.width/3;c.height=sheet.height;
    c.getContext('2d').drawImage(sheet,-i*c.width,0);
    return previews[i]=c;
  }
  function image(i,visible) {
    const src=sources[i];
    if(!visible) return preview(i);
    const hit=active.get(i) ?? images.get(src);
    if(hit) {
      active.set(i,hit);
      return hit;
    }
    if(visible && !pending.has(i) && !abort.signal.aborted) {
      const job=loadImage(src,abort.signal);
      pending.set(i,job);
      job.then(result=>{
        pending.delete(i);
        if(abort.signal.aborted) return;
        active.set(i,result);
        draw.revision++;
        invalidate?.();
      },error=>{
        if(!abort.signal.aborted) console.warn('Using Earth preview',i,error.message);
      });
    }
    return preview(i);
  }
  function satellite(c,p,pixel,step) {
    if(!started) {
      started=true;
      if(new URLSearchParams(location.search).get('renderer')!=='canvas') gpu=globePass();
      if(gpu?.maxTexture>=5400 && (navigator.deviceMemory??8)>=4 && !navigator.connection?.saveData)
        sources[0]='assets/earth/world-hd.webp?v=c1fb426f0383';
    }
    const haze=refinement(pixel,1100,12500);
    const detail=1-refinement(pixel,1000,6200);
    const maps=[image(0,true),image(1,haze>0),image(2,detail>0 && globe.distance(p)<4900000)];
    if(!haze) active.delete(1);
    if(!detail) active.delete(2);
    const args=[c,maps,globe.angles(p),step/globe.R,haze,detail];
    if(!gpu?.draw(...args)) (cpu??=softwareGlobe())(...args);
  }
  let clearing;
  function draw(c,v,dpr,moving) {
    const {width:w,height:h}=c.canvas,px=v.pixel/dpr;
    const p={x:v.min.x+px*w/2,y:v.min.y+px*h/2,site:v.site};
    const {mix,region,model,reference}=v.plan ?? globe.plan(p,v.pixel);
    if(reference===1) {
      clearing=null;
      active.clear();
      return child.draw(c,v,dpr,false);
    }
    c.save();c.resetTransform();
    if(mix<1) satellite(c,p,v.pixel,px);
    else active.clear();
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
  draw.thumbnail=(c,p,step)=>(cpu??=softwareGlobe())(c,[preview(0),preview(1),preview(2)],
    globe.angles(p),step/globe.R,1,0);
  draw.satellite=satellite;
  draw.revision=0;
  draw.refine=landscapeRefinement(globe,satellite);
  draw.cancel=()=>{abort.abort();gpu?.cancel();};
  return draw;
}
