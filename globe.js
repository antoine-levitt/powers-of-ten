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
    const scale=Math.min(1,Math.sqrt(650000/(width*height)));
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

// The three largest views are longitude/latitude maps. The others
// occupy fixed footprints around the woodland in the local tangent plane.
function planetRenderer(scene,invalidate,child) {
  const {globe}=scene,{origin,sheet}=globe;
  const abort=new AbortController();
  const sources=['earth/world.webp','earth/clouds.webp','earth/france.webp','earth/basin.webp',
    'earth/region.webp','earth/bois.webp','earth/forest.webp','earth/crowns.webp','earth/canopy.webp','earth/gap.webp','earth/clearing.webp',
    'earth/sea.webp','earth/desert.webp','earth/city.webp'];
  const km=globe.R*Math.PI/180,lon=km*Math.cos(48.43*Math.PI/180);
  const patches=[
    [2.94*lon,2*km],[.82*lon,.56*km],[.22*lon,.14*km],
    [1900,1900],[370,370],[84,84],[18,18],[5,5]
  ];
  const pending=new Map(),active=new Map(),previews=[],prepared=new WeakMap();
  let gpu,cpu,started=false;
  function preview(i) {
    if(i>10) return;
    if(previews[i]) return previews[i];
    const c=document.createElement('canvas');
    c.width=sheet.width/3;c.height=sheet.height/4;
    c.getContext('2d').drawImage(sheet,-(i%3)*c.width,-Math.floor(i/3)*c.height);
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
        invalidate?.();
      },error=>{
        if(!abort.signal.aborted) console.warn('Using Earth preview',i,error.message);
      });
    }
    return preview(i);
  }
  // Fade the *edges* of each image once, in its own coordinates. The
  // clearing stays fixed within the canopy as the viewport moves.
  function feather(source) {
    if(prepared.has(source)) return prepared.get(source);
    const c=document.createElement('canvas');
    const w=c.width=source.width,h=c.height=source.height;
    const g=c.getContext('2d');
    g.drawImage(source,0,0);
    g.globalCompositeOperation='destination-in';
    for(const [x,y] of [[w,0],[0,h]]) {
      const fade=g.createLinearGradient(0,0,x,y);
      for(const [t,a] of [[0,0],[.05,.14],[.14,.86],[.19,1],[.81,1],[.86,.86],[.95,.14],[1,0]])
        fade.addColorStop(t,'rgba(0,0,0,'+a+')');
      g.fillStyle=fade;g.fillRect(0,0,w,h);
    }
    prepared.set(source,c);
    return c;
  }
  // Keep the orientation of close-up textures. Wrap a feathered strip
  // across each boundary instead of reflecting a neighbouring copy.
  const textures=new Map();
  function texture(key,source,quadrant) {
    const cached=textures.get(key);
    if(cached?.source===source) return cached.image;
    const c=document.createElement('canvas'),g=c.getContext('2d');
    const n=quadrant==null?1:2;
    const w=source.width/n,h=source.height/n,size=Math.min(620,Math.floor(w));
    const x=quadrant%2*w || 0,y=quadrant>=2?h:0;
    const tile=document.createElement('canvas'),pen=tile.getContext('2d');
    tile.width=tile.height=size;
    pen.drawImage(source,x+4,y+4,w-8,h-8,0,0,size,size);
    const overlap=Math.round(size*.15),period=size-overlap;
    c.width=period;c.height=size;
    g.drawImage(tile,0,0);
    function edge(ctx,vertical) {
      const grad=ctx.createLinearGradient(0,0,vertical?0:overlap,vertical?overlap:0);
      grad.addColorStop(0,'#000');grad.addColorStop(1,'#0000');
      ctx.globalCompositeOperation='destination-in';
      ctx.fillStyle=grad;ctx.fillRect(0,0,size,size);
      ctx.globalCompositeOperation='source-over';
    }
    pen.drawImage(tile,-period,0);
    edge(pen,false);
    g.drawImage(tile,0,0);
    tile.width=tile.height=period;
    pen.drawImage(c,0,0);
    g.drawImage(c,0,-period);
    edge(g,true);
    pen.drawImage(c,0,0);
    if(textures.size>=3) textures.delete(textures.keys().next().value);
    textures.set(key,{source,image:tile});
    return tile;
  }
  // Surface foam gives way to suspended specks as the water clears.
  // These are scale cues in front of the sample, never molecular sites.
  const overlays=new Map();
  function overlay(name) {
    if(overlays.has(name)) return overlays.get(name);
    const tile=document.createElement('canvas'),g=tile.getContext('2d');
    const size=tile.width=tile.height=768;
    let seed=823;
    const random=()=> (seed=1664525*seed+1013904223>>>0)/4294967296;
    for(let i=0;i<320;i++) {
      const x=24+720*random(),y=24+720*random(),r=1+19*random()**5;
      if(name==='quartz') {
        g.save();g.translate(x,y);
        g.rotate(-.43+random()*.2);
        g.fillStyle=random()>.5?'#fffbdd52':'#63472538';
        g.beginPath();g.ellipse(0,0,r*2,r*.18,0,0,2*Math.PI);g.fill();
        g.restore();
      } else {
        const bubble=name==='foam',a=bubble?r:r*.35;
        const light=g.createRadialGradient(x-.14*a,y-.18*a,0,x,y,a);
        light.addColorStop(0,bubble?'#77dbec18':'#e3ffeaaf');
        if(bubble) {
          light.addColorStop(.68,'#6cc7e828');light.addColorStop(.87,'#e2ffffa6');
          light.addColorStop(.94,'#053b5f73');
        }
        light.addColorStop(1,'#77c3ca00');
        g.fillStyle=light;g.fillRect(x-a,y-a,2*a,2*a);
        if(bubble) {
          g.fillStyle='#edffffdb';g.beginPath();g.arc(x-.44*a,y-.51*a,a*.19,0,2*Math.PI);g.fill();
        }
      }
    }
    overlays.set(name,tile);
    return tile;
  }
  const styles={
    sea:{index:11,color:'#11556b',sizes:[100000,3300,100,2.4]},
    desert:{index:12,color:'#deaa62',sizes:[95000,2300,23,.019]},
    wood:{index:6,color:'#3f5530',sizes:[45000,4500,690,110,18,5]}
  };
  const photos={};
  for(const [topic,,lon,lat] of landscapeViews) photos[topic]=globe.position(lon,lat);
  photos.wood=photos.woodland;
  function landscape(c,v,dpr,p,alpha,needed,moving) {
    const type=globe.kind(p),region=globe.regional(type,v.pixel);
    if(p.site?.habitat) {
      // Draw the same landscape on both sides of the coordinate rebase.
      // Leaves resolve over it before the ground beneath them appears.
      const ground=1-refinement(v.pixel,.00065,.0035);
      const foliage=1-refinement(v.pixel,type==='crop' ? .004 : .008,type==='crop' ? .009 : .031);
      const plants=()=>globe.models[type].paint(c,v,dpr,p,1,moving,child,{ground,foliage});
      if(ground<1) globe.land.paint(c,v,dpr,globe.absolute(p),1,moving,foliage?plants:null);
      else plants();
      return;
    }
    if(type==='snow' && v.pixel<1e-9) {
      c.globalAlpha=1;
      if(v.pixel>1e-9/16) globe.land.paint(c,{...v,defer:null},dpr,globe.absolute(p),1,moving);
      else {c.fillStyle='#cee3ef';c.fillRect(0,0,c.canvas.width,c.canvas.height);}
      return drawWater(c,v,dpr);
    }
    if(region<1) {
      const close=type==='farm'?'wood':type;
      closeUp(c,region?{...v,defer:null}:v,dpr,p,alpha,needed,moving,close);
    }
    if(region) globe.land.paint(c,v,dpr,globe.absolute(p),alpha*region,moving);
  }
  function closeUp(c,v,dpr,p,alpha,needed,moving,type) {
    if(type==='city') {
      c.globalAlpha=1;
      c.fillStyle='#bcad99';c.fillRect(0,0,c.canvas.width,c.canvas.height);
      return scene.floor.detail.paint('concrete',c,v,dpr);
    }
    const model=globe.models[type];
    if(model) return model.paint(c,v,dpr,p,alpha,moving,child);
    const {index,color,sizes}=styles[type];
    const {width:w,height:h}=c.canvas;
    const centre=globe.absolute(p),reference=photos[type];
    const factor=dpr/v.pixel;
    function repeat(tile,span,amount,x,y) {
      const pattern=c.createPattern(tile,'repeat'),s=span*factor/tile.width;
      const offset=(d,b)=>b/2-((d+span*.5)%span)*factor;
      pattern.setTransform(new DOMMatrix([s,0,0,s,offset(x,w),offset(y,h)]));
      c.globalAlpha=amount;
      c.fillStyle=pattern;c.fillRect(0,0,w,h);
    }
    if(type==='sea' && v.pixel<=1/24000) return globe.ocean.paint(c,v,dpr);
    const micro=type==='sea'?refinement(1/v.pixel,1e3,1e5):
      type==='wood'?0:refinement(1/v.pixel,1e5,1e7);
    if(micro<1) {
      // Only decode the two levels being blended, including on deep links.
      const fades=sizes.map((span,i)=>i?refinement(span/v.pixel,55,880):1);
      const first=fades.lastIndexOf(1);
      for(let i=first;i<sizes.length && fades[i]>0;i++) {
        const wood=type==='wood',id=wood?index+Math.max(0,i-1):index;
        needed.add(id);
        const src=image(id,true);
        if(!src) {
          c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(0,0,w,h);
          break;
        }
        const tile=texture(id+':'+i,src,wood?null:i);
        repeat(tile,sizes[i],alpha*fades[i],centre.x-reference.x,centre.y-reference.y);
      }
    }
    if(type==='desert' && v.pixel<.003 && v.pixel>.000015) {
      // Distant grains break up the long transition from ripples to sand.
      const sheet=image(index,true);
      if(sheet) repeat(texture('grains',sheet,3),.15,
        refinement(.15/v.pixel,50,450)*(1-refinement(.019/v.pixel,260,1250)),
        centre.x-reference.x,centre.y-reference.y);
    }
    if(!micro) return;
    c.globalAlpha=micro;
    const wash=c.createLinearGradient(0,0,w,h);
    const sea=type==='sea';
    wash.addColorStop(0,sea?'#338b9a':'#d6c6a9');
    wash.addColorStop(1,sea?'#0c3f59':'#678885');
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    c.globalAlpha=1;
    const scales=sea?[.08]:[.00068,.000047];
    for(const span of scales) {
      const k=span/v.pixel;
      const opacity=refinement(k,90,760)*(1-refinement(k,2100,26000));
      if(!opacity) continue;
      const tile=overlay(sea ? span>.001?'foam':'specks' : 'quartz');
      repeat(tile,span*.5,opacity*(sea ? .75 : 1),p.x,p.y);
    }
    c.globalAlpha=1;
    if(sea) globe.ocean.paint(c,v,dpr);
    else scene.floor.detail.paint('silicaSteps',c,v,dpr);
  }
  function draw(c,v,dpr,moving) {
    const {width:w,height:h}=c.canvas,px=v.pixel/dpr;
    const p={x:v.min.x+px*w/2,y:v.min.y+px*h/2,site:v.site};
    const mix=globe.blend(p,v.pixel);
    const x=(origin.x-v.min.x)/px,y=(origin.y-v.min.y)/px;
    const far=Math.max(x,w-x,y,h-y);
    const layers=[],needed=new Set();
    let background=mix<1;
    for(let n=patches.length-1;background && n>=0;n--) {
      const [a,b]=patches[n],sw=a/px,sh=b/px;
      if(x+sw/2<0 || x-sw/2>w || y+sh/2<0 || y-sh/2>h) continue;
      const alpha=refinement(sw/Math.min(w,h),.17,1.18);
      if(!alpha) continue;
      needed.add(n+3);
      const source=image(n+3,sw>170);
      if(alpha===1 && far<.31*Math.min(sw,sh)) {
        layers.push({source,sw,sh,alpha});
        background=false;
        break;
      }
      layers.push({source:feather(source),sw,sh,alpha});
    }
    c.save();c.resetTransform();
    if(background) {
      if(!started) {
        started=true;
        if(new URLSearchParams(location.search).get('renderer')!=='canvas') gpu=globePass();
      }
      const haze=refinement(v.pixel,1100,12500);
      const detail=1-refinement(v.pixel,1000,6200);
      needed.add(0);
      if(haze) needed.add(1);
      if(detail) needed.add(2);
      const maps=[image(0,true),image(1,haze>0),image(2,detail>0 && globe.distance(p)<4900000)];
      const args=[c,maps,globe.angles(p),px/globe.R,haze,detail];
      if(!gpu?.draw(...args)) (cpu??=softwareGlobe())(...args);
    }
    for(const {source,sw,sh,alpha} of layers.reverse()) {
      c.globalAlpha=alpha;
      c.drawImage(source,x-sw/2,y-sh/2,sw,sh);
    }
    if(mix) landscape(c,v,dpr,p,mix,needed,moving);
    for(const id of active.keys()) if(!needed.has(id)) active.delete(id);
    c.restore();
  }
  draw.cancel=()=>{abort.abort();gpu?.cancel();};
  return draw;
}
