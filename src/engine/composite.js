// An optional WebGL 2 pass for a repeating field with two independent
// materials and an exposed base. Each material can have its own period.
// The mask comes from the same ordered paths used by the point inspector.
// The outer silhouette and other fields keep their exact Canvas clips.
function fieldComposite(fields,key,background,foreground) {
  const mode=new URLSearchParams(location.search).get('renderer');
  let status=mode==='canvas'?'disabled':'cold',jobs=[],timer,frames=0;
  let gl,canvas,program,last;
  const textures=[],transforms=[];
  const idle=window.requestIdleCallback?.bind(window) ?? (fn=>setTimeout(fn,16));
  const stop=window.cancelIdleCallback?.bind(window) ?? clearTimeout;
  function release() {
    stop(timer);
    jobs=[];
    if(gl) {
      for(const texture of textures) gl.deleteTexture(texture);
      if(program) gl.deleteProgram(program);
      canvas.width=canvas.height=1;
      if(!gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    gl=canvas=program=last=null;
    transforms.length=textures.length=0;
    status='disabled';
  }
  function setup() {
    canvas=document.createElement('canvas');
    gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,
      failIfMajorPerformanceCaveat:mode!=='webgl'});
    if(!gl) return release();
    canvas.addEventListener('webglcontextlost',release,{once:true});
    program=gl.createProgram();
    function attach(type,source) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,'#version 300 es\n'+source);
      gl.compileShader(shader);
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,`out vec2 uv;
      void main() {
        vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
        uv=vec2(p.x,1.-p.y);
        gl_Position=vec4(2.*p-1.,0.,1.);
      }`);
    attach(gl.FRAGMENT_SHADER,`precision highp float;
      in vec2 uv;
      uniform sampler2D base,mask,under,over;
      uniform vec4 baseST,underST,overST;
      out vec4 result;
      void main() {
        vec2 p=baseST.xy+uv*baseST.zw;
        vec2 m=texture(mask,p).rg;
        vec3 a=texture(under,underST.xy+uv*underST.zw).rgb;
        vec3 b=texture(over,overST.xy+uv*overST.zw).rgb;
        vec3 c=texture(base,p).rgb;
        result=vec4((1.-m.r-m.g)*a+m.r*b+m.g*c,1.);
      }`);
    gl.linkProgram(program);
  }
  function upload(name,id,mask=false) {
    const {size,sample,layers}=fields[id].get();
    let source;
    if(mask) {
      source=document.createElement('canvas');
      source.width=source.height=1024;
      const c=source.getContext('2d',{alpha:false});
      c.scale(source.width/size,source.height/size);
      for(const z of layers) if(z.path) {
        c.fillStyle=z.next===foreground?'#f00':'#0f0';
        c.fill(z.path);
      }
    } else source=sample(Infinity);
    const unit=textures.length,texture=gl.createTexture();
    textures.push(texture);
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(gl.getUniformLocation(program,name),unit);
    if(!mask) transforms.push([1e6/size,gl.getUniformLocation(program,name+'ST')]);
  }
  function advance() {
    try {
      jobs.shift()();
      if(status==='disabled') return;
      if(jobs.length) timer=idle(advance);
      else if(gl.getError()===gl.NO_ERROR) status='ready';
      else release();
    } catch {release();}
  }
  function warm() {
    if(status!=='cold') return;
    status='loading';
    // Never block a zoom waiting for shader compilation or uploads.
    jobs=[setup,()=>{
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return release();
      gl.useProgram(program);
    },()=>upload('base',key),()=>upload('mask',key,true),
      ()=>upload('under',background),()=>upload('over',foreground)];
    timer=idle(advance);
  }
  function draw(c,v,dpr) {
    if(status!=='ready' || gl.isContextLost()) return false;
    // A parent repeat can straddle the screen. Its clips share one
    // synchronous paint call and one viewport object.
    if(v===last) {
      c.drawImage(canvas,0,0);
      return true;
    }
    const {width:w,height:h}=c.canvas;
    if(canvas.width!==w || canvas.height!==h) {
      canvas.width=w;canvas.height=h;
      if(gl.drawingBufferWidth!==w || gl.drawingBufferHeight!==h) return false;
      gl.viewport(0,0,w,h);
    }
    for(const [k,location] of transforms) {
      // Reduce the origin in doubles before narrowing to GPU floats.
      const scale=v.pixel*k/dpr;
      gl.uniform4f(location,(v.min.x*k)%1,(v.min.y*k)%1,w*scale,h*scale);
    }
    gl.drawArrays(gl.TRIANGLES,0,3);
    last=v;
    frames++;
    c.drawImage(canvas,0,0);
    return true;
  }
  return {warm,draw,release,get status(){return status;},get frames(){return frames;}};
}
