'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type ChromeBeadProps = {
  /** Fills its own box, or the whole page above everything. */
  scope?: 'container' | 'page';
  /** What the blob is made of: liquid metal, a glossy coloured gel, an iridescent shell or flat goo. */
  material?: 'chrome' | 'jelly' | 'pearl' | 'ink';
  /** Colour of the blob: tints the reflections on chrome and pearl, and fills jelly and ink. */
  color?: string;
  /** How the blob mixes with the page under it. */
  blend?: 'normal' | 'difference' | 'exclusion' | 'multiply' | 'screen' | 'overlay';
  /** Diameter of the main blob in pixels. */
  size?: number;
  /** How far the blob drifts from a perfect sphere, 0 for a round bead to 1 for a restless puddle. */
  morph?: number;
  /** How fast the shape keeps changing, 0 for a frozen shape to 1 for a boiling one. */
  morphSpeed?: number;
  /** How tall the liquid stands, 0 for a flat puddle to 1 for a full, round bead. */
  depth?: number;
  /** How many links the liquid tail has, 0 for no tail to 16 for a long tail that curves along your path. */
  trail?: number;
  /** How lazily the blob follows the pointer, 0 for tight to 1 for slow and floaty. */
  lag?: number;
  /** How thick and syrupy the liquid is where the tail and droplets meet the blob, 0 for crisp to 1 for gooey. */
  goo?: number;
  /** How far the blob pulls out into a teardrop as it moves, 0 for short to 1 for a long comet. */
  stretch?: number;
  /** How bouncy and jelly-like it is when it stops, turns or gets clicked. */
  wobble?: number;
  /** How many droplets fling off the tail on fast moves; they stay until they dry up or the blob soaks them back up. */
  drip?: number;
  /** Strength of the highlights and reflections. */
  shine?: number;
  /** Clicking bursts droplets out of the blob; they fly off and the blob grows back. */
  splash?: boolean;
  /** How many droplets each click throws out, 1 to 32. */
  splashCount?: number;
  /** How fast the droplets fly, 0 for a gentle spill to 1 for a hard burst. */
  splashSpeed?: number;
  /** Size of the droplets relative to the blob; bigger droplets take more of the blob with them. */
  splashSize?: number;
  /** Pulls the droplets down as they fly, 0 for straight lines to 1 for a heavy arc. */
  splashGravity?: number;
  /** How quickly the blob grows back to full size after a splash. */
  regrow?: number;
  /** Casts a soft shadow under the blob so it sits on the page. */
  shadow?: boolean;
  /** Hides the system cursor over the area so the blob becomes the cursor. */
  hideCursor?: boolean;
  className?: string;
  style?: CSSProperties;
};

const BALLS = 48;
const LINKS = 16;
const MATERIAL = { chrome: 0, jelly: 1, pearl: 2, ink: 3 };

const FRAGMENT = `
uniform vec3 uB[${BALLS}];
uniform vec4 uBox;
uniform vec3 uColor;
uniform float uScale, uGoo, uDepth, uShine, uMorph, uMorphT, uMat, uShadow;
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float gR;
float field(vec2 q) {
  float d = 1e4;
  float near = 1e4;
  gR = 1.0;
  float k = max(1.0, uGoo);
  for (int i = 0; i < ${BALLS}; i++) {
    vec3 b = uB[i];
    if (b.z <= 0.0) continue;
    float di = length(q - b.xy) - b.z;
    if (di < near) { near = di; gR = b.z; }
    d = smin(d, di, min(k, b.z * 0.6 + 1.0));
  }
  vec2 c = q - uB[0].xy;
  float a = atan(c.y, c.x);
  float lump = sin(a * 3.0 + uMorphT) * 0.6 + sin(a * 5.0 - uMorphT * 1.37) * 0.3 + sin(a * 2.0 + uMorphT * 0.61) * 0.5;
  return d + uMorph * uB[0].z * 0.2 * lump * smoothstep(uB[0].z * 2.2, uB[0].z * 0.6, length(c));
}
float height(vec2 q) {
  float f = field(q);
  float r = max(gR, 1.0) * 0.92;
  float h = clamp(-f / r, 0.0, 1.0);
  return sqrt(1.0 - (1.0 - h) * (1.0 - h)) * r * (0.08 + 0.92 * uDepth);
}
void main() {
  vec2 q = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / uScale;
  if (q.x < uBox.x || q.y < uBox.y || q.x > uBox.z || q.y > uBox.w) { gl_FragColor = vec4(0.0); return; }
  float d = field(q);
  float cover = clamp(0.5 - d * uScale, 0.0, 1.0);
  float shade = 0.0;
  if (uShadow > 0.5) {
    float r = max(uB[0].z, 1.0);
    shade = smoothstep(r * 0.45, -r * 0.25, field(q - vec2(0.0, r * 0.3))) * 0.26;
  }
  if (cover <= 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, shade); return; }
  float e = 1.5;
  vec3 n = normalize(vec3(height(q - vec2(e, 0.0)) - height(q + vec2(e, 0.0)), height(q - vec2(0.0, e)) - height(q + vec2(0.0, e)), 2.0 * e));
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  float up = -r.y;
  float rim = pow(1.0 - n.z, 3.0);
  float spark = pow(max(dot(r, normalize(vec3(-0.45, -0.62, 0.64))), 0.0), 48.0) + 0.35 * pow(max(dot(r, normalize(vec3(0.5, -0.2, 0.84))), 0.0), 90.0);
  vec3 col;
  if (uMat < 0.5) {
    float f = 1.0 - n.z;
    col = mix(uColor * 0.86, uColor * 0.2, smoothstep(0.16, 0.27, f));
    col = mix(col, uColor * 0.6 + 0.35, smoothstep(0.82, 0.99, f));
    float arc = smoothstep(0.35, 0.95, dot(normalize(n.xy + 1e-4), vec2(-0.55, -0.83))) * smoothstep(0.27, 0.36, f) * smoothstep(0.62, 0.48, f);
    col += vec3(1.0) * (arc * 0.5 + spark * 1.6 + rim * 0.15) * uShine;
  } else if (uMat < 1.5) {
    col = uColor * (0.5 + 0.55 * n.z) + (uColor + 0.4) * rim * 0.55;
    col += vec3(1.0) * (spark * 1.2 + smoothstep(0.6, 0.98, up) * 0.25) * uShine;
  } else if (uMat < 2.5) {
    vec3 hues = 0.72 + 0.28 * cos(6.2832 * ((1.0 - n.z) * 1.25 + atan(n.y, n.x) * 0.1 + vec3(0.0, 0.33, 0.67)));
    col = mix(hues, uColor, 0.32) * (0.72 + 0.4 * n.z) + vec3(1.0) * (spark + rim * 0.5) * uShine;
  } else {
    col = uColor;
  }
  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col * cover, cover) + vec4(0.0, 0.0, 0.0, shade * (1.0 - cover));
}`;

type Drop = { x: number; y: number; vx: number; vy: number; r: number; age: number; flying: boolean };

/** A bead of liquid that becomes the cursor: it stretches, trails, wobbles and bursts into droplets on click. */
export function ChromeBead({
  scope = 'container',
  material = 'chrome',
  color = '#3B82F6',
  blend = 'normal',
  size = 140,
  morph = 0,
  morphSpeed = 0.4,
  depth = 1,
  trail = 16,
  lag = 0.55,
  goo = 1,
  stretch = 0.6,
  wobble = 1,
  drip = 0,
  shine = 1,
  splash = true,
  splashCount = 6,
  splashSpeed = 0.5,
  splashSize = 0.5,
  splashGravity = 0,
  regrow = 0.5,
  shadow = false,
  hideCursor = true,
  className,
  style,
}: ChromeBeadProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ material, color, size, morph, morphSpeed, depth, trail, lag, goo, stretch, wobble, drip, shine, splash, splashCount, splashSpeed, splashSize, splashGravity, regrow, shadow });
  useEffect(() => {
    latest.current = { material, color, size, morph, morphSpeed, depth, trail, lag, goo, stretch, wobble, drip, shine, splash, splashCount, splashSpeed, splashSize, splashGravity, regrow, shadow };
  });

  useEffect(() => {
    const host = root.current;
    const el = canvas.current;
    if (!host || !el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lx = new Float32Array(LINKS + 1);
    const ly = new Float32Array(LINKS + 1);
    const drops: Drop[] = [];
    const aim = { x: 0, y: 0 };
    const speed = { x: 0, y: 0 };
    let inside = false;
    let show = 0;
    let volume = 1;
    let pulse = 0;
    let pulseSpeed = 0;
    let morphClock = 0;
    let last = performance.now();
    let tint: [number, number, number] = [0.23, 0.51, 0.96];
    let seen = '';

    const uniforms = () => {
      const p = latest.current;
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;
      if (seen !== p.color) {
        seen = p.color;
        tint = cssColor(p.color, host);
      }
      const w = host.offsetWidth || 1;
      const h = host.offsetHeight || 1;
      const radius = Math.max(4, p.size / 2);
      show += ((inside ? 1 : 0) - show) * (1 - Math.exp(-dt * (inside ? 14 : 9)));
      morphClock += dt * (0.3 + p.morphSpeed * 7) * (still ? 0 : 1);
      // head on a spring: lag sets its strength, wobble how much it overshoots
      const k = 200 + 2000 * (1 - Math.min(1, Math.max(0, p.lag))) ** 1.6;
      const zeta = still ? 1 : 1 - 0.7 * Math.min(1, Math.max(0, p.wobble));
      for (let n = 0; n < 2; n++) {
        speed.x += ((aim.x - lx[0]) * k - speed.x * 2 * zeta * Math.sqrt(k)) * (dt / 2);
        speed.y += ((aim.y - ly[0]) * k - speed.y * 2 * zeta * Math.sqrt(k)) * (dt / 2);
        lx[0] += speed.x * (dt / 2);
        ly[0] += speed.y * (dt / 2);
      }
      pulseSpeed += (-pulse * 320 - pulseSpeed * 2 * (1 - 0.72 * Math.min(1, p.wobble)) * 18) * dt;
      pulse += pulseSpeed * dt;
      volume += (1 - volume) * (1 - Math.exp(-dt * (0.5 + 7 * p.regrow)));
      const links = Math.round(Math.min(LINKS, Math.max(0, p.trail)));
      const rate = 400 - 300 * Math.min(1, Math.max(0, p.stretch));
      for (let i = 1; i <= LINKS; i++) {
        const follow = i <= links ? 1 - Math.exp(-dt * rate * (1 - 0.02 * i)) : 1;
        lx[i] += (lx[i - 1] - lx[i]) * follow;
        ly[i] += (ly[i - 1] - ly[i]) * follow;
      }
      const pace = Math.hypot(speed.x, speed.y);
      if (p.drip > 0 && !still && inside && pace > 700 && Math.random() < p.drip * dt * 9 && drops.length < BALLS - LINKS - 2) {
        const at = Math.max(1, links);
        drops.push({ x: lx[at] + (Math.random() - 0.5) * radius * 0.5, y: ly[at] + (Math.random() - 0.5) * radius * 0.5, vx: 0, vy: 0, r: radius * (0.1 + Math.random() * 0.12), age: 0, flying: false });
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const drop = drops[i];
        drop.age += dt;
        if (drop.flying) {
          drop.vy += p.splashGravity * 2200 * dt;
          drop.x += drop.vx * dt;
          drop.y += drop.vy * dt;
          if (drop.x < -80 || drop.y < -80 || drop.x > w + 80 || drop.y > h + 80) drops.splice(i, 1);
        } else {
          if (drop.age > 2.2) drop.r -= dt * 14;
          const soaked = inside && Math.hypot(drop.x - lx[0], drop.y - ly[0]) < radius * 0.9 && drop.age > 0.5;
          if (drop.r <= 0.5 || soaked) drops.splice(i, 1);
        }
      }
      const body = radius * show * Math.sqrt(Math.max(0.2, volume)) * (1 + pulse);
      const values: Record<string, ShaderValue> = {
        uColor: tint,
        uScale: el.width / w,
        uGoo: (0.04 + 0.5 * Math.min(1, Math.max(0, p.goo))) * radius,
        uDepth: p.depth,
        uShine: p.shine,
        uMorph: p.morph,
        uMorphT: morphClock,
        uMat: MATERIAL[p.material] ?? 0,
        uShadow: p.shadow ? 1 : 0,
      };
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      const put = (slot: number, x: number, y: number, r: number) => {
        values[`uB[${slot}]`] = [x, y, r];
        if (r <= 0) return;
        const m = r * 1.8 + 6;
        x0 = Math.min(x0, x - m);
        y0 = Math.min(y0, y - m);
        x1 = Math.max(x1, x + m);
        y1 = Math.max(y1, y + m + (p.shadow ? r * 0.5 : 0));
      };
      put(0, lx[0], ly[0], body);
      for (let i = 1; i <= LINKS; i++) put(i, lx[i], ly[i], i <= links && body > 1 ? body * (1 - i / (links + 1.5)) ** 0.75 * 0.9 : 0);
      for (let i = 0; i < BALLS - LINKS - 1; i++) {
        const drop = drops[i];
        put(LINKS + 1 + i, drop ? drop.x : 0, drop ? drop.y : 0, drop ? Math.max(0, drop.r) : 0);
      }
      values.uBox = Number.isFinite(x0) ? [x0, y0, x1, y1] : [0, 0, 0, 0];
      return values;
    };

    const stop = mountShader(el, { fragment: FRAGMENT, uniforms, maxDpr: 2 });

    const local = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const k = box.width / (host.offsetWidth || 1) || 1;
      return { x: (event.clientX - box.left) / k, y: (event.clientY - box.top) / k };
    };
    const onMove = (event: PointerEvent) => {
      const { x, y } = local(event);
      const within = x >= 0 && y >= 0 && x <= host.offsetWidth && y <= host.offsetHeight;
      if (!within) return (inside = false);
      aim.x = x;
      aim.y = y;
      if (!inside && show < 0.05) {
        lx.fill(x);
        ly.fill(y);
        speed.x = speed.y = 0;
      }
      inside = true;
    };
    const onDown = (event: PointerEvent) => {
      const p = latest.current;
      const { x, y } = local(event);
      if (x < 0 || y < 0 || x > host.offsetWidth || y > host.offsetHeight) return;
      pulseSpeed -= 5 * p.wobble;
      if (!p.splash || still) return;
      const radius = Math.max(4, p.size / 2);
      const count = Math.round(Math.min(32, Math.max(1, p.splashCount)));
      const turn = Math.random() * Math.PI * 2;
      let taken = 0;
      for (let n = 0; n < count && drops.length < BALLS - LINKS - 1; n++) {
        const a = turn + (n / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.7;
        const fly = (220 + 1100 * p.splashSpeed) * (0.65 + Math.random() * 0.7);
        const r = radius * p.splashSize * (0.5 + Math.random() * 0.18);
        taken += (r * r) / (radius * radius);
        drops.push({ x: lx[0] + Math.cos(a) * radius * 0.5, y: ly[0] + Math.sin(a) * radius * 0.5, vx: Math.cos(a) * fly, vy: Math.sin(a) * fly, r, age: 0, flying: true });
      }
      volume = Math.max(0.5, volume - taken * 0.35);
    };
    const out = () => (inside = false);
    const html = document.documentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('blur', out);
    html.addEventListener('pointerleave', out);
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('blur', out);
      html.removeEventListener('pointerleave', out);
    };
  }, []);

  return (
    <div
      ref={root}
      aria-hidden
      data-slot="chrome-bead"
      className={cn('relative block min-h-60 w-full overflow-hidden', className)}
      style={{ ...style, ...(hideCursor ? { cursor: 'none' } : null), ...(scope === 'page' ? { position: 'fixed', inset: 0, zIndex: 50, pointerEvents: 'none' } : null) }}
    >
      <canvas ref={canvas} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none', mixBlendMode: blend }} />
    </div>
  );
}
