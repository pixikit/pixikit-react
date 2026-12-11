export type AtlasLayout = { cols: number; rows: number; count: number; tileW: number; tileH: number };
export type AtlasOptions = { tileW: number; tileH: number; cols?: number; circle?: boolean };

/** Draws every source cover-cropped into a grid of tiles and hands back one image to use as a texture. Returns the cleanup. */
export function loadAtlas(sources: string[], options: AtlasOptions, onReady: (image: HTMLImageElement, layout: AtlasLayout) => void): () => void {
  const { tileW, tileH, circle = false } = options;
  const count = Math.max(1, sources.length);
  const cols = options.cols ?? Math.min(count, 8);
  const rows = Math.ceil(count / cols);
  const canvas = document.createElement('canvas');
  canvas.width = cols * tileW;
  canvas.height = rows * tileH;
  const ctx = canvas.getContext('2d');
  let dead = false;
  let url = '';
  if (!ctx) return () => {};
  let left = sources.length;
  const finish = () => {
    if (dead || --left > 0) return;
    canvas.toBlob((blob) => {
      if (dead || !blob) return;
      url = URL.createObjectURL(blob);
      const out = new Image();
      out.onload = () => !dead && onReady(out, { cols, rows, count, tileW, tileH });
      out.src = url;
    });
  };
  if (!sources.length) left = 1;
  sources.forEach((src, i) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const x = (i % cols) * tileW;
      const y = Math.floor(i / cols) * tileH;
      const s = Math.max(tileW / img.naturalWidth, tileH / img.naturalHeight);
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      ctx.save();
      ctx.beginPath();
      if (circle) ctx.arc(x + tileW / 2, y + tileH / 2, Math.min(tileW, tileH) / 2, 0, Math.PI * 2);
      else ctx.rect(x, y, tileW, tileH);
      ctx.clip();
      ctx.drawImage(img, x + (tileW - w) / 2, y + (tileH - h) / 2, w, h);
      ctx.restore();
      finish();
    };
    img.onerror = () => {
      ctx.fillStyle = '#888';
      ctx.fillRect((i % cols) * tileW, Math.floor(i / cols) * tileH, tileW, tileH);
      finish();
    };
    img.src = src;
  });
  if (!sources.length) finish();
  return () => {
    dead = true;
    if (url) URL.revokeObjectURL(url);
  };
}
