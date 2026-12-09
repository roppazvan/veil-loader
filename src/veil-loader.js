/**
 * veil-loader — a dark, soft-edged loading placeholder that reveals a picture by brightness.
 *
 *   import 'veil-loader';                       // once, in the browser
 *   <veil-loader><img src="result.png" alt=""></veil-loader>
 *   await loader.reveal();                      // or loader.setAttribute('phase', 'done')
 *
 * Attributes: phase="loading|done", radius, feather, result-radius (px or % of width), speed, keep-ratio.
 * Property:   phase            Method: reveal(): Promise<void>            Event: "veil-revealed"
 * Full reference: README.md, llms.txt, custom-elements.json, examples/
 */
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr,uT,uLight,uAppear,uRv,uR,uF,uRR,uMode;
uniform vec3 uBase;
uniform sampler2D uImg,uLuma;
const float TAU=6.2831853;
const float LOOP=5.;

float sdBox(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
// smooth vector field that repeats every LOOP seconds
vec2 flow(vec2 q,float ph){float a=TAU*uT/LOOP;
return .6*vec2(sin(q.y*5.1+a+ph)+.6*sin(q.x*7.3-q.y*3.1-2.*a+ph*1.7),
               cos(q.x*4.7-a+ph*1.3)+.6*sin(q.y*6.7+q.x*2.9+2.*a+ph*.7));}
// one pass of light: a single soft band that fades in near one side, crosses, and fades out.
// k = (time its centre crosses the middle, travel direction, speed, peak), turn = how the direction eases in,
// shape = (entry lag, bow, s-curve), fin/fout = fade windows; lead lets the band arrive early along the tile's edge
float sweep(vec2 q,float lead,vec4 k,vec4 turn,vec3 shape,vec2 fin,vec2 fout){
float tau=mod(uT-k.x+.5*LOOP,LOOP)-.5*LOOP;
float th=k.y+turn.x*(1.-smoothstep(turn.y,turn.z,tau))+turn.w*smoothstep(.1,.8,tau);
vec2 n=vec2(cos(th),sin(th));
vec2 d=q-.5;
float along=dot(d,vec2(-n.y,n.x));
float pos=k.z*tau+shape.x*(1.-smoothstep(-1.,-.4,tau));
float u=dot(d,n)-pos+shape.y*along*along+shape.z*along*along*along-lead;
float env=smoothstep(fin.x,fin.y,tau)*(1.-smoothstep(fout.x,fout.y,tau));
return k.w*env*exp(-u*u/.0485);
}
// three passes every five seconds; the numbers are fitted to a reference recording
float light(vec2 q,float lead){
return sweep(q,lead,vec4(0.06,-.770,.642,1.113),vec4(.070,-.04,.61,.113),vec3(-.02,-.21,.30),vec2(-1.24,-.775),vec2(.10,.965))
      +sweep(q,lead,vec4(1.68,.992,.638,1.175),vec4(.372,-1.24,-.52,.003),vec3(.05,-.02,0.),vec2(-1.14,-.74),vec2(.255,.94))
      +sweep(q,lead,vec4(3.14,-.768,.660,1.175),vec4(-.136,-.85,-.29,.055),vec3(-.03,.21,.19),vec2(-.98,-.50),vec2(.195,1.405));
}
// the dot grid: a slightly skewed triangular lattice, about 70 dots across the tile
const vec2 B1=vec2(78.08,24.92),B2=vec2(26.41,78.02);
const vec2 A1=vec2(.014357,-.004859),A2=vec2(-.004583,.014372);
const float PITCH=.0146;
float latDist(vec2 x){
vec2 f=fract(vec2(dot(B1,x),dot(B2,x))+.5)-.5; vec2 s=sign(f);
vec2 r0=f.x*A1+f.y*A2,r1=(f.x-s.x)*A1+f.y*A2,r2=f.x*A1+(f.y-s.y)*A2,r3=(f.x-s.x)*A1+(f.y-s.y)*A2;
return sqrt(min(min(dot(r0,r0),dot(r1,r1)),min(dot(r2,r2),dot(r3,r3))));
}
// quick small-scale wander that keeps the three colours from sitting still against each other
vec2 wig(vec2 q,float ph){float a=TAU*uT/LOOP;return vec2(sin(q.x*17.+q.y*9.-7.*a+ph),sin(q.y*19.-q.x*8.-6.*a+1.7*ph));}
float grain(vec2 p){vec3 k=fract(vec3(p.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}

void main(){
vec2 S=uRes/uDpr;
vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr;
vec2 q=p/S; float W=S.x;
vec2 c=p-.5*S, hb=.5*S;
float e=-sdBox(c,hb,uR);
// glassy rim: the pattern bunches up as it nears the edge
vec2 nrm=normalize(vec2(sdBox(c+vec2(1.,0.),hb,uR)-sdBox(c-vec2(1.,0.),hb,uR),
                        sdBox(c+vec2(0.,1.),hb,uR)-sdBox(c-vec2(0.,1.),hb,uR))+1e-5);
float rim=1.-smoothstep(0.,.04*W,e); rim*=rim;
vec2 warp=flow(q,0.);
float aVeil=smoothstep(0.,max(uF,.75),e);
vec3 col; float alpha;

if(uMode<.5){
  // the light reaches the tile's edge slightly before the interior
  float lead=.04*(1.-smoothstep(0.,.128*W,e));
  // the grey ground follows the light as it is; the dots see it split by colour, red higher and blue lower
  float Lg=min(light(q,lead)*uLight,1.1);
  vec3 L=vec3(light(q+vec2(0.,.047),lead)*uLight,Lg,light(q-vec2(0.,.047),lead)*uLight);
  // dots slide down and to the left as the light arrives, and back as it leaves
  vec2 x=p/W+nrm*rim*.02+vec2(.0215,-.0215)*Lg+warp*.3*PITCH;
  vec2 oR=mix(vec2(.0040,.0034),vec2(.0062,-.0008),min(Lg,1.))+.0018*wig(q,0.);
  vec2 oB=mix(vec2(.0044,.0013),vec2(-.0052,.0004),smoothstep(.2,.9,Lg))+.0018*wig(q,2.4);
  vec2 oG=.0008*wig(q,4.1);
  vec3 Lc=min(L,1.);
  vec3 rad=(.22+.035*Lc)*PITCH;
  float aa=max(.075*PITCH,.7/(W*uDpr));
  vec3 dist=vec3(latDist(x-oR),latDist(x-oG),latDist(x-oB));
  vec3 m=1.-smoothstep(rad-aa,rad+aa,dist);
  col=uBase+.262*Lg+.31*(1.-pow(1.-Lc,vec3(1.6)))*m;
  alpha=aVeil;
}else{
  // each point surfaces when the front reaches its brightness: bright first, dark last
  float M=texture2D(uLuma,q).r;
  float drift=sin(q.x*7.+1.3)*sin(q.y*6.+.7)+.5*sin(q.x*13.-q.y*9.);
  float tau=uRv-(.14+.30*(1.-M)+.03*drift);
  float lead=.25*smoothstep(-.19,-.10,tau)+.75*smoothstep(-.10,-.04,tau);
  float bloom=smoothstep(-.065,0.,tau)*exp(-max(tau-.03,0.)/.06);
  float settle=smoothstep(-.05,.2,tau);
  vec3 img=texture2D(uImg,q+warp*.012*(1.-settle)).rgb;
  float halo=smoothstep(-.05,-.01,tau)*(1.-smoothstep(0.,.05,tau));
  float dark=1.-dot(img,vec3(.299,.587,.114));
  vec3 lit=min(img*(1.+.6*bloom),1.);
  lit+=(1.-lit)*min(.32*halo+.5*dark*dark*bloom,1.);
  col=mix(uBase,lit,lead);
  const float N=52.;
  float rd=mix(.04,.1,smoothstep(-.17,-.02,tau))*(1.-.45*smoothstep(.02,.15,tau));
  float da=smoothstep(-.18,-.09,tau)*(1.-smoothstep(.06,.26,tau));
  float d=latDist((p/W+warp*.6*PITCH)/1.26)/PITCH;
  float aa=max(.06,.7*N/(W*uDpr));
  float dots=.85*(1.-smoothstep(rd-aa,rd+aa,d))+.25*exp(-d*d/(6.*rd*rd+1e-4));
  col+=(1.-col)*min(dots,1.)*da;
  float aImg=clamp(-sdBox(c,hb,uRR)*uDpr+.5,0.,1.);
  alpha=mix(aVeil,aImg,lead);
}
col+=(grain(gl_FragCoord.xy)-.5)/255.;
gl_FragColor=vec4(col,1.)*alpha*uAppear;
}`;

const FADE = 0.2, HOLD = 0.05, REVEAL = 0.95, APPEAR = 0.35;

// On a server there is no HTMLElement; importing must still be safe, the element just isn't defined.
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;

export class VeilLoader extends Base {
  static get observedAttributes() { return ['phase', 'radius', 'feather', 'result-radius', 'speed']; }
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>
      :host{display:block;position:relative;aspect-ratio:1;overflow:hidden}
      canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
      ::slotted(*){position:absolute;inset:0;width:100%;height:100%;object-fit:cover;visibility:hidden}
      :host([revealed]) ::slotted(*){visibility:visible}
      :host([revealed]) canvas{display:none}
    </style><slot></slot><canvas aria-hidden="true"></canvas>`;
    this._canvas = this.shadowRoot.querySelector('canvas');
    this._t = 0; this._last = 0; this._raf = 0; this._visible = true;
    this._state = 'loading'; this._mark = 0; this._born = 0; this._img = null;
    this._frame = this._frame.bind(this);
  }
  connectedCallback() {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'img');
    // a framework may have set .phase before this class was defined; hand it to the accessor
    if (Object.prototype.hasOwnProperty.call(this, 'phase')) { const v = this.phase; delete this.phase; this.phase = v; }
    this._initGL();
    this._canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    this._canvas.addEventListener('webglcontextrestored', () => { this._initGL(); if (this._state === 'revealing') this._finish(); this._draw(); });
    this._onSync = () => this._sync();
    this._ro = new ResizeObserver(() => this._resize()); this._ro.observe(this);
    this._io = new IntersectionObserver((e) => { this._visible = e[0].isIntersecting; this._sync(); }); this._io.observe(this);
    this._still = matchMedia('(prefers-reduced-motion: reduce)'); this._still.addEventListener('change', this._onSync);
    document.addEventListener('visibilitychange', this._onSync);
    this._ready = true; this._born = performance.now();
    this._resize();
    if (this.getAttribute('phase') === 'done') this._startReveal();
    this._sync();
  }
  disconnectedCallback() {
    this._ready = false;
    cancelAnimationFrame(this._raf); this._raf = 0;
    this._ro.disconnect(); this._io.disconnect();
    this._still.removeEventListener('change', this._onSync);
    document.removeEventListener('visibilitychange', this._onSync);
  }
  attributeChangedCallback(name, was, now) {
    if (!this._ready || was === now) return;
    if (name === 'phase') { if (now === 'done') this._startReveal(); else this._restart(); }
    this._applyShape(); this._sync();
  }
  /** "loading" or "done"; mirrors the phase attribute. */
  get phase() { return this.getAttribute('phase') === 'done' ? 'done' : 'loading'; }
  set phase(v) { this.setAttribute('phase', v === 'done' ? 'done' : 'loading'); }
  /** Start the reveal. Resolves once the picture is fully shown. */
  reveal() {
    return new Promise((resolve) => {
      if (this._state === 'done') return resolve();
      this.addEventListener('veil-revealed', () => resolve(), { once: true });
      this.phase = 'done';
    });
  }
  // a length attribute: "14%" is a share of the width, "99" is pixels
  _len(name, fallbackShare) {
    const raw = this.getAttribute(name), w = this.clientWidth, v = parseFloat(raw);
    if (!Number.isFinite(v)) return fallbackShare * w;
    return /%\s*$/.test(raw) ? v / 100 * w : v;
  }
  _applyShape() {
    const half = Math.min(this.clientWidth, this.clientHeight) / 2;
    this._F = Math.max(0, Math.min(this._len('feather', 0.034), half));
    this._R = Math.max(this._F, Math.min(this._len('radius', 0.14), half));
    this._RR = Math.max(0, Math.min(this._len('result-radius', 0.056), half));
    this.style.borderRadius = this._RR.toFixed(2) + 'px';
  }

  _initGL() {
    this._gl = null;
    const gl = this._canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) { this._ctx = this._canvas.getContext('2d'); return; }
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('veil-loader:', gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error('veil-loader:', gl.getProgramInfoLog(prog)); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this._u = {};
    for (const n of ['uRes', 'uDpr', 'uT', 'uLight', 'uAppear', 'uRv', 'uR', 'uF', 'uRR', 'uMode', 'uBase', 'uImg', 'uLuma']) this._u[n] = gl.getUniformLocation(prog, n);
    this._tex = [gl.createTexture(), gl.createTexture()];
    gl.uniform1i(this._u.uImg, 0); gl.uniform1i(this._u.uLuma, 1);
    this._gl = gl;
  }
  _resize() {
    const cw = this.clientWidth, ch = this.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, 2048 / Math.max(cw, ch, 1));
    const w = Math.max(1, Math.round(cw * dpr)), h = Math.max(1, Math.round(ch * dpr));
    const cv = this._canvas;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    this._dpr = cw ? w / cw : dpr;
    this._applyShape();
    if (this._state === 'revealing' && !this._upload()) this._finish();
    this._draw();
  }

  // picture → one texture at canvas size, plus a small blurred brightness map that orders the reveal
  _upload() {
    const gl = this._gl, img = this._img, cv = this._canvas;
    if (!gl || !img || !img.naturalWidth) return false;
    try {
      const w = cv.width, h = cv.height;
      const full = document.createElement('canvas'); full.width = w; full.height = h;
      const fc = full.getContext('2d'); fc.imageSmoothingQuality = 'high';
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      fc.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      const lw = 96, lh = Math.max(8, Math.round(96 * h / w));
      const small = document.createElement('canvas'); small.width = lw; small.height = lh;
      const sc = small.getContext('2d', { willReadFrequently: true });
      sc.drawImage(full, 0, 0, lw, lh);
      const px = sc.getImageData(0, 0, lw, lh).data; // throws for a cross-origin picture without CORS
      let a = new Float32Array(lw * lh), b = new Float32Array(lw * lh);
      for (let i = 0; i < a.length; i++) a[i] = (px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114) / 255;
      const blur = (src, dst, n, stride, lines, lineStride) => {
        for (let l = 0; l < lines; l++) for (let i = 0; i < n; i++) {
          let sum = 0, cnt = 0;
          for (let k = -4; k <= 4; k++) { const j = i + k; if (j >= 0 && j < n) { sum += src[l * lineStride + j * stride]; cnt++; } }
          dst[l * lineStride + i * stride] = sum / cnt;
        }
      };
      for (let pass = 0; pass < 3; pass++) { blur(a, b, lw, 1, lh, lw); blur(b, a, lh, lw, lw, 1); }
      let lo = 1, hi = 0; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; }
      const span = Math.max(hi - lo, 1e-3), out = new Uint8Array(lw * lh * 4);
      for (let i = 0; i < a.length; i++) { const v = Math.round((a[i] - lo) / span * 255); out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v; out[i * 4 + 3] = 255; }
      const setup = () => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._tex[0]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, full); setup();
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this._tex[1]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, lw, lh, 0, gl.RGBA, gl.UNSIGNED_BYTE, out); setup();
      return true;
    } catch (err) { console.warn('veil-loader: cannot read the picture, showing it without the reveal.', err); return false; }
  }

  async _startReveal() {
    if (this._state !== 'loading') return;
    const img = this._img = this.querySelector('img');
    this._state = 'waiting';
    if (img && !(img.complete && img.naturalWidth)) {
      // no source yet (a framework may set it a moment later): wait for it; otherwise wait for the decode
      if (!img.getAttribute('src') && !img.getAttribute('srcset')) await new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); });
      else { try { await img.decode(); } catch (e) { /* shown as-is below */ } }
    }
    if (this._state !== 'waiting') return;
    if (this._still.matches) { this._fitToPicture(); this._finish(); return; }
    this._state = 'fading'; this._mark = performance.now();
    this._sync();
  }
  _fitToPicture() {
    const img = this._img;
    if (!img || !img.naturalWidth || this.hasAttribute('keep-ratio')) return;
    if (this._ownRatio === undefined) this._ownRatio = this.style.aspectRatio; // whatever the page set inline
    this.style.aspectRatio = img.naturalWidth + ' / ' + img.naturalHeight;
  }
  _beginReveal() {
    this._fitToPicture();
    this._state = 'revealing'; this._mark = performance.now();
    this._resize(); // new shape; also uploads the picture
  }
  _finish() {
    if (this._state === 'done') return;
    this._state = 'done'; this.setAttribute('revealed', ''); this._sync();
    this.dispatchEvent(new CustomEvent('veil-revealed', { bubbles: true, composed: true }));
  }
  _restart() {
    this._state = 'loading'; this.removeAttribute('revealed');
    if (this._ownRatio !== undefined) { this.style.aspectRatio = this._ownRatio; this._ownRatio = undefined; }
    this._born = performance.now();
    this._resize();
  }

  _draw(now = performance.now()) {
    const cv = this._canvas, gl = this._gl;
    const since = (now - this._mark) / 1000;
    let lightAmt = 1, mode = 0, rv = 0;
    if (this._state === 'fading') { const k = Math.min(since / FADE, 1); lightAmt = 1 - k * k * (3 - 2 * k); }
    if (this._state === 'revealing') { mode = 1; rv = since; }
    const appear = this._still.matches ? 1 : Math.min((now - this._born) / 1000 / APPEAR, 1);
    if (gl) {
      const u = this._u;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(u.uRes, cv.width, cv.height);
      gl.uniform1f(u.uDpr, this._dpr);
      gl.uniform1f(u.uT, this._t % 5);
      gl.uniform1f(u.uLight, lightAmt);
      gl.uniform1f(u.uAppear, appear * appear * (3 - 2 * appear));
      gl.uniform1f(u.uRv, rv);
      gl.uniform1f(u.uR, this._R); gl.uniform1f(u.uF, this._F); gl.uniform1f(u.uRR, this._RR);
      gl.uniform1f(u.uMode, mode);
      gl.uniform3f(u.uBase, .09, .09, .09);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (this._ctx) { // no WebGL: one soft band on the dark surface
      const c = this._ctx, w = cv.width, h = cv.height, k = ((this._t % 5) / 5) * 2 - .5;
      c.clearRect(0, 0, w, h);
      c.fillStyle = '#181818'; c.beginPath(); c.roundRect(0, 0, w, h, this._R * this._dpr); c.fill();
      const g = c.createLinearGradient(w * (k - .4), h * (k + .4), w * (k + .4), h * (k - .4));
      g.addColorStop(0, 'rgba(150,150,155,0)'); g.addColorStop(.5, `rgba(150,150,155,${.55 * lightAmt})`); g.addColorStop(1, 'rgba(150,150,155,0)');
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'source-over';
    }
  }
  _shouldRun() {
    if (!this.isConnected || !this._visible || document.hidden || this._still.matches) return false;
    return this._state !== 'done' && this._state !== 'waiting' || false;
  }
  _sync() {
    const run = this._shouldRun();
    this.setAttribute('aria-busy', String(this._state !== 'done'));
    if (run && !this._raf) { this._last = performance.now(); this._raf = requestAnimationFrame(this._frame); }
    else if (!run) { cancelAnimationFrame(this._raf); this._raf = 0; this._draw(); }
  }
  _frame(now) {
    this._raf = 0;
    const speed = parseFloat(this.getAttribute('speed'));
    this._t += Math.min((now - this._last) / 1000, .1) * (Number.isFinite(speed) ? speed : 1);
    this._last = now;
    const since = (now - this._mark) / 1000;
    if (this._state === 'fading' && since >= FADE + HOLD) this._beginReveal();
    else if (this._state === 'revealing' && (!this._gl || since >= REVEAL)) this._finish();
    this._draw(now);
    if (this._shouldRun()) this._raf = requestAnimationFrame(this._frame);
  }
}
if (typeof customElements !== 'undefined' && !customElements.get('veil-loader')) customElements.define('veil-loader', VeilLoader);

export default VeilLoader;
