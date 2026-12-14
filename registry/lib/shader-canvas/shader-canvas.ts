export type ShaderValue = number | readonly number[];

export type ShaderOptions = {
  /** GLSL ES 1.00 fragment source. `uTime` (s), `uResolution` (px) and `uPointer` (0..1, y up) are declared for it. */
  fragment: string;
  /** Read every frame, so it can return the latest props. Arrays of 2, 3 or 4 numbers become vectors. */
  uniforms?: () => Record<string, ShaderValue>;
  /** Follow the pointer over the canvas; without it `uPointer` rests at the centre. */
  pointer?: boolean;
  /** How quickly `uPointer` catches the pointer, 0..1 per frame. */
  pointerEase?: number;
  /** The highest device pixel ratio drawn; a function is read on every resize and frame. */
  maxDpr?: number | (() => number);
  /** Draw at most this many frames a second; a function is read every frame. 0 or unset draws on every display frame. */
  maxFps?: number | (() => number);
  /** Stop drawing while the canvas is off screen. On by default. */
  pauseOffscreen?: boolean;
  /** Images the shader samples as `sampler2D` uniforms, with `<name>Size` (px) beside each. Read every frame; an image uploads once loaded, a canvas or video every frame. */
  textures?: () => Record<string, TexImageSource | null | undefined>;
  /** Called when WebGL is not available. */
  onUnsupported?: () => void;
};

type Slot = { texture: WebGLTexture | null; unit: number; source: TexImageSource | null; ready: boolean };

const sizeOf = (source: TexImageSource): [number, number] => {
  if (source instanceof HTMLImageElement) return [source.naturalWidth, source.naturalHeight];
  if (source instanceof HTMLVideoElement) return [source.videoWidth, source.videoHeight];
  if ('displayWidth' in source) return [source.displayWidth, source.displayHeight];
  return [source.width, source.height];
};

const loaded = (source: TexImageSource) =>
  source instanceof HTMLImageElement
    ? source.complete && source.naturalWidth > 0
    : source instanceof HTMLVideoElement
      ? source.readyState >= 2
      : true;

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const HEADER =
  'precision highp float;uniform float uTime;uniform vec2 uResolution;uniform vec2 uPointer;\n';

let probe: CanvasRenderingContext2D | null = null;

/** Any CSS colour as linear 0..1 `[r, g, b]`; pass the element to resolve `var()` and `currentColor`. */
export function cssColor(value: string, el?: Element | null): [number, number, number] {
  if (typeof document === 'undefined') return [0, 0, 0];
  let color = value;
  if (el && /var\(|currentcolor/i.test(value)) {
    const span = document.createElement('span');
    span.style.color = value;
    span.style.display = 'none';
    el.appendChild(span);
    color = getComputedStyle(span).color;
    span.remove();
  }
  probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!probe) return [0, 0, 0];
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = '#000';
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

/** Draws a fragment shader over a canvas; pauses off screen, holds one frame for reduced motion. Returns the cleanup; its `redraw` draws one frame on demand. */
export function mountShader(canvas: HTMLCanvasElement, options: ShaderOptions): (() => void) & { redraw?: () => void } {
  const { fragment, uniforms, pointer = false, pointerEase = 0.12, maxDpr = 2, pauseOffscreen = true, maxFps = 0 } = options;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) {
    options.onUnsupported?.();
    return () => {};
  }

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
  const fs = compile(gl.FRAGMENT_SHADER, HEADER + fragment);
  if (!program || !vs || !fs) {
    options.onUnsupported?.();
    return () => {};
  }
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

  const locations = new Map<string, WebGLUniformLocation | null>();
  const locate = (name: string) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name) ?? null;
  };

  const slots = new Map<string, Slot>();
  const bindTextures = () => {
    const sources = options.textures?.();
    for (const name in sources) {
      const source = sources[name] ?? null;
      let slot = slots.get(name);
      if (!slot) {
        slot = { texture: gl.createTexture(), unit: slots.size, source: null, ready: false };
        slots.set(name, slot);
      }
      if (slot.source !== source) {
        slot.source = source;
        slot.ready = false;
        if (source instanceof HTMLImageElement && !loaded(source)) source.addEventListener('load', () => draw(), { once: true });
      }
      gl.activeTexture(gl.TEXTURE0 + slot.unit);
      gl.bindTexture(gl.TEXTURE_2D, slot.texture);
      const live = source instanceof HTMLCanvasElement || source instanceof HTMLVideoElement;
      if (source && loaded(source) && (!slot.ready || live)) {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        slot.ready = true;
      }
      gl.uniform1i(locate(name), slot.unit);
      const size = slot.ready && source ? sizeOf(source) : [0, 0];
      gl.uniform2f(locate(`${name}Size`), size[0], size[1]);
    }
  };

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target = [0.5, 0.5];
  const eased = [0.5, 0.5];
  let frame = 0;
  let visible = false;
  let lost = false;
  let elapsed = 0;
  let last = 0;
  let drawn = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, typeof maxDpr === 'function' ? maxDpr() : maxDpr);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  };

  const draw = () => {
    if (lost) return;
    eased[0] += (target[0] - eased[0]) * pointerEase;
    eased[1] += (target[1] - eased[1]) * pointerEase;
    gl.uniform1f(locate('uTime'), elapsed);
    gl.uniform2f(locate('uResolution'), canvas.width, canvas.height);
    gl.uniform2f(locate('uPointer'), eased[0], eased[1]);
    const values = uniforms?.();
    for (const name in values) {
      const value = values[name];
      const loc = locate(name);
      if (loc === null) continue;
      if (typeof value === 'number') gl.uniform1f(loc, value);
      else if (value.length === 2) gl.uniform2f(loc, value[0], value[1]);
      else if (value.length === 3) gl.uniform3f(loc, value[0], value[1], value[2]);
      else if (value.length === 4) gl.uniform4f(loc, value[0], value[1], value[2], value[3]);
    }
    bindTextures();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const loop = (now: number) => {
    elapsed += Math.min(now - last, 100) / 1000;
    last = now;
    const cap = typeof maxFps === 'function' ? maxFps() : maxFps;
    if (!cap || now - drawn >= 1000 / cap - 1) {
      drawn = now;
      if (typeof maxDpr === 'function') resize();
      draw();
    }
    frame = requestAnimationFrame(loop);
  };

  const run = () => {
    cancelAnimationFrame(frame);
    if (still) {
      elapsed = 4;
      draw();
    } else if (visible || !pauseOffscreen) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  };

  const onMove = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    target[0] = (event.clientX - rect.left) / Math.max(rect.width, 1);
    target[1] = 1 - (event.clientY - rect.top) / Math.max(rect.height, 1);
  };
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    cancelAnimationFrame(frame);
  };

  resize();
  draw();
  const ro = new ResizeObserver(() => {
    resize();
    draw();
  });
  ro.observe(canvas);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  io.observe(canvas);
  if (pointer) window.addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('webglcontextlost', onLost);

  const stop = () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    io.disconnect();
    if (pointer) window.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('webglcontextlost', onLost);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteBuffer(buffer);
    for (const slot of slots.values()) gl.deleteTexture(slot.texture);
  };
  return Object.assign(stop, { redraw: draw });
}
