'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type PrintRevealProps = {
  /** The image to print; it must be served with CORS headers when it is on another origin. */
  src?: string;
  /** Show the whole image, or crop it to fill the container. */
  fit?: 'contain' | 'cover';
  /** One ink, two inks at different screen angles, or full colour. */
  mode?: 'mono' | 'duotone' | 'color';
  /** Shape of the halftone marks. */
  shape?: 'dot' | 'ellipse' | 'square' | 'diamond' | 'line' | 'cross';
  /** Spacing of the halftone screen, in pixels. */
  cellSize?: number;
  /** Rotation of the screen, in degrees. */
  angle?: number;
  /** Scales every mark; below 1 keeps them apart, above 1 lets them merge sooner. */
  dotScale?: number;
  /** Colour of the printed marks. */
  inkColor?: string;
  /** Second ink used in duotone mode. */
  accentColor?: string;
  /** Background the image is printed on; match it to the page. */
  paperColor?: string;
  /** Tonal contrast applied before printing. */
  contrast?: number;
  /** Shifts the image lighter or darker before printing. */
  brightness?: number;
  /** Prints a negative of the image. */
  invert?: boolean;
  /** Gives the marks ragged, ink-spread edges, 0 to 1. */
  roughness?: number;
  /** Offsets the ink layers like a slightly misaligned press, 0 to 1. */
  misregistration?: number;
  /** Radius of the area around the pointer where the dots swell into the real photo, in pixels. */
  revealRadius?: number;
  /** Width of the band where the dots grow into the photo; 0 is a hard edge. */
  softness?: number;
  /** Seconds the revealed trail takes to shrink back into print; 0 turns the trail off. */
  linger?: number;
  /** Start as the photo and print wherever the pointer goes. */
  reverse?: boolean;
  /** Lets the reveal drift around on its own while the pointer is away. */
  wander?: boolean;
  /** Clicking sends a ring of colour rippling out through the print. */
  clickBurst?: boolean;
  /** Grows the dots in from the centre on load. */
  intro?: boolean;
  className?: string;
  style?: CSSProperties;
};

const SAMPLE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 400'%3E%3Cdefs%3E%3ClinearGradient id='s' x2='0' y2='1'%3E%3Cstop stop-color='%231b2a6b'/%3E%3Cstop offset='.7' stop-color='%23f08a5d'/%3E%3Cstop offset='1' stop-color='%23f9d56e'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='600' height='400' fill='url(%23s)'/%3E%3Ccircle cx='300' cy='250' r='70' fill='%23fff3c4'/%3E%3Cpath d='M0 300 L140 210 L260 300 L400 190 L600 310 V400 H0Z' fill='%23141a33'/%3E%3C/svg%3E";
const SHAPES = ['dot', 'ellipse', 'square', 'diamond', 'line', 'cross'];
const MODES = ['mono', 'duotone', 'color'];
const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `precision highp float;
uniform sampler2D uImage;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform vec4 uRect;
uniform vec4 uRing;
uniform vec3 uInk;
uniform vec3 uAccent;
uniform vec3 uPaper;
uniform float uCell, uAngle, uDotScale, uContrast, uBright, uInvert, uRough, uMisreg, uReverse, uIntro, uMode, uShape, uReady;

float hash(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 v) {
  vec2 i = floor(v), f = fract(v);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec4 photo(vec2 p) {
  vec2 uv = (p - uRect.xy) / uRect.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
  return texture2D(uImage, uv);
}
vec3 tone(vec3 c) {
  c = (c - 0.5) * uContrast + 0.5 + uBright;
  return clamp(mix(c, 1.0 - c, uInvert), 0.0, 1.0);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
float amount(vec3 c, float a, float channel, float dark) {
  float v;
  if (channel < 0.5) v = dark > 0.5 ? luma(c) : 1.0 - luma(c);
  else if (channel < 1.5) v = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) * 1.4;
  else if (channel < 2.5) v = dark > 0.5 ? c.r : 1.0 - c.r;
  else if (channel < 3.5) v = dark > 0.5 ? c.g : 1.0 - c.g;
  else v = dark > 0.5 ? c.b : 1.0 - c.b;
  return clamp(v, 0.0, 1.0) * a;
}
float screen(vec2 p, float ang, float channel, vec2 off, float grow, float dark) {
  float s = sin(ang), c = cos(ang);
  vec2 q = mat2(c, -s, s, c) * (p + off);
  vec2 id = floor(q / uCell) + 0.5;
  vec2 centre = id * uCell;
  vec2 world = mat2(c, s, -s, c) * centre - off;
  vec4 t = photo(world);
  float v = amount(tone(t.rgb), t.a, channel, dark);
  float away = length(world - uRes * 0.5) / max(1.0, length(uRes) * 0.5);
  v *= clamp((uIntro * 1.6 - away) * 3.0, 0.0, 1.0);
  float r = (sqrt(v) * 0.74 * uDotScale + grow * 0.28 * step(0.001, t.a)) * uCell;
  r *= 1.0 + uRough * (hash(id) - 0.5) * 0.45;
  vec2 d = q - centre;
  float dist;
  if (uShape < 0.5) dist = length(d);
  else if (uShape < 1.5) dist = length(d * vec2(0.75, 1.5));
  else if (uShape < 2.5) dist = max(abs(d.x), abs(d.y)) * 1.25;
  else if (uShape < 3.5) dist = (abs(d.x) + abs(d.y)) * 0.9;
  else if (uShape < 4.5) dist = abs(d.y) * 1.5;
  else dist = min(abs(d.x), abs(d.y)) * 2.4 + max(abs(d.x), abs(d.y)) * 0.25;
  dist += uRough * (noise(p * 0.35) - 0.5) * uCell * 0.24;
  return smoothstep(r + 0.7, r - 0.7, dist);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float m = texture2D(uMask, p / uRes).r;
  float ringAt = length(p - uRing.xy);
  float band = max(12.0, uCell * 3.0);
  m = max(m, uRing.w * (1.0 - smoothstep(0.0, band, abs(ringAt - uRing.z))));
  m = mix(m, 1.0 - m, uReverse);
  float dark = step(luma(uPaper), 0.5);
  vec2 slip = vec2(uMisreg * uCell * 0.55);
  vec3 col = uPaper;
  float grow = smoothstep(0.05, 0.8, m);
  if (uMode < 0.5) {
    col = mix(col, uInk, screen(p, uAngle, 0.0, vec2(0.0), grow, dark));
  } else if (uMode < 1.5) {
    col = mix(col, uAccent, screen(p, uAngle + 0.5236, 1.0, slip, grow, dark));
    col = mix(col, uInk, screen(p, uAngle, 0.0, vec2(0.0), grow, dark));
  } else {
    float a = screen(p, uAngle + 0.2618, 2.0, slip, grow, dark);
    float b = screen(p, uAngle + 1.309, 3.0, -slip, grow, dark);
    float c = screen(p, uAngle, 4.0, vec2(slip.x, -slip.y), grow, dark);
    if (dark > 0.5) col = clamp(col + vec3(a, b, c), 0.0, 1.0);
    else col = col * (1.0 - vec3(a, b, c));
  }
  vec4 t = photo(p);
  vec3 real = mix(uPaper, t.rgb, t.a);
  col = mix(col, real, smoothstep(0.4, 0.95, m));
  gl_FragColor = vec4(mix(uPaper, col, uReady), 1.0);
}`;

/** An image printed in halftone that turns back into the photo under the pointer. */
export function PrintReveal({
  src = SAMPLE,
  fit = 'cover',
  mode = 'mono',
  shape = 'dot',
  cellSize = 6,
  angle = 45,
  dotScale = 1,
  inkColor = '#120f17',
  accentColor = '#ff4f2a',
  paperColor = '#ffffff',
  contrast = 1.1,
  brightness = 0,
  invert = false,
  roughness = 0,
  misregistration = 0,
  revealRadius = 160,
  softness = 0.6,
  linger = 1.2,
  reverse = false,
  wander = false,
  clickBurst = true,
  intro = true,
  className,
  style,
}: PrintRevealProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ fit, mode, shape, cellSize, angle, dotScale, inkColor, accentColor, paperColor, contrast, brightness, invert, roughness, misregistration, revealRadius, softness, linger, reverse, wander, clickBurst });

  useEffect(() => {
    latest.current = { fit, mode, shape, cellSize, angle, dotScale, inkColor, accentColor, paperColor, contrast, brightness, invert, roughness, misregistration, revealRadius, softness, linger, reverse, wander, clickBurst };
  });

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const gl = cv?.getContext('webgl', { antialias: false, alpha: false });
    if (!el || !cv || !gl) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const program = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!program || !vs || !fs) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const spots = new Map<string, WebGLUniformLocation | null>();
    const loc = (name: string) => {
      if (!spots.has(name)) spots.set(name, gl.getUniformLocation(program, name));
      return spots.get(name) ?? null;
    };
    const texture = (unit: number) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };
    const imageTex = texture(0);
    const maskTex = texture(1);
    gl.uniform1i(loc('uImage'), 0);
    gl.uniform1i(loc('uMask'), 1);

    const mask = document.createElement('canvas');
    const mctx = mask.getContext('2d');
    const probe = document.createElement('span');
    probe.style.display = 'none';
    el.appendChild(probe);
    const rgb = (value: string) => {
      probe.style.color = '';
      probe.style.color = value;
      const parts = getComputedStyle(probe).color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
      return [(parts[0] ?? 0) / 255, (parts[1] ?? 0) / 255, (parts[2] ?? 0) / 255];
    };

    const picture = new Image();
    let ready = false;
    let ratio = 1;
    let frame = 0;
    let last = 0;
    let time = 0;
    let visible = false;
    let grown = intro && !still ? 0 : 1;
    const pointer = { x: 0, y: 0, inside: false };
    const ring = { x: 0, y: 0, r: 0, k: 0 };

    const fitCanvas = () => {
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(el.clientWidth * ratio));
      cv.height = Math.max(1, Math.round(el.clientHeight * ratio));
      mask.width = Math.max(1, Math.round(el.clientWidth / 3));
      mask.height = Math.max(1, Math.round(el.clientHeight / 3));
      gl.viewport(0, 0, cv.width, cv.height);
    };

    const draw = (dt: number) => {
      const o = latest.current;
      const w = cv.width;
      const h = cv.height;
      if (mctx) {
        mctx.globalCompositeOperation = 'source-over';
        mctx.fillStyle = `rgba(0, 0, 0, ${o.linger > 0 ? Math.min(1, Math.max(0.06, (dt * 2.5) / o.linger)) : 1})`;
        mctx.fillRect(0, 0, mask.width, mask.height);
        let x = pointer.x;
        let y = pointer.y;
        let on = pointer.inside;
        if (!on && o.wander && !still) {
          x = el.clientWidth * (0.5 + 0.34 * Math.sin(time * 0.55));
          y = el.clientHeight * (0.5 + 0.3 * Math.sin(time * 0.83 + 1.1));
          on = true;
        }
        if (on) {
          const k = mask.width / Math.max(1, el.clientWidth);
          const r = o.revealRadius * k;
          const glow = mctx.createRadialGradient(x * k, y * k, Math.min(r - 0.5, r * (1 - Math.max(0, o.softness))), x * k, y * k, r);
          glow.addColorStop(0, '#ffffff');
          glow.addColorStop(1, '#000000');
          mctx.globalCompositeOperation = 'lighten';
          mctx.fillStyle = glow;
          mctx.fillRect(x * k - r, y * k - r, r * 2, r * 2);
        }
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, maskTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      }
      const iw = picture.naturalWidth || 1;
      const ih = picture.naturalHeight || 1;
      const scale = o.fit === 'contain' ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
      gl.uniform2f(loc('uRes'), w, h);
      gl.uniform4f(loc('uRect'), (w - iw * scale) / 2, (h - ih * scale) / 2, iw * scale, ih * scale);
      gl.uniform4f(loc('uRing'), ring.x * ratio, ring.y * ratio, ring.r * ratio, ring.k);
      const ink = rgb(o.inkColor);
      const accent = rgb(o.accentColor);
      const paper = rgb(o.paperColor);
      gl.uniform3f(loc('uInk'), ink[0], ink[1], ink[2]);
      gl.uniform3f(loc('uAccent'), accent[0], accent[1], accent[2]);
      gl.uniform3f(loc('uPaper'), paper[0], paper[1], paper[2]);
      gl.uniform1f(loc('uCell'), Math.max(2, o.cellSize) * ratio);
      gl.uniform1f(loc('uAngle'), (o.angle * Math.PI) / 180);
      gl.uniform1f(loc('uDotScale'), o.dotScale);
      gl.uniform1f(loc('uContrast'), o.contrast);
      gl.uniform1f(loc('uBright'), o.brightness);
      gl.uniform1f(loc('uInvert'), o.invert ? 1 : 0);
      gl.uniform1f(loc('uRough'), o.roughness);
      gl.uniform1f(loc('uMisreg'), o.misregistration);
      gl.uniform1f(loc('uReverse'), o.reverse ? 1 : 0);
      gl.uniform1f(loc('uIntro'), grown);
      gl.uniform1f(loc('uMode'), Math.max(0, MODES.indexOf(o.mode)));
      gl.uniform1f(loc('uShape'), Math.max(0, SHAPES.indexOf(o.shape)));
      gl.uniform1f(loc('uReady'), ready ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      if (ready) grown = Math.min(1, grown + dt / 1.1);
      if (ring.k > 0) {
        ring.r += dt * 520;
        ring.k = Math.max(0, ring.k - dt * 0.9);
      }
      draw(dt);
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (still) draw(0);
      else if (visible) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const local = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const k = rect.width ? el.clientWidth / rect.width : 1;
      return { x: (event.clientX - rect.left) * k, y: (event.clientY - rect.top) * k };
    };
    const onMove = (event: PointerEvent) => {
      const p = local(event);
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.inside = p.x >= 0 && p.y >= 0 && p.x <= el.clientWidth && p.y <= el.clientHeight;
      if (still) draw(1);
    };
    const onDown = (event: PointerEvent) => {
      if (!latest.current.clickBurst || still) return;
      const p = local(event);
      ring.x = p.x;
      ring.y = p.y;
      ring.r = 0;
      ring.k = 1;
    };

    picture.crossOrigin = 'anonymous';
    picture.onload = () => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, imageTex);
      const side = Math.min(2048, Math.max(picture.naturalWidth, picture.naturalHeight, 512));
      const copy = document.createElement('canvas');
      const fitScale = side / Math.max(picture.naturalWidth || side, picture.naturalHeight || side);
      copy.width = Math.max(1, Math.round((picture.naturalWidth || side) * fitScale));
      copy.height = Math.max(1, Math.round((picture.naturalHeight || side) * fitScale));
      copy.getContext('2d')?.drawImage(picture, 0, 0, copy.width, copy.height);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
        ready = true;
      } catch {
        ready = false;
      }
      draw(0);
    };
    picture.src = src;

    fitCanvas();
    draw(0);
    const ro = new ResizeObserver(() => {
      fitCanvas();
      draw(0);
    });
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerdown', onDown);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerdown', onDown);
      picture.onload = null;
      probe.remove();
      gl.deleteTexture(imageTex);
      gl.deleteTexture(maskTex);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
    };
  }, [src, intro]);

  return (
    <div ref={root} data-slot="print-reveal" className={cn('relative block min-h-60 w-full overflow-hidden', className)} style={{ background: paperColor, ...style }}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 block size-full" />
    </div>
  );
}
