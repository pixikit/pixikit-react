'use client';

import { useEffect, useRef } from 'react';
import './tile-relief.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type TileReliefProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'neon' | 'acid' | 'graphite' | 'pixel' | 'cushion' | 'ember' | 'glacier';
  /** Base colour of the squares; set it to the page background, the gaps show it through. */
  color?: string;
  /** Colour of the first light that drifts across the squares. */
  accentColor?: string;
  /** Colour of the second light. */
  secondaryColor?: string;
  /** Size of the squares. */
  tileSize?: number;
  /** Width of the gaps between the squares. */
  gap?: number;
  /** Corner radius, from sharp squares at 0 to circles at 1. */
  roundness?: number;
  /** How softly the edges of each square round off into the gaps. */
  softness?: number;
  /** How much each square domes up like a cushion; 0 keeps the tops flat. */
  bulge?: number;
  /** Rotation of the grid in degrees. */
  rotation?: number;
  /** From soft satin at 0 to glossy at 1, with tighter highlights along the edges. */
  gloss?: number;
  /** Height of the slow swells; 0 lays the surface flat. */
  waves?: number;
  /** Size of the swells; higher makes them broader. */
  waveScale?: number;
  /** Speed of the swells and the drifting lights. */
  speed?: number;
  /** Shape of the ripples that travel across the surface. */
  shape?: 'square' | 'round';
  /** Height of the ripples; 0 turns them off. */
  pulse?: number;
  /** How fast the ripples travel. */
  pulseSpeed?: number;
  /** Time between ripples. */
  pulseSpacing?: number;
  /** Width of each ripple. */
  pulseWidth?: number;
  /** Start every ripple from the centre, or from random spots on the surface. */
  pulseOrigin?: 'center' | 'random';
  /** Placement of the two lights: from either side, low behind the surface, or from above. */
  lighting?: 'split' | 'backlit' | 'overhead';
  /** Overall brightness. */
  brightness?: number;
  /** View angle, from straight down at 0 to low across the surface at 1. */
  tilt?: number;
  /** Zoom; higher brings the squares closer. */
  zoom?: number;
  /** How far the surface reaches before it fades into the page. */
  depth?: number;
  /** Strength of the film grain. */
  grain?: number;
  /** Fades the edges into the page, from 0 to 1. */
  fade?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Switches the squares on from the centre outward when the effect first appears. */
  intro?: boolean;
  /** Lets the cursor shape the surface and the view follow it slightly. */
  mouseInteraction?: boolean;
  /** Whether the cursor presses the surface down or lifts it up. */
  hoverEffect?: 'press' | 'lift' | 'none';
  /** Depth of the cursor press or lift. */
  mouseStrength?: number;
  /** Size of the area the cursor shapes. */
  mouseRadius?: number;
  /** Sends a ripple out from wherever you click. */
  pulseOnClick?: boolean;
  /** Smoothness of the surface; lower it for weaker devices. */
  detail?: 'low' | 'medium' | 'high';
  /** Draws pale squares with soft tints for light backgrounds. */
  lightMode?: boolean;
  /** Freezes the animation. */
  paused?: boolean;
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Extra class names for the canvas. */
  className?: string;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-tile-relief',
};

const OPTIONS = {
  preset: ['neon', 'acid', 'graphite', 'pixel', 'cushion', 'ember', 'glacier'],
  shape: ['square', 'round'],
  pulseOrigin: ['center', 'random'],
  lighting: ['split', 'backlit', 'overhead'],
  hoverEffect: ['press', 'lift', 'none'],
  detail: ['low', 'medium', 'high'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  neon: { accentColor: '#ff4fb8', secondaryColor: '#3b6bff', roundness: 0.25, softness: 0.5, gloss: 0.6, gap: 0.12, bulge: 0.3, waves: 1, lighting: 'split', tilt: 0.7, tileSize: 1, rotation: 35, waveScale: 1, shape: 'square', pulse: 1, pulseWidth: 1, speed: 0.6, grain: 0.12, pulseOrigin: 'center' },
  acid: { accentColor: '#c6ff3d', secondaryColor: '#2b6cff', roundness: 0.12, softness: 0.35, gloss: 0.7 },
  graphite: { accentColor: '#ffffff', secondaryColor: '#8b93a7', roundness: 0.12, softness: 0.25, gloss: 0.95, gap: 0.08, bulge: 0, waves: 0.8, lighting: 'backlit', tilt: 0.85 },
  pixel: { accentColor: '#7cf7ff', secondaryColor: '#8b5cf6', roundness: 0.3, gap: 0.16, waves: 0.35, tilt: 0.05, tileSize: 0.45, rotation: 0, waveScale: 0.7, shape: 'round', pulse: 1.4, pulseWidth: 0.7 },
  cushion: { accentColor: '#ffb38a', secondaryColor: '#9c7bff', roundness: 0.65, gap: 0.1, waves: 0.7, tileSize: 1.8, waveScale: 1.6, softness: 1, bulge: 1, gloss: 0.3, speed: 0.35, lighting: 'overhead' },
  ember: { accentColor: '#ff7a1a', secondaryColor: '#d61f45', waves: 1.25, waveScale: 0.8, gloss: 0.55, rotation: 15, tilt: 0.8, grain: 0.2 },
  glacier: { accentColor: '#8ff3ff', secondaryColor: '#3355ff', waves: 0.6, rotation: 0, gap: 0.2, roundness: 0.2, shape: 'round', pulseOrigin: 'random', lighting: 'overhead' },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'neon') return raw;
  const base = PRESETS['neon'];
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) {
    if (String(out[key]).toLowerCase() === String(base[key]).toLowerCase()) out[key] = next[key];
  }
  return out as unknown as T;
}

const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uPreset;
uniform vec3 uColor;
uniform vec3 uAccentColor;
uniform vec3 uSecondaryColor;
uniform float uTileSize;
uniform float uGap;
uniform float uRoundness;
uniform float uSoftness;
uniform float uBulge;
uniform float uRotation;
uniform float uGloss;
uniform float uWaves;
uniform float uWaveScale;
uniform float uSpeed;
uniform float uShape;
uniform float uPulse;
uniform float uPulseSpeed;
uniform float uPulseSpacing;
uniform float uPulseWidth;
uniform float uPulseOrigin;
uniform float uLighting;
uniform float uBrightness;
uniform float uTilt;
uniform float uZoom;
uniform float uDepth;
uniform float uGrain;
uniform float uFade;
uniform float uOpacity;
uniform float uIntro;
uniform float uMouseInteraction;
uniform float uHoverEffect;
uniform float uMouseStrength;
uniform float uMouseRadius;
uniform float uPulseOnClick;
uniform float uDetail;
uniform float uLightMode;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 gRo;vec3 gF;vec3 gR;vec3 gU;vec2 gMw;
float ring(float d,float r,float w){float x=(d-r)/w;return exp(-x*x);}
float dist2(vec2 p){return uShape<0.5?max(abs(p.x),abs(p.y)):length(p);}
float H(vec2 p){
  float t=uT;
  vec2 q=p/(2.4*uWaveScale);
  float h=uWaves*0.42*(sin(q.x*1.05+t*0.9)+sin(q.y*1.25-t*0.7)+0.8*sin((q.x-q.y)*0.75+t*0.55))/2.8;
  float w=0.55*uPulseWidth;
  float per=3.2*uPulseSpacing;
  float ph=uTime*uPulseSpeed*2.2;
  for(int i=0;i<3;i++){
    float k=floor(ph/per)-float(i);
    float a=ph-k*per;
    vec2 o=uPulseOrigin<0.5?vec2(0.0):(vec2(hash(vec2(k,1.7)),hash(vec2(k,9.3)))-0.5)*vec2(9.0,7.0);
    float d=dist2(rot(radians(uRotation))*(p-o));
    h+=uPulse*0.2*ring(d,a*1.9,w)*exp(-a*0.16)*step(0.0,k+40.0);
  }
  for(int i=0;i<4;i++){
    vec3 c=i==0?uClick0:i==1?uClick1:i==2?uClick2:uClick3;
    if(c.z<20.0){float d=dist2(rot(radians(uRotation))*(p-c.xy));h+=0.26*ring(d,c.z*uPulseSpeed*8.0+0.2,w)*exp(-c.z*0.9);}
  }
  if(uHoverEffect<1.5){
    float r=uMouseRadius*4.2;
    vec2 m=p-gMw;
    h+=(uHoverEffect<0.5?-1.0:1.0)*uMouseStrength*0.55*uHover*exp(-dot(m,m)/(r*r));
  }
  return h;
}
vec3 tile(vec2 p){
  vec2 g=rot(radians(uRotation))*p/uTileSize;
  vec2 f=fract(g)-0.5;
  float half_=0.5-uGap*0.5;
  float r=uRoundness*half_;
  vec2 a=abs(f)-half_+r;
  float mxa=0.5*(a.x+a.y+sqrt((a.x-a.y)*(a.x-a.y)+0.004));
  float d=length(max(a,0.0))+min(mxa,0.0)-r;
  return vec3(d,f);
}
float cushion(vec2 p){
  vec3 tl=tile(p);
  float e=clamp(-tl.x/(0.03+uSoftness*0.16),0.0,1.0);
  e=e*e*(3.0-2.0*e);
  float dome=1.0-dot(tl.yz,tl.yz)*2.4;
  return uTileSize*(0.05*e+uBulge*0.13*dome*e);
}
vec2 ground(vec2 uv){
  vec3 rd=normalize(gF+uv.x*gR+uv.y*gU);
  float t=-gRo.y/min(rd.y,-0.001);
  return gRo.xz+rd.xz*t;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-0.5*uResolution)/uResolution.y;
  vec2 mo=(uMouse-0.5)*uHover;
  float a=mix(0.02,1.0,uTilt)+mo.y*0.03;
  float D=4.3/uZoom;
  vec3 ta=vec3(mo.x*0.25,0.0,1.1*uTilt/uZoom);
  gRo=ta+D*vec3(0.0,cos(a),-sin(a));
  gF=normalize(ta-gRo);
  gR=normalize(cross(vec3(0.0,1.0,0.0),gF)+vec3(1e-4,0.0,0.0));
  gU=cross(gF,gR);
  vec2 muv=(uMouse-0.5)*vec2(uResolution.x/uResolution.y,1.0);
  gMw=ground(muv*1.45);
  vec3 rd=normalize(gF+uv.x*1.45*gR+uv.y*1.45*gU);
  float steps=uDetail<0.5?22.0:uDetail<1.5?40.0:72.0;
  float t=max((1.2-gRo.y)/min(rd.y,-0.001),0.0);
  float far=uDepth*2.2+D;
  bool hit=false;
  if(rd.y<-0.001){
    for(int i=0;i<72;i++){
      if(float(i)>=steps)break;
      vec3 p=gRo+rd*t;
      float d=p.y-H(p.xz);
      if(d<0.004*t){hit=true;break;}
      t+=d*0.7;
      if(t>far)break;
    }
    hit=hit||t<far;
  }
  vec3 base=uLightMode>0.5?mix(vec3(0.93),uColor,0.06):uColor;
  vec3 col=base;
  if(hit){
    vec3 p=gRo+rd*t;
    vec3 tl=tile(p.xz);
    float e=0.02+0.002*t;
    float h0=H(p.xz)+cushion(p.xz);
    vec3 n=normalize(vec3(h0-H(p.xz+vec2(e,0.0))-cushion(p.xz+vec2(e,0.0)),e,h0-H(p.xz+vec2(0.0,e))-cushion(p.xz+vec2(0.0,e))));
    float mask=smoothstep(0.012+0.004*t,-0.012-0.004*t,tl.x);
    vec2 id=floor(rot(radians(uRotation))*p.xz/uTileSize);
    float on=smoothstep(0.0,1.0,uIntroT*3.2-length(id)*0.34+0.3);
    float lt=uT*0.55;
    vec3 la;vec3 lb;
    if(uLighting<0.5){la=vec3(5.5+1.6*sin(lt),2.6,1.0+2.2*cos(lt*0.8));lb=vec3(-5.5+1.6*cos(lt*0.9),2.8,-0.5+2.0*sin(lt*0.7));}
    else if(uLighting<1.5){la=vec3(3.5+2.0*sin(lt),1.3,9.0+1.5*cos(lt));lb=vec3(-3.5+2.0*cos(lt*0.8),1.4,8.0);}
    else{la=vec3(2.2+1.8*sin(lt),6.0,1.5*cos(lt*0.8));lb=vec3(-2.2+1.8*cos(lt*0.9),6.0,1.0+1.5*sin(lt*0.7));}
    vec3 v=-rd;
    float sh=mix(8.0,90.0,uGloss*uGloss);
    vec3 lit=vec3(0.0);
    vec3 da=la-p;float ra=length(da);da/=ra;
    vec3 db=lb-p;float rb=length(db);db/=rb;
    float fa=1.25/(1.0+ra*ra*0.016);float fb=1.25/(1.0+rb*rb*0.016);
    float na=max(dot(n,da),0.0);float nb=max(dot(n,db),0.0);
    vec3 alb=uLightMode>0.5?vec3(0.9):mix(uColor,vec3(0.5),0.2)+0.22;
    lit+=alb*uAccentColor*(na*0.7+0.3)*fa*smoothstep(-7.0,5.0,p.x+0.4*p.z);
    lit+=alb*uSecondaryColor*(nb*0.7+0.3)*fb*smoothstep(7.0,-5.0,p.x+0.4*p.z);
    float sa=pow(max(dot(n,normalize(da+v)),0.0),sh);
    float sb=pow(max(dot(n,normalize(db+v)),0.0),sh);
    lit+=(uAccentColor*0.7+0.3)*sa*fa*(0.25+uGloss*1.1);
    lit+=(uSecondaryColor*0.7+0.3)*sb*fb*(0.25+uGloss*1.1);
    float rim=pow(1.0-max(dot(n,v),0.0),3.0);
    lit+=mix(uSecondaryColor,uAccentColor,smoothstep(-3.0,3.0,p.x))*rim*0.25*uGloss;
    if(uLightMode>0.5)lit=mix(vec3(0.96),vec3(0.96)*(0.75+0.25*(uAccentColor*na*fa+uSecondaryColor*nb*fb)),0.9)+0.25*(sa+sb)*uGloss;
    vec3 gapc=uLightMode>0.5?base*0.9:uColor*0.55;
    vec3 off=uLightMode>0.5?base:uColor*1.25;
    col=mix(gapc,mix(off,lit*uBrightness,on),mask);
    float fog=smoothstep(uDepth*0.75,uDepth*1.9,length(p.xz-ta.xz+vec2(0.0,D*sin(a))*0.0));
    col=mix(col,base,fog);
  }
  float g=(hash(gl_FragCoord.xy+fract(uTime)*91.0)-0.5)*uGrain*0.55;
  col+=g*(0.35+col);
  vec2 s=gl_FragCoord.xy/uResolution;
  float ed=min(min(s.x,1.0-s.x),min(s.y,1.0-s.y));
  float al=uOpacity*mix(1.0,smoothstep(0.0,0.42,ed),uFade);
  gl_FragColor=vec4(clamp(col,0.0,1.0)*al,al);
}`;

/** A rolling field of glossy cushioned squares seen in perspective, lit by two drifting coloured lights, with ripples and a cursor press. */
export function TileRelief({
  preset = 'neon',
  color = '#120f17',
  accentColor = '#ff4fb8',
  secondaryColor = '#3b6bff',
  tileSize = 1,
  gap = 0.12,
  roundness = 0.25,
  softness = 0.5,
  bulge = 0.3,
  rotation = 35,
  gloss = 0.6,
  waves = 1,
  waveScale = 1,
  speed = 0.6,
  shape = 'square',
  pulse = 1,
  pulseSpeed = 0.45,
  pulseSpacing = 1,
  pulseWidth = 1,
  pulseOrigin = 'center',
  lighting = 'split',
  brightness = 1,
  tilt = 0.7,
  zoom = 1,
  depth = 10,
  grain = 0.12,
  fade = 0,
  opacity = 1,
  intro = true,
  mouseInteraction = true,
  hoverEffect = 'press',
  mouseStrength = 1,
  mouseRadius = 0.35,
  pulseOnClick = true,
  detail = 'medium',
  lightMode = false,
  paused = false,
  dpr = 2,
  className,
}: TileReliefProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, color, accentColor, secondaryColor, tileSize, gap, roundness, softness, bulge, rotation, gloss, waves, waveScale, speed, shape, pulse, pulseSpeed, pulseSpacing, pulseWidth, pulseOrigin, lighting, brightness, tilt, zoom, depth, grain, fade, opacity, intro, mouseInteraction, hoverEffect, mouseStrength, mouseRadius, pulseOnClick, detail, lightMode, paused, dpr });

  useEffect(() => {
    latest.current = { preset, color, accentColor, secondaryColor, tileSize, gap, roundness, softness, bulge, rotation, gloss, waves, waveScale, speed, shape, pulse, pulseSpeed, pulseSpacing, pulseWidth, pulseOrigin, lighting, brightness, tilt, zoom, depth, grain, fade, opacity, intro, mouseInteraction, hoverEffect, mouseStrength, mouseRadius, pulseOnClick, detail, lightMode, paused, dpr };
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

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: dpr,
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        const now = performance.now();
        const dt = still ? 0 : Math.min((now - last) / 1000, 0.1);
        last = now;
        if (!v.paused) {
          time += dt * (v.speed);
          age += dt;
        }
        const follow = 1 - Math.exp(-dt * 5);
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((v.mouseInteraction && inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));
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
          uPreset: OPTIONS.preset.indexOf(v.preset),
          uColor: color(v.color),
          uAccentColor: color(v.accentColor),
          uSecondaryColor: color(v.secondaryColor),
          uTileSize: v.tileSize,
          uGap: v.gap,
          uRoundness: v.roundness,
          uSoftness: v.softness,
          uBulge: v.bulge,
          uRotation: v.rotation,
          uGloss: v.gloss,
          uWaves: v.waves,
          uWaveScale: v.waveScale,
          uSpeed: v.speed,
          uShape: OPTIONS.shape.indexOf(v.shape),
          uPulse: v.pulse,
          uPulseSpeed: v.pulseSpeed,
          uPulseSpacing: v.pulseSpacing,
          uPulseWidth: v.pulseWidth,
          uPulseOrigin: OPTIONS.pulseOrigin.indexOf(v.pulseOrigin),
          uLighting: OPTIONS.lighting.indexOf(v.lighting),
          uBrightness: v.brightness,
          uTilt: v.tilt,
          uZoom: v.zoom,
          uDepth: v.depth,
          uGrain: v.grain,
          uFade: v.fade,
          uOpacity: v.opacity,
          uIntro: v.intro ? 1 : 0,
          uMouseInteraction: v.mouseInteraction ? 1 : 0,
          uHoverEffect: OPTIONS.hoverEffect.indexOf(v.hoverEffect),
          uMouseStrength: v.mouseStrength,
          uMouseRadius: v.mouseRadius,
          uPulseOnClick: v.pulseOnClick ? 1 : 0,
          uDetail: OPTIONS.detail.indexOf(v.detail),
          uLightMode: v.lightMode ? 1 : 0,
        };
      },
    });
    window.addEventListener('pointermove', local, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      stop();
      window.removeEventListener('pointermove', local);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [dpr]);

  return <canvas ref={canvas} aria-hidden data-slot="tile-relief" className={cn(cls.root, className)} />;
}
