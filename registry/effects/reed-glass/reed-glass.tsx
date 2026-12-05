'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type ReedGlassProps = {
  /** Width of the root. */
  width?: string | number;
  /** Height of the root. */
  height?: string | number;
  /** Classes for the root element. */
  className?: string;
  /** Image shown through the glass. Without one a built-in color field is shown. */
  imageSrc?: string;
  /** Video shown through the glass instead of the image; it plays muted and loops. */
  videoSrc?: string;
  /** Number of glass reeds across the frame. */
  stripeCount?: number;
  /** Slant of the reeds in degrees. */
  angle?: number;
  /** How rounded each reed is. */
  lensCurvature?: number;
  /** How far each reed shifts the picture. */
  refraction?: number;
  /** Width of the bright edge of each reed. */
  edgeWidth?: number;
  /** Brightness of the reed edges. */
  edgeBrightness?: number;
  /** How fast the reeds slide; negative values slide the other way. */
  speed?: number;
  /** Color fringing at the reed edges. */
  chromaticAberration?: number;
  /** How crisp the reed edges are. */
  edgeSharpness?: number;
  /** Speed of the ripple along the reeds. */
  waveSpeed?: number;
  /** Strength of the ripple along the reeds. */
  waveAmount?: number;
  /** Frosted blur of the glass. */
  frostAmount?: number;
};


type Batch = { data: Float32Array; mode: 'points' | 'lines' | 'triangles'; kind?: number };

type GLOptions = {
  vertex: string;
  fragment: string;
  maxDpr: number;
  uniforms: () => Record<string, ShaderValue>;
  /** Geometry as vec4 per vertex; rebuilt when key() changes. Without it one full-canvas triangle is drawn. */
  build?: () => Batch[];
  key?: () => string;
  /** Image or video sampled as uTex. */
  source?: () => TexImageSource | null;
  live?: () => boolean;
  /** False keeps drawing while the canvas is off screen. */
  restOffscreen?: () => boolean;
};

// one program, vec4 attribute "a", premultiplied blending
function mountGL(canvas: HTMLCanvasElement, o: GLOptions): () => void {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return () => {};
  const head = 'precision highp float;uniform vec2 uResolution;uniform float uKind;uniform sampler2D uTex;uniform vec2 uTexSize;\n';
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, head + source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program = gl.createProgram();
  const vs = compile(gl.VERTEX_SHADER, o.vertex);
  const fs = compile(gl.FRAGMENT_SHADER, o.fragment);
  if (!program || !vs || !fs) return () => {};
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, 'a');
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.enableVertexAttribArray(0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const full: Batch = { data: new Float32Array([-1, -1, 0, 1, 3, -1, 0, 1, -1, 3, 0, 1]), mode: 'triangles' };
  let batches: Batch[] = [];
  let buffers: (WebGLBuffer | null)[] = [];
  let key = '\u0000';
  const texture = o.source ? gl.createTexture() : null;
  let loaded: TexImageSource | null = null;
  const locations = new Map<string, WebGLUniformLocation | null>();
  const locate = (name: string) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame = 0;
  let visible = false;
  let lost = false;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, o.maxDpr);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  };

  const upload = () => {
    for (const buffer of buffers) gl.deleteBuffer(buffer);
    batches = o.build ? o.build() : [full];
    buffers = batches.map((batch) => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, batch.data, gl.STATIC_DRAW);
      return buffer;
    });
  };

  const draw = () => {
    if (lost) return;
    resize();
    const values = o.uniforms();
    const next = o.key ? o.key() : '';
    if (next !== key) {
      key = next;
      upload();
    }
    const image = texture && o.source ? o.source() : null;
    if (texture && image && (image !== loaded || o.live?.())) {
      try {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        loaded = image;
      } catch {
        loaded = image;
      }
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(locate('uResolution'), canvas.width, canvas.height);
    for (const name in values) {
      const value = values[name];
      const loc = locate(name);
      if (loc === null) continue;
      if (typeof value === 'number') gl.uniform1f(loc, value);
      else if (value.length === 2) gl.uniform2f(loc, value[0], value[1]);
      else if (value.length === 3) gl.uniform3f(loc, value[0], value[1], value[2]);
      else if (value.length === 4) gl.uniform4f(loc, value[0], value[1], value[2], value[3]);
    }
    batches.forEach((batch, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.uniform1f(locate('uKind'), batch.kind ?? 0);
      gl.drawArrays(batch.mode === 'points' ? gl.POINTS : batch.mode === 'lines' ? gl.LINES : gl.TRIANGLES, 0, batch.data.length / 4);
    });
  };

  const loop = () => {
    draw();
    frame = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (still) draw();
    else if (visible || o.restOffscreen?.() === false) frame = requestAnimationFrame(loop);
  };
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(frame);
  };

  draw();
  const ro = new ResizeObserver(() => draw());
  ro.observe(canvas);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  io.observe(canvas);
  canvas.addEventListener('webglcontextlost', onLost);

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    io.disconnect();
    canvas.removeEventListener('webglcontextlost', onLost);
    for (const buffer of buffers) gl.deleteBuffer(buffer);
    if (texture) gl.deleteTexture(texture);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  };
}

const POINT_VERTEX = `uniform float uT;uniform vec2 uMouse;uniform vec2 uVel;uniform float uHover;uniform float uIntro;uniform float uAge;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uStripeCount;
uniform float uAngle;
uniform float uLensCurvature;
uniform float uRefraction;
uniform float uEdgeWidth;
uniform float uEdgeBrightness;
uniform float uChromaticAberration;
uniform float uEdgeSharpness;
uniform float uWaveSpeed;
uniform float uWaveAmount;
uniform float uFrostAmount;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec4 over(vec3 bg,float bgA,vec3 c,float a){a=clamp(a,0.0,1.0);return vec4(c*a+bg*bgA*(1.0-a),a+bgA*(1.0-a));}
attribute vec4 a;void main(){gl_Position=vec4(a.xy,0.0,1.0);}`;
const FRAGMENT = `uniform float uT;uniform vec2 uMouse;uniform vec2 uVel;uniform float uHover;uniform float uIntro;uniform float uAge;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uStripeCount;
uniform float uAngle;
uniform float uLensCurvature;
uniform float uRefraction;
uniform float uEdgeWidth;
uniform float uEdgeBrightness;
uniform float uChromaticAberration;
uniform float uEdgeSharpness;
uniform float uWaveSpeed;
uniform float uWaveAmount;
uniform float uFrostAmount;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec4 over(vec3 bg,float bgA,vec3 c,float a){a=clamp(a,0.0,1.0);return vec4(c*a+bg*bgA*(1.0-a),a+bgA*(1.0-a));}
uniform float uSlide;uniform float uHasTex;
vec3 field(vec2 uv){
  vec2 p=uv*2.0-1.0;
  float t=uT*0.05;
  vec3 c=vec3(0.06,0.04,0.14);
  c=mix(c,vec3(0.35,0.18,0.95),smoothstep(0.9,0.0,length(p-vec2(-0.45+0.1*sin(t),0.25))));
  c=mix(c,vec3(1.0,0.45,0.78),smoothstep(0.75,0.0,length(p-vec2(0.4,-0.2+0.1*cos(t)))));
  c=mix(c,vec3(1.0,0.72,0.35),smoothstep(0.5,0.0,length(p-vec2(0.05,0.55))));
  return c;
}
vec3 pick(vec2 uv){
  if(uHasTex<0.5)return field(uv);
  float ca=uResolution.x/uResolution.y;
  float ta=uTexSize.x/max(uTexSize.y,1.0);
  vec2 q=uv-0.5;
  if(ca>ta)q.y*=ta/ca;else q.x*=ca/ta;
  return texture2D(uTex,clamp(q+0.5,0.0,1.0)).rgb;
}
vec3 frosted(vec2 uv){
  if(uFrostAmount<=0.0)return pick(uv);
  vec3 c=vec3(0.0);
  float r=uFrostAmount*0.012;
  for(int i=0;i<8;i++){
    float a=float(i)*2.3999+hash(uv*500.0)*6.28;
    float d=sqrt((float(i)+0.5)/8.0)*r;
    c+=pick(uv+vec2(cos(a),sin(a))*d);
  }
  return c/8.0;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  mat2 R=rot(radians(uAngle));
  vec2 r=R*p;
  float n=max(uStripeCount,1.0);
  float s=r.x/asp*n+uSlide*n;
  s+=uWaveAmount*0.25*sin(r.y*6.0+uT*uWaveSpeed);
  float f=fract(s)-0.5;
  float slope=sign(f)*pow(abs(f)*2.0,max(uLensCurvature,0.05));
  float shift=-slope*uRefraction*2.5;
  vec2 off=vec2(shift,0.0)*rot(radians(uAngle));
  off/=vec2(asp,1.0);
  float ca=uChromaticAberration*0.012*slope;
  vec2 dir=normalize(off+1e-6);
  vec3 col;
  col.r=frosted(uv+off+dir*ca).r;
  col.g=frosted(uv+off).g;
  col.b=frosted(uv+off-dir*ca).b;
  float e=abs(f)*2.0;
  float w=max(uEdgeWidth*2.0*n*0.5,0.0001);
  float soft=mix(0.5,0.02,uEdgeSharpness)*w+0.001;
  float edge=smoothstep(1.0-w-soft,1.0-w+soft,e);
  col+=edge*uEdgeBrightness*2.0;
  gl_FragColor=vec4(col,1.0);
}`;

/** An image seen through slanted fluted glass whose reeds slide slowly across it. */
export function ReedGlass({
  width = '100%',
  height = '100%',
  className = '',
  imageSrc,
  videoSrc,
  stripeCount = 6,
  angle = -13,
  lensCurvature = 0.49,
  refraction = 0.07,
  edgeWidth = 0.02,
  edgeBrightness = 0.05,
  speed = 0.1,
  chromaticAberration = 0.5,
  edgeSharpness = 0.5,
  waveSpeed = 1,
  waveAmount = 0,
  frostAmount = 0,
}: ReedGlassProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ imageSrc, videoSrc, stripeCount, angle, lensCurvature, refraction, edgeWidth, edgeBrightness, speed, chromaticAberration, edgeSharpness, waveSpeed, waveAmount, frostAmount });
  const api = useRef({ pulse: (_x: number, _y: number) => {}, replay: () => {} });

  useEffect(() => {
    latest.current = { imageSrc, videoSrc, stripeCount, angle, lensCurvature, refraction, edgeWidth, edgeBrightness, speed, chromaticAberration, edgeSharpness, waveSpeed, waveAmount, frostAmount };
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clicks: [number, number, number][] = [];
    let time = still ? 4 : 0;
    let age = still ? 99 : 0;
    let last = performance.now();
    let px = 0.5;
    let py = 0.5;
    let mx = 0.5;
    let my = 0.5;
    let vx = 0;
    let vy = 0;
    let inside = false;
    let hover = 0;
    let slide = 0;
    let shown = '';
    let media: HTMLImageElement | HTMLVideoElement | null = null;
    let ready = false;
    const load = (image?: string, video?: string) => {
      const key = (video ?? '') + '|' + (image ?? '');
      if (key === shown) return;
      shown = key;
      ready = false;
      if (media instanceof HTMLVideoElement) {
        media.pause();
        media.removeAttribute('src');
        media.load();
      }
      media = null;
      if (video) {
        const v = document.createElement('video');
        v.crossOrigin = 'anonymous';
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.autoplay = true;
        v.oncanplay = () => {
          ready = true;
          void v.play().catch(() => {});
        };
        v.src = video;
        media = v;
      } else if (image) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          ready = true;
        };
        img.src = image;
        media = img;
      }
    };

    const local = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      px = (event.clientX - rect.left) / Math.max(rect.width, 1);
      py = 1 - (event.clientY - rect.top) / Math.max(rect.height, 1);
      inside = px >= 0 && px <= 1 && py >= 0 && py <= 1;
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest?.('a, button, input, select, textarea, label')) return;
      local(event);
      if (inside) {
        clicks.unshift([px, py, 0]);
        clicks.length = Math.min(clicks.length, 4);
      }
    };
    const onLeave = () => {
      inside = false;
    };
    api.current = {
      pulse: (x, y) => {
        clicks.unshift([x, y, 0]);
        clicks.length = Math.min(clicks.length, 4);
      },
      replay: () => {
        age = 0;
      },
    };

    const stop = mountGL(el, {
      vertex: POINT_VERTEX,
      source: () => (ready ? media : null),
      live: () => media instanceof HTMLVideoElement,
      fragment: FRAGMENT,
      maxDpr: Math.min(window.devicePixelRatio || 1, 2),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const gap = (now - last) / 1000;
        const dt = Math.min(gap, 0.1);
        last = now;
        const step = still ? 0 : dt;
        time += step * 1;

        age += step;
        for (const click of clicks) click[2] += step;
        const k = 1 - Math.exp(-dt * 6);
        const ox = mx;
        const oy = my;
        mx += (px - mx) * k;
        my += (py - my) * k;
        if (dt > 0) {
          vx += ((mx - ox) / dt - vx) * k;
          vy += ((my - oy) / dt - vy) * k;
        }
        hover += ((inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));
        const at = (i: number): [number, number, number] => clicks[i] ?? [0.5, 0.5, 99];
        slide += step * v.speed;
        load(v.imageSrc, v.videoSrc);
        return {
          uT: time,
          uMouse: [mx, my],
          uVel: [vx, vy],
          uHover: hover,
          uIntro: 1,
          uAge: age,
          uClick0: at(0),
          uClick1: at(1),
          uClick2: at(2),
          uClick3: at(3),
          uStripeCount: v.stripeCount,
          uAngle: v.angle,
          uLensCurvature: v.lensCurvature,
          uRefraction: v.refraction,
          uEdgeWidth: v.edgeWidth,
          uEdgeBrightness: v.edgeBrightness,
          uChromaticAberration: v.chromaticAberration,
          uEdgeSharpness: v.edgeSharpness,
          uWaveSpeed: v.waveSpeed,
          uWaveAmount: v.waveAmount,
          uFrostAmount: v.frostAmount,
          uSlide: slide,
          uHasTex: ready ? 1 : 0,
        };
      },
    });

    window.addEventListener('pointermove', local, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      stop();
      if (media instanceof HTMLVideoElement) media.pause();
      window.removeEventListener('pointermove', local);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div data-slot="reed-glass" className={cn('relative block h-full min-h-60 w-full overflow-hidden', className)} style={{ width, height, }}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 block size-full" />

    </div>
  );
}
