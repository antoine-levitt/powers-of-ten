// Positions and extents in metres, screen distances in CSS pixels.
class Camera {
  constructor(scene) {
    this.scene = scene;
    // A view owns its navigation state. Search previews never change
    // the local origin or projection of another camera.
    this.navigation=scene.navigation?.(this);
    this.z = 0;
  }
  resize(w, h) {
    // Keep the physical span of the short side across a phone rotation.
    // At home, refit the whole specimen to the new viewport instead.
    const wide=this.z<0 && this.z===this.minZoom;
    const planet=this.z<0 && this.z===this.earthZoom && !this.centre?.site;
    const span=this.z!==0 && this.pixel*Math.min(this.w,this.h);
    this.w = w;
    this.h = h;
    this.base = this.scene.fit ?
      Math.max(this.scene.width/(w*.91),this.scene.height/(h*.79)) :
      Math.min(this.scene.width/w,this.scene.height/h);
    if(planet) this.z=this.earthZoom;
    else if(wide) this.z=this.minZoom;
    else if(span) this.z=Math.max(this.minZoom,Math.min(this.maxZoom,Math.log10(this.base*Math.min(w,h)/span)));
    if (!this.centre) this.centre = this.home;
    this.navigation?.resize?.(this.centre);
  }
  get home() {
    const {width, height, focus} = this.scene;
    if(this.scene.fit) return {x:focus,y:height/2};
    const inset = this.w * this.base / 2;
    return {x: Math.max(inset, Math.min(width - inset, focus)), y: height / 2};
  }
  // The familiar specimen framing stays at zero. An enclosing scene
  // extends the range below it without changing the existing zoom scale.
  get minZoom() { return this.navigation?.minZoom?.() ?? this.earthZoom; }
  get earthZoom() {
    return this.scene.overview ? Math.min(0,Math.log10(this.base/this.scene.overview(this.w,this.h))) : 0;
  }
  get forestZoom() {
    return this.scene.woodland ? Math.log10(this.base/this.scene.woodland(this.w,this.h)) : this.minZoom;
  }
  get maxZoom() { return this.navigation?.maxZoom?.() ?? this.scene.maxZoom ?? 3; }
  get pixel() { return this.base * 10 ** -this.z; }
  get middle() { return {x:this.w / 2, y:this.h / 2}; }
  world({x,y}) {
    const dx=(x-this.w/2)*this.pixel,dy=(y-this.h/2)*this.pixel;
    if(this.navigation) return this.navigation.world(this.centre,dx,dy,this.pixel);
    return {x:this.centre.x+dx,y:this.centre.y+dy,site:this.centre.site};
  }
  screen(point) {
    const {x,y}=this.navigation ? this.navigation.offset(this.centre,point,this.pixel) :
      {x:point.x-this.centre.x,y:point.y-this.centre.y};
    return {x:this.w/2+x/this.pixel,y:this.h/2+y/this.pixel};
  }
  // Project both ends. The measurement axis lives in the same frame
  // as the selected point, which need not align with the screen axes.
  measure(point,{axis,start,end,offset=0}) {
    const at=d=>this.screen({...point,x:point.x+d*axis.x-offset*axis.y,
      y:point.y+d*axis.y+offset*axis.x});
    const a=at(start),b=at(end),dx=b.x-a.x,dy=b.y-a.y;
    return {x:a.x,y:a.y,length:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)*180/Math.PI};
  }
  // Detail limits stop an approach. They must never turn a pan into
  // a zoom, reverse a pinch, or change the scale of a saved view.
  zoomLimit(anchor) {
    const span=this.navigation?.minSpan?.(anchor);
    return span ? Math.min(this.maxZoom,Math.log10(this.base*Math.min(this.w,this.h)/span)) : this.maxZoom;
  }
  move(anchor,pointer,z) {
    if(z>this.z) z=Math.min(z,Math.max(this.z,this.zoomLimit(anchor)));
    this.place(anchor,pointer,z);
  }
  // Put a fixed world point under the current pointer or pinch midpoint.
  place(anchor, pointer, z) {
    z=this.navigation?.limit?.(anchor,z) ?? z;
    this.z = Math.max(this.minZoom, Math.min(this.maxZoom, z));
    const dx=(pointer.x-this.w/2)*this.pixel,dy=(pointer.y-this.h/2)*this.pixel;
    if(this.navigation) {
      this.centre=this.navigation.place(this.centre,anchor,dx,dy,this.pixel);
      return;
    }
    const {width,height,extent}=this.scene;
    const min=extent?.min ?? {x:0,y:0},max=extent?.max ?? {x:width,y:height};
    this.centre = {
      x: Math.max(min.x, Math.min(max.x, anchor.x-dx)),
      y: Math.max(min.y, Math.min(max.y, anchor.y-dy))
    };
  }
  get viewport() {
    // A projection may supply a different drawing frame. By default
    // the renderer receives a tangent plane centred on the camera.
    if(this.navigation?.viewport) return this.navigation.viewport(this);
    const {x,y}=this.centre,w=this.w*this.pixel/2,h=this.h*this.pixel/2;
    return {min:{x:x-w,y:y-h},max:{x:x+w,y:y+h},pixel:this.pixel,site:this.centre.site};
  }
}
