import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

/** The look and pose every dot object shares, read on each frame. */
export type HexDotsLook = {
  /** Shaded colour, then lit colour. */
  colors: string[];
  backgroundColor: string;
  /** Distance between dot centres, in CSS pixels. */
  dotSize: number;
  scale: number;
  glow: number;
  twinkle: number;
  /** Degrees the object sways either side of its rest turn. */
  sway: number;
  speed: number;
  /** Degrees the object leans toward the viewer. */
  tilt: number;
  /** Degrees the object rests at. */
  angle: number;
  interactive: boolean;
  active: boolean;
  dimmed: boolean;
  phase: number;
  paused: boolean;
};

/** What a scene's own uniforms can react to. */
export type HexDotsFrame = {
  /** Seconds of motion, stopped while paused. */
  t: number;
  dt: number;
  /** The pointer is over the object. */
  hover: boolean;
  /** 0 at rest, 1 when hovered or held active, eased. */
  focus: number;
  /** The pointer over the object, -1..1 each way, y down. */
  aimX: number;
  aimY: number;
  reduced: boolean;
};

export type HexDotsOptions = {
  /** GLSL that declares its own uniforms and defines `float map(vec3 p)` and `float tone(vec3 p, vec3 n)` (1 is plain). */
  scene: string;
  look: () => HexDotsLook;
  /** The scene's own uniforms for this frame. */
  extra?: (frame: HexDotsFrame) => Record<string, ShaderValue>;
  /** How far the whole object leans toward the pointer, in degrees. */
  lean?: number;
  maxDpr?: number;
};

const HEAD = `uniform vec3 uBg;uniform float uBgA;uniform vec3 uC0;uniform vec3 uC1;uniform float uCell;uniform float uScale;uniform float uYaw;uniform float uPitch;uniform float uBright;uniform float uFade;uniform float uGlow;uniform float uTwinkle;uniform float uT;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat2 rot2(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sdBox(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float sdCyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
`;

const MAIN = `
vec3 normalAt(vec3 p){const vec2 k=vec2(1.,-1.);float e=.002;return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e));}
void main(){
  vec2 px=gl_FragCoord.xy;
  vec2 p=px/uCell;
  vec2 r=vec2(1.,1.7320508);vec2 hh=r*.5;
  vec2 a=mod(p,r)-hh;vec2 b=mod(p-hh,r)-hh;
  vec2 g=dot(a,a)<dot(b,b)?a:b;
  vec2 id=p-g;
  vec2 uv=(id*uCell-.5*uResolution)/(.5*min(uResolution.x,uResolution.y));
  mat3 m=rotY(uYaw)*rotX(uPitch);
  vec3 ro=m*vec3(uv*1.3/max(uScale,.1),-4.);
  vec3 rd=m*vec3(0.,0.,1.);
  float t=0.;float near=9.;bool hit=false;
  for(int i=0;i<80;i++){float d=map(ro+rd*t);near=min(near,d);if(d<.002){hit=true;break;}t+=d;if(t>8.)break;}
  float f=length(g);
  float aa=1./uCell;
  vec3 col=vec3(0.);float alpha=0.;
  if(hit){
    vec3 q=ro+rd*t;
    vec3 n0=normalAt(q);
    vec3 n=n0*m;
    vec3 L=normalize(vec3(-.55,.7,-.5));
    float diff=max(dot(n,L),0.);
    float rim=pow(1.-abs(n.z),2.);
    float lum=(.15+.7*diff+.42*rim+.1*uv.y)*tone(q,n0);
    float tw=step(1.-.05*uTwinkle,h21(id+floor(uT*1.6+h21(id)*9.)));
    lum=clamp(lum*uBright+tw*.3*lum,0.,1.6);
    float rad=.5*(.6+.24*min(lum,1.));
    float cov=1.-smoothstep(rad-aa,rad+aa,f);
    vec3 c=mix(uC0,uC1,smoothstep(.5,1.15,lum))*(.3+.9*lum);
    c=mix(c,vec3(1.),.18*smoothstep(1.,1.6,lum));
    float halo=exp(-f*4.)*lum*uGlow*.22*(1.-cov);
    col=c*cov+uC1*halo;alpha=clamp(cov+halo,0.,1.);
  }else{
    float hz=exp(-near*12.)*uGlow*.3*uBright;
    float cov=1.-smoothstep(.2-aa,.2+aa,f);
    col=uC0*hz*cov*1.6;alpha=hz*cov;
  }
  col*=uFade;alpha*=uFade;
  vec3 o=uBg*uBgA*(1.-alpha)+col;
  gl_FragColor=vec4(o,max(uBgA,alpha));
}`;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Draws a 3D scene as glowing dots on a hexagonal grid: each dot takes the light of the surface behind it. Handles sway, pointer lean, focus and dimming; the scene adds its own shape and motion. Returns the cleanup. */
export function mountHexDots(canvas: HTMLCanvasElement, host: HTMLElement, options: HexDotsOptions): () => void {
  const { scene, look, extra, lean = 14, maxDpr = 2 } = options;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cache = new Map<string, [number, number, number]>();
  const col = (value: string): [number, number, number] => {
    let c = cache.get(value);
    if (!c) {
      c = cssColor(value, host);
      cache.set(value, c);
    }
    return c;
  };
  const s = { t: 0, last: 0, over: false, aimX: 0, aimY: 0, leanX: 0, leanY: 0, bright: 1, fade: 1, flat: 0, focus: 0, colorsAt: 0 };
  const onMove = (event: PointerEvent) => {
    const r = host.getBoundingClientRect();
    s.aimX = ((event.clientX - r.left) / Math.max(r.width, 1)) * 2 - 1;
    s.aimY = ((event.clientY - r.top) / Math.max(r.height, 1)) * 2 - 1;
    s.over = true;
  };
  const onLeave = () => {
    s.over = false;
  };
  host.addEventListener('pointermove', onMove, { passive: true });
  host.addEventListener('pointerleave', onLeave);
  const stop = mountShader(canvas, {
    fragment: HEAD + scene + MAIN,
    maxDpr: Math.max(0.5, Math.min(maxDpr, 2)),
    uniforms: () => {
      const v = look();
      const now = performance.now();
      const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
      s.last = now;
      if (!v.paused && !reduced) s.t += dt * v.speed;
      if (now - s.colorsAt > 1000) {
        s.colorsAt = now;
        cache.clear();
      }
      const hover = v.interactive && s.over;
      const ease = 1 - Math.exp(-dt * 6);
      s.bright += ((v.dimmed ? 0.8 : v.active || hover ? 1.3 : 1) - s.bright) * ease;
      s.fade += ((v.dimmed ? 0.4 : 1) - s.fade) * ease;
      s.flat += ((v.dimmed ? 1 : 0) - s.flat) * ease;
      s.focus += ((v.active || hover ? 1 : 0) - s.focus) * ease;
      s.leanX += ((hover ? s.aimX : 0) - s.leanX) * ease;
      s.leanY += ((hover ? s.aimY : 0) - s.leanY) * ease;
      const swing = reduced ? 0 : Math.sin((s.t + v.phase) * 0.7) * v.sway;
      const yaw = (v.angle + swing + s.leanX * lean) * (1 - s.flat * 0.6);
      const pitch = (v.tilt - s.leanY * lean * 0.7) * (1 - s.flat * 0.5);
      const clear = v.backgroundColor === 'transparent';
      const px = canvas.width / Math.max(canvas.clientWidth, 1);
      const own = extra?.({ t: s.t, dt, hover, focus: s.focus, aimX: s.aimX, aimY: s.aimY, reduced }) ?? {};
      return {
        uBg: clear ? [0, 0, 0] : col(v.backgroundColor),
        uBgA: clear ? 0 : 1,
        uC0: col(v.colors[0] ?? '#334155'),
        uC1: col(v.colors[1] ?? v.colors[0] ?? '#e2e8f0'),
        uCell: Math.max(2, v.dotSize) * px,
        uScale: v.scale,
        uYaw: toRad(yaw),
        uPitch: toRad(pitch),
        uBright: s.bright,
        uFade: s.fade,
        uGlow: v.glow,
        uTwinkle: v.twinkle,
        uT: s.t,
        ...own,
      };
    },
  });
  return () => {
    stop();
    host.removeEventListener('pointermove', onMove);
    host.removeEventListener('pointerleave', onLeave);
  };
}
