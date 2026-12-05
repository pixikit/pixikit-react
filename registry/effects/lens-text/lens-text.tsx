'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type LensTextProps = {
  /** The headline. Use \n for line breaks. */
  text?: string;
  /** The text colour before the glass pass. Follows the surrounding text by default. */
  color?: string;
  /** The amount of ambient distortion at rest. */
  warpStrength?: number;
  /** The size of the moving distortion cells. */
  warpScale?: number;
  /** The speed of the ambient motion. */
  speed?: number;
  /** How the pointer bends the text: magnify it, pull it inward or twist it. */
  lens?: 'bulge' | 'pinch' | 'swirl';
  /** The radius of the lens, as a share of the height. */
  pointerInfluence?: number;
  /** The strength of the lens. */
  pointerStrength?: number;
  /** How strongly the lens keeps wandering over the text while the pointer is away, 0 to 1. */
  idleDrift?: number;
  /** Colour fringing inside the lens and click ripples, 0 to 1. */
  chromatic?: number;
  /** A subtle channel split wherever the glass bends. */
  refraction?: number;
  /** Adds a soft ripple to the pointer lens. */
  ripple?: boolean;
  /** Clicking sends a shockwave ring through the text. */
  clickRipple?: boolean;
  /** Fades the text in from a strong warp that settles once it comes into view. */
  intro?: boolean;
  /** The font size. Numbers are pixels. The text shrinks to fit its container. */
  fontSize?: string | number;
  /** The font weight. */
  fontWeight?: string | number;
  /** The font family. */
  fontFamily?: string;
  /** The tracking. */
  letterSpacing?: string | number;
  /** The line height for text with line breaks. */
  lineHeight?: string | number;
  className?: string;
  style?: CSSProperties;
};

const PAD = 48;
const LENSES = { bulge: 0, pinch: 1, swirl: 2 } as const;

const VERTEX = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `precision highp float;
varying vec2 v;
uniform sampler2D uText;
uniform vec2 uSize;
uniform vec3 uColor;
uniform float uTime, uWarp, uScale, uLens, uRadius, uStrength, uLensOn, uChroma, uRefract, uRipple, uIntro, uClickAge;
uniform vec2 uPointer, uClick;
void main() {
  vec2 asp = vec2(uSize.x / uSize.y, 1.0);
  vec2 uv = v;
  vec2 q = uv * asp * uScale;
  vec2 w = vec2(sin(q.y * 3.1 + uTime * 1.3) + sin(q.x * 1.7 - uTime * 0.9 + q.y * 2.3), cos(q.x * 2.9 - uTime * 1.1) + cos(q.y * 1.9 + uTime * 0.7 + q.x * 2.1)) * 0.5;
  uv += w / asp * (uWarp + uIntro * 0.55) * 0.14;
  vec2 d = (uv - uPointer) * asp;
  float r = length(d);
  float f = smoothstep(uRadius, 0.0, r) * uLensOn;
  vec2 n = r > 0.0001 ? d / r : vec2(0.0);
  if (uLens < 0.5) uv -= d / asp * f * uStrength * 0.75;
  else if (uLens < 1.5) uv += d / asp * f * uStrength * 0.9;
  else {
    float a = f * uStrength * 3.2;
    uv = uPointer + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)) / asp;
  }
  uv += n / asp * sin(r * 46.0 - uTime * 5.0) * f * 0.007 * uRipple;
  vec2 dc = (uv - uClick) * asp;
  float rc = length(dc);
  float ring = exp(-pow((rc - uClickAge * 1.5) / 0.07, 2.0)) * max(0.0, 1.0 - uClickAge / 0.9);
  vec2 nc = rc > 0.0001 ? dc / rc : vec2(0.0);
  uv += nc / asp * ring * 0.05;
  float bend = f + ring + uIntro;
  vec2 split = n / asp * f * uChroma * 0.012 + nc / asp * ring * uChroma * 0.03 + vec2(uRefract * (bend + length(w) * uWarp) * 0.2, 0.0);
  float ar = texture2D(uText, uv + split).a;
  float ag = texture2D(uText, uv).a;
  float ab = texture2D(uText, uv - split).a;
  float core = min(ar, min(ag, ab));
  vec3 rgb = uColor * core + vec3(1.0, 0.5, 0.1) * max(ar - core, 0.0) + vec3(1.0, 0.9, 0.2) * max(ag - core, 0.0) * 0.3 + vec3(0.1, 0.35, 1.0) * max(ab - core, 0.0);
  float alpha = max(ar, max(ag, ab));
  gl_FragColor = vec4(rgb, alpha) * (1.0 - uIntro * 0.85);
}`;

function rgb(value: string, el: Element): [number, number, number] {
  const span = document.createElement('span');
  span.style.color = value;
  span.style.display = 'none';
  el.appendChild(span);
  const parts = getComputedStyle(span).color.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
  span.remove();
  return [(parts[0] ?? 0) / 255, (parts[1] ?? 0) / 255, (parts[2] ?? 0) / 255];
}

/** A headline seen through moving glass: it undulates at rest, bends under a lens that follows the pointer and ripples when clicked. */
export function LensText({
  text = 'Bend the moment',
  color = 'currentColor',
  warpStrength = 0.08,
  warpScale = 1.7,
  speed = 0.55,
  lens = 'bulge',
  pointerInfluence = 0.42,
  pointerStrength = 0.38,
  idleDrift = 0.2,
  chromatic = 0,
  refraction = 0.018,
  ripple = true,
  clickRipple = true,
  intro = true,
  fontSize = 'clamp(3rem, 10vw, 9rem)',
  fontWeight = 800,
  fontFamily = 'inherit',
  letterSpacing = '-0.06em',
  lineHeight = 0.9,
  className,
  style,
}: LensTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ color, warpStrength, warpScale, speed, lens, pointerInfluence, pointerStrength, idleDrift, chromatic, refraction, ripple, clickRipple });
  useEffect(() => {
    live.current = { color, warpStrength, warpScale, speed, lens, pointerInfluence, pointerStrength, idleDrift, chromatic, refraction, ripple, clickRipple };
  });

  useEffect(() => {
    const el = root.current;
    const line = ghost.current;
    const cv = canvas.current;
    if (!el || !line || !cv) return;
    const gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
    const fail = () => {
      line.style.color = 'inherit';
    };
    if (!gl) return fail();
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(shader));
        return null;
      }
      return shader;
    };
    const program = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!program || !vs || !fs) return fail();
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
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const spots = new Map<string, WebGLUniformLocation | null>();
    const u = (name: string) => {
      if (!spots.has(name)) spots.set(name, gl.getUniformLocation(program, name));
      return spots.get(name) ?? null;
    };

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pen = document.createElement('canvas');
    let width = 1;
    let height = 1;
    let frame = 0;
    let visible = false;
    let last = 0;
    let clock = 0;
    let settle = intro && !still ? 1 : 0;
    let lensOn = 0;
    let pointer: [number, number] | null = null;
    let seen = -10;
    const lensAt = [0.5, 0.5];
    const click = [0.5, 0.5];
    let clickAge = 10;
    let ink: [number, number, number] = [0, 0, 0];

    const raster = () => {
      const parent = el.parentElement;
      line.style.fontSize = '';
      if (parent) {
        const box = getComputedStyle(parent);
        const room = parent.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight);
        if (line.offsetWidth > room && room > 0) line.style.fontSize = `${room / line.offsetWidth}em`;
      }
      const style = getComputedStyle(line);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = line.offsetWidth + PAD * 2;
      height = line.offsetHeight + PAD * 2;
      cv.style.width = `${width}px`;
      cv.style.height = `${height}px`;
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      pen.width = cv.width;
      pen.height = cv.height;
      const ctx = pen.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#fff';
      if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
      for (const row of Array.from(line.querySelectorAll<HTMLElement>('[data-line]'))) {
        const probe = row.querySelector<HTMLElement>('[data-base]');
        ctx.fillText(row.textContent ?? '', PAD + row.offsetLeft, PAD + (probe ? probe.offsetTop : row.offsetTop + row.offsetHeight * 0.8));
      }
      gl.viewport(0, 0, cv.width, cv.height);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pen);
      ink = rgb(live.current.color, el);
    };

    const draw = () => {
      const o = live.current;
      gl.uniform2f(u('uSize'), width, height);
      gl.uniform3f(u('uColor'), ink[0], ink[1], ink[2]);
      gl.uniform1f(u('uTime'), clock * o.speed);
      gl.uniform1f(u('uWarp'), o.warpStrength);
      gl.uniform1f(u('uScale'), o.warpScale);
      gl.uniform1f(u('uLens'), LENSES[o.lens] ?? 0);
      gl.uniform1f(u('uRadius'), Math.max(0.01, o.pointerInfluence * 2));
      gl.uniform1f(u('uStrength'), o.pointerStrength);
      gl.uniform1f(u('uLensOn'), lensOn);
      gl.uniform1f(u('uChroma'), o.chromatic);
      gl.uniform1f(u('uRefract'), o.refraction);
      gl.uniform1f(u('uRipple'), o.ripple ? 1 : 0);
      gl.uniform1f(u('uIntro'), settle);
      gl.uniform1f(u('uClickAge'), clickAge);
      gl.uniform2f(u('uPointer'), lensAt[0], lensAt[1]);
      gl.uniform2f(u('uClick'), click[0], click[1]);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const tick = (now: number) => {
      const o = live.current;
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      clock += dt;
      clickAge += dt;
      if (settle > 0) settle = Math.max(0, settle - dt / 1.1) ** 1;
      let tx = 0.5 + Math.sin(clock * 0.5) * 0.32;
      let ty = 0.5 + Math.sin(clock * 0.83) * 0.16;
      let goal = Math.min(1, Math.max(0, o.idleDrift));
      if (pointer && clock - seen < 3) {
        const rect = cv.getBoundingClientRect();
        const x = (pointer[0] - rect.left) / Math.max(rect.width, 1);
        const y = (pointer[1] - rect.top) / Math.max(rect.height, 1);
        if (x > -0.2 && x < 1.2 && y > -0.6 && y < 1.6) {
          tx = x;
          ty = y;
          goal = 1;
        }
      }
      const ease = 1 - Math.pow(0.002, dt);
      lensAt[0] += (tx - lensAt[0]) * ease;
      lensAt[1] += (ty - lensAt[1]) * ease;
      lensOn += (goal - lensOn) * (1 - Math.pow(0.03, dt));
      draw();
      frame = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      if (still) {
        draw();
        return;
      }
      if (!visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    raster();
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(el);
    const refresh = () => {
      raster();
      if (still || !visible) draw();
    };
    const ro = new ResizeObserver(refresh);
    if (el.parentElement) ro.observe(el.parentElement);
    document.fonts?.ready.then(refresh).catch(() => {});
    const onMove = (event: PointerEvent) => {
      pointer = [event.clientX, event.clientY];
      seen = clock;
    };
    const onClick = (event: MouseEvent) => {
      if (!live.current.clickRipple || still) return;
      const rect = cv.getBoundingClientRect();
      click[0] = (event.clientX - rect.left) / Math.max(rect.width, 1);
      click[1] = (event.clientY - rect.top) / Math.max(rect.height, 1);
      clickAge = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('click', onClick);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      el.removeEventListener('click', onClick);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
    };
  }, [text, color, fontSize, fontWeight, fontFamily, letterSpacing, lineHeight, intro]);

  return (
    <span data-slot="lens-text" ref={root} className={cn('relative inline-block max-w-full cursor-default', className)} style={{ fontSize, fontWeight, fontFamily, letterSpacing, lineHeight, color, ...style }}>
      <span ref={ghost} className="inline-block whitespace-pre text-center text-transparent">
        {text.split('\n').map((row, i) => (
          <span key={i} data-line="" className="block">
            <span data-base="" className="inline-block size-0" />
            {row}
          </span>
        ))}
      </span>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute max-w-none" style={{ left: -PAD, top: -PAD }} />
    </span>
  );
}
