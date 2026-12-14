'use client';

import { useEffect, useRef } from 'react';
import './spectral-strands.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type SpectralStrandsProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'violet' | 'fiberOptic' | 'minimal' | 'prism' | 'ember' | 'silk' | 'bokeh';
  /** Colour of the glow, and the base of the fibre colours when they are not set. */
  glowColor?: string;
  /** Colour of the fibres; left at its default it stays a pale tone of the glow colour. */
  lineColor?: string;
  /** Second fibre colour the gradient blends toward; left at its default it stays a deep tone of the glow colour. */
  secondaryColor?: string;
  /** How the two fibre colours blend: by depth, along the ribbon or across it. */
  gradient?: 'depth' | 'along' | 'across';
  /** Number of ribbons, from 1 to 3. */
  layers?: number;
  /** How much the ribbons wave. */
  waves?: number;
  /** How often the ribbons turn over. */
  twist?: number;
  /** How much body the ribbons keep where they turn edge-on. */
  volume?: number;
  /** Width of the ribbons. */
  spread?: number;
  /** Zoom of the whole scene. */
  scale?: number;
  /** Rotation of the scene in degrees. */
  rotation?: number;
  /** How strongly the ribbons recede in depth, from 0 to 1. */
  perspective?: number;
  /** Number of fibres across each ribbon. */
  threads?: number;
  /** How closely the marks sit along each fibre. */
  density?: number;
  /** Thickness of the fibres. */
  thickness?: number;
  /** Draws the fibres as dots, dashes or solid lines. */
  fiberStyle?: 'dots' | 'dashes' | 'lines';
  /** Brightens the outer edges of the ribbons, from 0 to 1. */
  tips?: number;
  /** Brightness of the folds where a ribbon turns edge-on. */
  foldGlow?: number;
  /** Speed of the waving. */
  speed?: number;
  /** How fast the marks travel along the fibres; negative values reverse it. */
  flow?: number;
  /** How fast the ribbons roll over; negative values reverse it. */
  rollSpeed?: number;
  /** How much fibres away from the focus blur. */
  depthOfField?: number;
  /** Which depth is in focus, from back to front. */
  focusDepth?: number;
  /** Amount of drifting dust. */
  particles?: number;
  /** How much single marks twinkle. */
  sparkle?: number;
  /** Strength of the glow around the ribbons. */
  glow?: number;
  /** Overall brightness. */
  brightness?: number;
  /** Darkens the edges, from 0 to 1. */
  vignette?: number;
  /** Film grain. */
  grain?: number;
  /** Lets the cursor affect the fibres. */
  mouseInteraction?: boolean;
  /** The cursor pulls nearby fibres into focus, parts them, or does nothing. */
  hoverEffect?: 'focus' | 'part' | 'none';
  /** Strength of the cursor reaction. */
  mouseStrength?: number;
  /** Clicking sends a pulse of light through the fibres. */
  pulseOnClick?: boolean;
  /** The ribbons unfold and fade in on mount. */
  intro?: boolean;
  /** Draws the fibres as ink for light backgrounds. */
  lightMode?: boolean;
  /** Freezes the animation. */
  paused?: boolean;
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Opacity of the whole effect, from 0 to 1. */
  opacity?: number;
  /** Colour filled behind the fibres. Left out, the canvas is transparent. */
  backgroundColor?: string;
  /** Gamma of the final colour; below 1 darkens, above 1 lifts the shadows. */
  gamma?: number;
  /** Reduces the colour to this many levels per channel; 0 leaves it smooth. */
  posterize?: number;
  /** Strength of the dither noise added before posterizing. */
  dither?: number;
  /** Size of the dither cells, in pixels. */
  ditherScale?: number;
  /** Distance from the centre where the fade to transparent begins. */
  fadeStart?: number;
  /** Distance from the centre where the fibres are fully faded. */
  fadeEnd?: number;
  /** How much slow noise bends the fibres. */
  turbulence?: number;
  /** Size of the noise that bends the fibres; higher is finer. */
  turbulenceScale?: number;
  /** How far the whole field drifts toward the cursor. */
  cursorParallax?: number;
  /** Highest frame rate in frames per second; 0 leaves it uncapped. */
  targetFps?: number;
  /** Width as a number of pixels or any CSS length. Left out, it fills its container. */
  width?: number | string;
  /** Height as a number of pixels or any CSS length. Left out, it fills its container. */
  height?: number | string;
  /** Extra class names for the canvas. */
  className?: string;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-spectral-strands',
};

const OPTIONS = {
  preset: ['violet', 'fiberOptic', 'minimal', 'prism', 'ember', 'silk', 'bokeh'],
  gradient: ['depth', 'along', 'across'],
  fiberStyle: ['dots', 'dashes', 'lines'],
  hoverEffect: ['focus', 'part', 'none'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  violet: { layers: 3, waves: 1, twist: 1.2, volume: 0.7, threads: 72, tips: 0, foldGlow: 1, flow: 0.4, depthOfField: 0.85, sparkle: 0.5, gradient: 'depth', fiberStyle: 'dots', glowColor: '#8b5cf6', lineColor: '#dfd1fc', secondaryColor: '#6f4ac5', particles: 0.5, glow: 0.8, spread: 1, rotation: 18, speed: 0.5, density: 1, thickness: 1, focusDepth: 0, brightness: 1 },
  fiberOptic: { layers: 2, waves: 0.8, twist: 0.5, volume: 0.5, threads: 96, tips: 1, foldGlow: 0.3, flow: 0.25, depthOfField: 1.1, sparkle: 0.3, gradient: 'along', fiberStyle: 'lines', glowColor: '#3b6bff', lineColor: '#dff4ff', secondaryColor: '#22d3ee' },
  minimal: { layers: 1, twist: 1.5, volume: 0.4, threads: 54, foldGlow: 1.5, depthOfField: 0.6, particles: 0.15, sparkle: 0.35, glow: 0.6, glowColor: '#d4d4d8', lineColor: '#ffffff', secondaryColor: '#a1a1aa' },
  prism: { waves: 1.2, twist: 1.6, spread: 1.25, foldGlow: 1.3, gradient: 'across', glowColor: '#8b5cf6', lineColor: '#ffffff', secondaryColor: '#2dd4bf' },
  ember: { twist: 0.9, rotation: 8, speed: 0.7, flow: 0.9, particles: 0.9, sparkle: 1, fiberStyle: 'dashes', glowColor: '#ff6a1a', lineColor: '#ffd9a8', secondaryColor: '#e11d48' },
  silk: { layers: 2, waves: 1.5, twist: 0.7, volume: 1.1, threads: 120, foldGlow: 2, depthOfField: 0.45, particles: 0.25, sparkle: 0.2, fiberStyle: 'lines', glowColor: '#34d399', lineColor: '#ecfdf5', secondaryColor: '#0ea5e9' },
  bokeh: { density: 0.7, thickness: 1.3, depthOfField: 1.7, focusDepth: -0.45, particles: 1.6, sparkle: 1.2, brightness: 0.75, glowColor: '#e879f9', lineColor: '#ffffff', secondaryColor: '#818cf8' },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'violet') return raw;
  const base = PRESETS['violet'];
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) {
    if (String(out[key]).toLowerCase() === String(base[key]).toLowerCase()) out[key] = next[key];
  }
  return out as unknown as T;
}

const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uLineColorA;
uniform float uSecondaryColorA;
uniform float uPreset;uniform float uOpac;uniform vec4 uBgc;uniform float uGamma;uniform float uPoster;uniform float uDither;uniform float uDScale;uniform float uFadeS;uniform float uFadeE;uniform float uTurb;uniform float uTScale;uniform float uPar;
uniform vec3 uGlowColor;
uniform vec3 uLineColor;
uniform vec3 uSecondaryColor;
uniform float uGradient;
uniform float uLayers;
uniform float uWaves;
uniform float uTwist;
uniform float uVolume;
uniform float uSpread;
uniform float uScale;
uniform float uRotation;
uniform float uPerspective;
uniform float uThreads;
uniform float uDensity;
uniform float uThickness;
uniform float uFiberStyle;
uniform float uTips;
uniform float uFoldGlow;
uniform float uSpeed;
uniform float uFlow;
uniform float uRollSpeed;
uniform float uDepthOfField;
uniform float uFocusDepth;
uniform float uParticles;
uniform float uSparkle;
uniform float uGlow;
uniform float uBrightness;
uniform float uVignette;
uniform float uGrain;
uniform float uMouseInteraction;
uniform float uHoverEffect;
uniform float uMouseStrength;
uniform float uPulseOnClick;
uniform float uIntro;
uniform float uLightMode;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
uniform float uTravel;uniform float uRoll;
float pulseAt(vec3 c,vec2 p,float asp){
  float d=length(p-(c.xy-0.5)*vec2(asp,1.0));
  return exp(-pow((d-c.z*0.6)/0.08,2.0))*exp(-c.z*1.2);
}
// one ribbon: x = fibre light, y = glow, z = colour blend, w = sharpness used
vec4 ribbon(vec2 p,float li,float sharp,float unfold){
  float ph=li*2.3+0.7;
  vec2 q=rot(radians(uRotation)+(li-1.0)*0.3)*p;
  float zz=1.0/max(1.0-uPerspective*q.x*0.75,0.25);
  q*=zz/uScale;
  float u=q.x;
  float t=uT;
  float yc=uWaves*(0.2*sin(u*1.25+t*0.9+ph)+0.09*sin(u*2.6-t*0.6+ph*1.7))+(li-1.0)*0.3;
  float tw=uTwist*(u*1.35+ph)+uRoll*6.2832+0.4*sin(t*0.5+ph);
  float face=abs(cos(tw));
  float w=max(uSpread*0.21*(face+uVolume*0.22*abs(sin(tw))+0.02)*unfold,1e-4);
  float v=(q.y-yc)/w;
  float av=abs(v);
  float depth=clamp((zz-1.0)*1.3+sin(tw)*v*0.45+(li-1.0)*0.45,-1.0,1.0);
  float blur=uDepthOfField*abs(depth-uFocusDepth)*(1.0-sharp);
  float pxq=uResolution.y*uScale/zz;
  float nth=max(floor(uThreads*0.55+0.5),2.0);
  // out of focus the lattice coarsens, so blurred fibres show fewer, larger marks
  float kc=1.0+1.6*smoothstep(0.15,1.1,uDepthOfField*abs(depth-uFocusDepth));
  float a=(v*0.5+0.5)*nth/kc;
  float row=floor(a);
  float sv=2.0*w*pxq/nth*kc;
  float sa=pxq/(60.0*uDensity)*kc;
  float rad=min(uThickness*uDpr*(1.3+blur*7.0),max(min(sa,sv),uDpr)*(0.62+0.5*min(blur,1.0)));
  float edge=0.55-0.45*min(blur,1.0);
  // the two nearest rows and columns, so wide out-of-focus marks overlap their neighbours
  float disc=0.0;
  for(int k=0;k<2;k++){
    float rr=k==0?row:row+(fract(a)<0.5?-1.0:1.0);
    float b=u*60.0*uDensity/kc-uTravel*8.0*(0.6+0.8*hash(vec2(rr,li)))+0.5*mod(rr,2.0);
    for(int j=0;j<2;j++){
      if(j==1&&uFiberStyle>1.5)break;
      float cc=j==0?floor(b):floor(b)+(fract(b)<0.5?-1.0:1.0);
      vec2 dd=vec2((b-cc-0.5)*sa,(a-rr-0.5)*sv);
      if(uFiberStyle>1.5)dd.x=0.0;else if(uFiberStyle>0.5)dd.x*=0.3;
      float tw2=hash(vec2(cc,rr+li*31.0));
      disc+=smoothstep(rad,rad*edge,length(dd))*(1.0+uSparkle*(step(0.93,tw2)*2.2*(0.5+0.5*sin(t*5.0+tw2*60.0))-0.15));
    }
  }
  disc*=0.42/(1.0+blur*2.2);
  // far out of focus the dots melt into a haze
  float mark=mix(disc,0.16,smoothstep(1.2,2.4,blur))*(0.4+0.6*face);
  float inside=smoothstep(1.02,0.94,av);
  float fold=uFoldGlow*0.7*smoothstep(0.16,0.02,face)*(1.0-0.5*av);
  float tip=uTips*smoothstep(0.82,1.0,av)*1.5;
  float lightv=(mark*(1.0+tip)+fold*0.9)*inside;
  float halo=uGlow*(0.0*inside+0.1*exp(-max(av-1.0,0.0)*w*26.0)*(0.3+fold));
  float blend=uGradient<0.5?depth*0.5+0.5:uGradient<1.5?0.5+0.5*sin(u*1.8+ph):v*0.5+0.5;
  return vec4(lightv,halo,blend,fold*inside);
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(fc-0.5*uResolution)/uResolution.y;
  vec2 m=(uMouse-0.5)*vec2(asp,1.0);
  vec2 dm=p-m;
  float near=uHover*uMouseStrength*exp(-dot(dm,dm)/0.07);
  float sharp=uHoverEffect<0.5?clamp(near,0.0,1.0):0.0;
  if(uHoverEffect>0.5&&uHoverEffect<1.5)p+=normalize(dm+vec2(1e-4))*0.07*min(near,1.5);
  p-=(uMouse-0.5)*vec2(asp,1.0)*uPar*uHover;
  p+=uTurb*(vec2(noise(p*uTScale+uT*0.2),noise(p*uTScale+vec2(7.3,3.1)-uT*0.2))-0.5);
  float unfold=uIntro>0.5?smoothstep(0.0,1.4,uIntroT):1.0;
  float hit=pulseAt(uClick0,p,asp)+pulseAt(uClick1,p,asp);
  vec3 line=uLineColorA>0.5?uLineColor:mix(uGlowColor,vec3(1.0),0.45);
  vec3 second=uSecondaryColorA>0.5?uSecondaryColor:uGlowColor*vec3(0.62,0.6,0.85);
  vec4 r0=ribbon(p,1.0,sharp,unfold);
  vec3 col=mix(second,line,r0.z)*r0.x+uGlowColor*r0.y+vec3(1.0)*r0.w*0.35;
  float inkv=r0.x+r0.y*0.5;
  if(uLayers>1.5){
    vec4 r1=ribbon(p,0.0,sharp,unfold);
    col+=mix(second,line,r1.z)*r1.x+uGlowColor*r1.y+vec3(1.0)*r1.w*0.35;
    inkv+=r1.x+r1.y*0.5;
  }
  if(uLayers>2.5){
    vec4 r2=ribbon(p,2.0,sharp,unfold);
    col+=mix(second,line,r2.z)*r2.x+uGlowColor*r2.y+vec3(1.0)*r2.w*0.35;
    inkv+=r2.x+r2.y*0.5;
  }
  // dust: one soft speck per cell, drifting
  vec2 g=p*7.0+vec2(uT*0.12,uT*0.07);
  vec2 gi=floor(g);
  vec2 gf=g-gi;
  float h=hash(gi);
  vec2 c=vec2(hash(gi+3.1),hash(gi+7.7))*0.7+0.15;
  float size=0.03+0.1*h*h;
  float speck=exp(-dot(gf-c,gf-c)/(size*size))*step(1.0-0.35*min(uParticles,2.0),hash(gi+11.3))*(0.25+0.3*sin(uT*1.3+h*40.0)+0.3)*(0.25+uParticles*0.3)/(1.0+h*h*6.0);
  col+=mix(uGlowColor,vec3(1.0),0.5)*speck;
  inkv+=speck;
  float lum=uBrightness*unfold*(1.0+hit*1.6);
  col*=lum;
  inkv*=lum;
  vec2 s=fc/uResolution-0.5;
  float vg=1.0-uVignette*smoothstep(0.25,0.85,length(s)*1.3);
  float gr=1.0+(hash(fc+fract(uT)*43.1)-0.5)*uGrain*5.0;
  col*=vg*gr;
  inkv*=vg*gr;
  float fd=1.0-smoothstep(uFadeS,max(uFadeE,uFadeS+0.001),length(s)*2.0);
  col*=fd*uOpac;
  inkv*=fd*uOpac;
  col=pow(max(col,0.0),vec3(1.0/max(uGamma,0.05)));
  float lit=step(0.002,max(col.r,max(col.g,col.b)));
  col+=(hash(floor(fc/max(uDScale,1.0)))-0.5)*uDither*0.25*lit;
  if(uPoster>1.5){float lv=uPoster-1.0;col=floor(col*lv+0.5)/lv;}
  col=max(col,0.0);
  if(uLightMode>0.5){
    float al=clamp(inkv,0.0,1.0);
    vec3 ink=mix(second,uGlowColor,0.5)*0.55*al;
    gl_FragColor=uBgc.a>0.5?vec4(ink+uBgc.rgb*(1.0-al),1.0):vec4(ink,al);
  }else{
    float al=clamp(max(col.r,max(col.g,col.b)),0.0,1.0);
    vec3 lit3=min(col,vec3(1.0));
    gl_FragColor=uBgc.a>0.5?vec4(lit3+uBgc.rgb*(1.0-al),1.0):vec4(lit3,al);
  }
}`;

const px = (v?: number | string) => (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v);

/** Ribbons of fine glowing fibres that twist and fold in depth, with soft focus, drifting dust and a cursor that pulls them into focus or parts them. */
export function SpectralStrands({
  preset = 'violet',
  glowColor = '#8b5cf6',
  lineColor = '#dfd1fc',
  secondaryColor = '#6f4ac5',
  gradient = 'depth',
  layers = 3,
  waves = 1,
  twist = 1.2,
  volume = 0.7,
  spread = 1,
  scale = 1,
  rotation = 18,
  perspective = 0.65,
  threads = 72,
  density = 1,
  thickness = 1,
  fiberStyle = 'dots',
  tips = 0,
  foldGlow = 1,
  speed = 0.5,
  flow = 0.4,
  rollSpeed = 0.15,
  depthOfField = 0.85,
  focusDepth = 0,
  particles = 0.5,
  sparkle = 0.5,
  glow = 0.8,
  brightness = 1,
  vignette = 0.3,
  grain = 0.06,
  mouseInteraction = true,
  hoverEffect = 'focus',
  mouseStrength = 1,
  pulseOnClick = true,
  intro = true,
  lightMode = false,
  paused = false,
  dpr = 2,
  opacity = 1,
  backgroundColor,
  gamma = 1,
  posterize = 0,
  dither = 0,
  ditherScale = 2,
  fadeStart = 1.8,
  fadeEnd = 2,
  turbulence = 0,
  turbulenceScale = 4,
  cursorParallax = 0,
  targetFps = 0,
  width,
  height,
  className,
}: SpectralStrandsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, glowColor, lineColor, secondaryColor, gradient, layers, waves, twist, volume, spread, scale, rotation, perspective, threads, density, thickness, fiberStyle, tips, foldGlow, speed, flow, rollSpeed, depthOfField, focusDepth, particles, sparkle, glow, brightness, vignette, grain, mouseInteraction, hoverEffect, mouseStrength, pulseOnClick, intro, lightMode, paused, dpr, opacity, backgroundColor, gamma, posterize, dither, ditherScale, fadeStart, fadeEnd, turbulence, turbulenceScale, cursorParallax, targetFps });

  useEffect(() => {
    latest.current = { preset, glowColor, lineColor, secondaryColor, gradient, layers, waves, twist, volume, spread, scale, rotation, perspective, threads, density, thickness, fiberStyle, tips, foldGlow, speed, flow, rollSpeed, depthOfField, focusDepth, particles, sparkle, glow, brightness, vignette, grain, mouseInteraction, hoverEffect, mouseStrength, pulseOnClick, intro, lightMode, paused, dpr, opacity, backgroundColor, gamma, posterize, dither, ditherScale, fadeStart, fadeEnd, turbulence, turbulenceScale, cursorParallax, targetFps };
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache = new Map<string, [number, number, number]>();
    const color = (value: string) => {
      let rgb = cache.get(value);
      if (!rgb) {
        rgb = cssColor(value, el);
        cache.set(value, rgb);
      }
      return rgb;
    };
    const clicks: [number, number, number][] = [];
    let time = still ? 4 : 0;
    let age = still ? 99 : 0;
    let last = performance.now();
    let px = 0.5;
    let py = 0.5;
    let mx = 0.5;
    let my = 0.5;
    let inside = false;
    let hover = 0;

    const local = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      px = (event.clientX - rect.left) / Math.max(rect.width, 1);
      py = 1 - (event.clientY - rect.top) / Math.max(rect.height, 1);
      inside = px >= 0 && px <= 1 && py >= 0 && py <= 1;
    };
    const onDown = (event: PointerEvent) => {
      local(event);
      if (latest.current.pulseOnClick && inside) {
        clicks.unshift([px, py, age]);
        clicks.length = Math.min(clicks.length, 4);
      }
    };
    const onLeave = () => {
      inside = false;
    };

    let seenRaw: unknown = null;
    let resolved = latest.current;
    const read = () => {
      if (latest.current !== seenRaw) {
        seenRaw = latest.current;
        resolved = withPreset(latest.current);
      }
      return resolved;
    };

    const extra = { uTravel: 0, uRoll: 0 };
    let prev = performance.now();

    const tick = () => {
      const v = read();
      const now = performance.now();
      const dt = still ? 0 : Math.min((now - prev) / 1000, 0.1);
      prev = now;
      if (v.paused) return;
      extra.uTravel += dt * (v.flow);
      extra.uRoll += dt * (v.rollSpeed);
      
    };
    const dispose = () => {};

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: dpr,
      maxFps: () => latest.current.targetFps ?? 0,
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        const now = performance.now();
        const dt = still ? 0 : Math.min((now - last) / 1000, 0.1);
        last = now;
        if (!v.paused) {
          time += dt * (v.speed);
          age += dt;
        }
        const follow = 1 - Math.exp(-dt * 4);
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((v.mouseInteraction && inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 4));
        tick();
        const click = (i: number): [number, number, number] =>
          clicks[i] ? [clicks[i][0], clicks[i][1], age - clicks[i][2]] : [0, 0, 99];
        return {
          uT: time,
          uDpr: Math.min(window.devicePixelRatio || 1, dpr),
          uMouse: [mx, my],
          uHover: hover,
          uIntroT: v.intro ? age : 99,
          uClick0: click(0),
          uClick1: click(1),
          uClick2: click(2),
          uClick3: click(3),
          ...extra,
          uPreset: OPTIONS.preset.indexOf(v.preset),
          uGlowColor: color(v.glowColor),
          uLineColor: color(v.lineColor),
          uLineColorA: v.lineColor === '#dfd1fc' ? 0 : 1,
          uSecondaryColor: color(v.secondaryColor),
          uSecondaryColorA: v.secondaryColor === '#6f4ac5' ? 0 : 1,
          uGradient: OPTIONS.gradient.indexOf(v.gradient),
          uLayers: v.layers,
          uWaves: v.waves,
          uTwist: v.twist,
          uVolume: v.volume,
          uSpread: v.spread,
          uScale: v.scale,
          uRotation: v.rotation,
          uPerspective: v.perspective,
          uThreads: v.threads,
          uDensity: v.density,
          uThickness: v.thickness,
          uFiberStyle: OPTIONS.fiberStyle.indexOf(v.fiberStyle),
          uTips: v.tips,
          uFoldGlow: v.foldGlow,
          uSpeed: v.speed,
          uFlow: v.flow,
          uRollSpeed: v.rollSpeed,
          uDepthOfField: v.depthOfField,
          uFocusDepth: v.focusDepth,
          uParticles: v.particles,
          uSparkle: v.sparkle,
          uGlow: v.glow,
          uBrightness: v.brightness,
          uVignette: v.vignette,
          uGrain: v.grain,
          uMouseInteraction: v.mouseInteraction ? 1 : 0,
          uHoverEffect: OPTIONS.hoverEffect.indexOf(v.hoverEffect),
          uMouseStrength: v.mouseStrength,
          uPulseOnClick: v.pulseOnClick ? 1 : 0,
          uIntro: v.intro ? 1 : 0,
          uLightMode: v.lightMode ? 1 : 0,
          uOpac: v.opacity,
          uBgc: v.backgroundColor ? [...color(v.backgroundColor), 1] : [0, 0, 0, 0],
          uGamma: v.gamma,
          uPoster: v.posterize,
          uDither: v.dither,
          uDScale: v.ditherScale * Math.min(window.devicePixelRatio || 1, dpr),
          uFadeS: v.fadeStart,
          uFadeE: v.fadeEnd,
          uTurb: v.turbulence,
          uTScale: v.turbulenceScale,
          uPar: v.cursorParallax,
        };
      },
    });
    window.addEventListener('pointermove', local, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      stop();
      dispose();
      window.removeEventListener('pointermove', local);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [dpr]);

  return <canvas ref={canvas} aria-hidden data-slot="spectral-strands" className={cn(cls.root, className)} style={{ width: px(width), height: px(height) }} />;
}
