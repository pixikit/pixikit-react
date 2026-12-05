'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import './glass-pane.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type GlassPaneProps = {
  /** Content shown on the glass. */
  children?: ReactNode;
  /** Width in px, or any CSS value like '100%'. */
  width?: number | string;
  /** Height in px, or any CSS value like '100vh'. */
  height?: number | string;
  /** Corner radius in px. Not used with a shape. */
  borderRadius?: number;
  /** URL of an SVG or transparent PNG that gives the glass its outline, fitted inside the width and height. Files from another origin need CORS headers. */
  shape?: string;
  /** Bends what is behind the glass at its edges. Set it to false to use the frosted glass look everywhere. */
  refraction?: boolean;
  /** How the glass bends light. Auto uses SVG filters in Chromium, which bend anything behind the glass, and WebGL in Safari and Firefox when a backdrop is given. Without a backdrop, those browsers get a frosted glass look. WebGL forces the WebGL glass whenever a backdrop is given. */
  renderer?: 'auto' | 'svg' | 'webgl';
  /** The image, video or canvas behind the glass. WebGL can only bend what it is given, so pass this to get real refraction outside Chromium. Images from another origin need CORS headers. */
  backdrop?: RefObject<HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | null>;
  /** How strongly the edge bends what is behind it. Negative values pull the view inward. */
  distortionScale?: number;
  /** Width of the bending edge, as a fraction of the shorter side. */
  borderWidth?: number;
  /** Softness of the transition from the bending edge to the calm center, in px. */
  blur?: number;
  /** Brightness of the calm center, in %. 50 leaves it undistorted. */
  brightness?: number;
  /** How strongly the calm center holds the view still, from 0 to 1. */
  opacity?: number;
  /** Blurs the light coming through the glass, for a frosted look. */
  displace?: number;
  /** Extra bending for the red channel. Different offsets split light into colored fringes. */
  redOffset?: number;
  /** Extra bending for the green channel. */
  greenOffset?: number;
  /** Extra bending for the blue channel. */
  blueOffset?: number;
  /** Opacity of a soft frosted tint over the glass, from 0 to 1. */
  backgroundOpacity?: number;
  /** Saturation of what is seen through the glass. */
  saturation?: number;
  /** Channel of the displacement map that moves pixels sideways. */
  xChannel?: 'R' | 'G' | 'B';
  /** Channel of the displacement map that moves pixels up and down. */
  yChannel?: 'R' | 'G' | 'B';
  /** How the two edge gradients of the displacement map are combined. */
  mixBlendMode?: CSSProperties['mixBlendMode'];
  /** Extra class names for the glass. */
  className?: string;
  /** Inline styles for the glass. */
  style?: CSSProperties;
};

const S = {
  root: 'pk-glass-pane__root',
  fill: 'pk-glass-pane__fill',
  body: 'pk-glass-pane__body',
};

const px = (value: number | string) => (typeof value === 'number' ? `${value}px` : value);
const ICONS = [
  'M4 11.500L12 4.500l8 7V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
  'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  'M12 20s-7-4.500-7-10a4 4 0 0 1 7-2.500A4 4 0 0 1 19 10c0 5.500-7 10-7 10z',
  'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0',
].map((d) => d.replace(/\.(\d)00/g, '.$1'));

const SAMPLE = (
  <div style={{ display: 'flex', width: '100%', justifyContent: 'space-evenly', color: '#fff' }}>
    {ICONS.map((d) => (
      <svg key={d} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={d} />
      </svg>
    ))}
  </div>
);

const FRAG = `precision highp float;
uniform sampler2D uTex;
uniform vec2 uSize, uTexOrigin, uTexSize;
uniform float uRadius, uEdge, uScale, uSoft, uSat, uBlur;
uniform vec3 uOffsets;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
vec3 pick(vec2 at) { return texture2D(uTex, (at - uTexOrigin) / uTexSize).rgb; }
void main() {
  vec2 p = gl_FragCoord.xy; p.y = uSize.y - p.y;
  vec2 c = p - uSize * 0.5;
  float d = -box(c, uSize * 0.5, uRadius);
  if (d < 0.0) discard;
  float rim = 1.0 - smoothstep(0.0, uEdge + uSoft, d);
  vec2 dir = normalize(c + 0.0001);
  vec3 col;
  for (int i = 0; i < 3; i++) {
    float k = (uScale + (i == 0 ? uOffsets.x : i == 1 ? uOffsets.y : uOffsets.z)) * 0.5 * rim * rim;
    vec2 at = p + dir * k;
    vec3 s = pick(at);
    if (uBlur > 0.0) s = (s + pick(at + vec2(uBlur, 0.0)) + pick(at - vec2(uBlur, 0.0)) + pick(at + vec2(0.0, uBlur)) + pick(at - vec2(0.0, uBlur))) / 5.0;
    if (i == 0) col.r = s.r; else if (i == 1) col.g = s.g; else col.b = s.b;
  }
  float g = dot(col, vec3(0.299, 0.587, 0.114));
  gl_FragColor = vec4(mix(vec3(g), col, uSat), 1.0);
}`;

/** A pane of glass that bends and splits the light of whatever is behind it at its edges. */
export function GlassPane({
  children,
  width = 200,
  height = 80,
  borderRadius = 20,
  shape,
  refraction = true,
  renderer = 'auto',
  backdrop,
  distortionScale = -180,
  borderWidth = 0.07,
  blur = 11,
  brightness = 50,
  opacity = 0.93,
  displace = 0,
  redOffset = 0,
  greenOffset = 10,
  blueOffset = 20,
  backgroundOpacity = 0,
  saturation = 1,
  xChannel = 'R',
  yChannel = 'G',
  mixBlendMode = 'difference',
  className = '',
  style = {},
}: GlassPaneProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [size, setSize] = useState<[number, number]>([typeof width === 'number' ? width : 200, typeof height === 'number' ? height : 80]);
  const [chromium, setChromium] = useState(true);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    setChromium('chrome' in window && !/Firefox|Edg\/1[0-7]\b/.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#x)'));
    const measure = () => setSize((prev) => (prev[0] === el.offsetWidth && prev[1] === el.offsetHeight ? prev : [el.offsetWidth || 1, el.offsetHeight || 1]));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const mode = !refraction ? 'frost' : renderer === 'webgl' ? (backdrop ? 'webgl' : 'frost') : renderer === 'svg' || chromium ? 'svg' : backdrop ? 'webgl' : 'frost';
  const [w, h] = size;
  const radius = Math.min(borderRadius, w / 2, h / 2);
  const edge = Math.min(w, h) * borderWidth * 0.5;

  useEffect(() => {
    const cv = canvas.current;
    const el = root.current;
    const source = backdrop?.current;
    if (mode !== 'webgl' || !cv || !el || !source) return;
    const gl = cv.getContext('webgl', { premultipliedAlpha: true });
    if (!gl) return;
    const make = (type: number, text: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram();
    const vs = make(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
    const fs = make(gl.FRAGMENT_SHADER, FRAG);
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
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const u = (name: string) => gl.getUniformLocation(program, name);
    let frame = 0;
    let visible = true;
    let loaded = false;
    const moving = source instanceof HTMLVideoElement || source instanceof HTMLCanvasElement;
    const draw = () => {
      frame = 0;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(el.offsetWidth * dpr));
      const ch = Math.max(1, Math.round(el.offsetHeight * dpr));
      if (cv.width !== cw || cv.height !== ch) {
        cv.width = cw;
        cv.height = ch;
      }
      gl.viewport(0, 0, cw, ch);
      try {
        if (moving || !loaded) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
          loaded = true;
        }
      } catch {
        return;
      }
      const a = el.getBoundingClientRect();
      const b = source.getBoundingClientRect();
      const k = (a.width / (el.offsetWidth || 1) || 1) / dpr;
      gl.uniform2f(u('uSize'), cw, ch);
      gl.uniform2f(u('uTexOrigin'), (b.left - a.left) / k, (b.top - a.top) / k);
      gl.uniform2f(u('uTexSize'), b.width / k, b.height / k);
      gl.uniform1f(u('uRadius'), radius * dpr);
      gl.uniform1f(u('uEdge'), edge * dpr * 2);
      gl.uniform1f(u('uSoft'), blur * dpr);
      gl.uniform1f(u('uScale'), -distortionScale * dpr * opacity);
      gl.uniform1f(u('uSat'), saturation);
      gl.uniform1f(u('uBlur'), displace * dpr * 2);
      gl.uniform3f(u('uOffsets'), -redOffset * dpr, -greenOffset * dpr, -blueOffset * dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (moving && visible) frame = requestAnimationFrame(draw);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    io.observe(el);
    const ro = new ResizeObserver(wake);
    ro.observe(el);
    window.addEventListener('scroll', wake, { passive: true, capture: true });
    window.addEventListener('resize', wake, { passive: true });
    source.addEventListener('load', wake);
    wake();
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('scroll', wake, { capture: true });
      window.removeEventListener('resize', wake);
      source.removeEventListener('load', wake);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
    };
  }, [mode, backdrop, radius, edge, blur, distortionScale, opacity, saturation, displace, redOffset, greenOffset, blueOffset]);

  const map = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}'><defs><linearGradient id='r' x1='100%' y1='0%' x2='0%' y2='0%'><stop offset='0%' stop-color='#0000'/><stop offset='100%' stop-color='red'/></linearGradient><linearGradient id='b' x1='0%' y1='0%' x2='0%' y2='100%'><stop offset='0%' stop-color='#0000'/><stop offset='100%' stop-color='blue'/></linearGradient></defs><rect width='${w}' height='${h}' fill='black'/><rect width='${w}' height='${h}' rx='${radius}' fill='url(#r)'/><rect width='${w}' height='${h}' rx='${radius}' fill='url(#b)' style='mix-blend-mode:${mixBlendMode}'/><rect x='${edge}' y='${edge}' width='${Math.max(0, w - edge * 2)}' height='${Math.max(0, h - edge * 2)}' rx='${radius}' fill='hsl(0 0% ${brightness}% / ${opacity})' style='filter:blur(${blur}px)'/></svg>`,
  )}`;
  const shaped: CSSProperties = shape
    ? { maskImage: `url("${shape}")`, WebkitMaskImage: `url("${shape}")`, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' }
    : { borderRadius: radius };
  const through = mode === 'svg' ? `url(#${id}) saturate(${saturation})` : mode === 'frost' ? `blur(${12 + displace * 4}px) saturate(${Math.max(saturation, 1.4)}) brightness(1.05)` : undefined;
  const channel = (kind: 'R' | 'G' | 'B', offset: number, values: string) => (
    <>
      <feDisplacementMap in="SourceGraphic" in2="map" scale={distortionScale + offset} xChannelSelector={xChannel} yChannelSelector={yChannel} result={`d${kind}`} />
      <feColorMatrix in={`d${kind}`} type="matrix" values={values} result={kind} />
    </>
  );

  return (
    <div ref={root} data-slot="glass-pane" data-renderer={mode} className={cn(S.root, className)} style={{ width: px(width), height: px(height), maxWidth: '100%', ...shaped, maskImage: undefined, WebkitMaskImage: undefined, ...style }}>
      {mode === 'svg' && (
        <svg aria-hidden className={S.fill} style={{ opacity: 0 }}>
          <defs>
            <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feImage href={map} x="0" y="0" width={w} height={h} preserveAspectRatio="none" result="map" />
              {channel('R', redOffset, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0')}
              {channel('G', greenOffset, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0')}
              {channel('B', blueOffset, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0')}
              <feBlend in="R" in2="G" mode="screen" result="RG" />
              <feBlend in="RG" in2="B" mode="screen" result="out" />
              <feGaussianBlur in="out" stdDeviation={displace} />
            </filter>
          </defs>
        </svg>
      )}
      {mode === 'webgl' && <canvas ref={canvas} aria-hidden className={S.fill} style={shaped} />}
      <div
        aria-hidden
        className={S.fill}
        style={{
          ...shaped,
          backdropFilter: through,
          WebkitBackdropFilter: through,
          background: `rgba(255, 255, 255, ${backgroundOpacity})`,
          boxShadow: shape
            ? undefined
            : 'inset 0 0 0 1px rgba(255,255,255,0.18), inset 0 1px 3px rgba(255,255,255,0.35), inset 0 -2px 8px rgba(255,255,255,0.12), 0 10px 30px -12px rgba(0,0,0,0.45)',
        }}
      />
      <div className={S.body} style={{ padding: '0 8px', boxSizing: 'border-box' }}>
        {children ?? SAMPLE}
      </div>
    </div>
  );
}
