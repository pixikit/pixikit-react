import { GlintHover } from '@/components/effects/glint-hover';

export default function Demo() {
  return (
    <div className="grid w-full place-items-center p-6">
      <GlintHover
        width="360px"
        height="240px"
        borderRadius="20px"
        background="url(data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%20600%20400%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%230b1a44%27%2F%3E%3Cstop%20offset%3D%27.55%27%20stop-color%3D%27%232f5db3%27%2F%3E%3Cstop%20offset%3D%27.82%27%20stop-color%3D%27%23e9966a%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%23f3c27a%27%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%27b%27%3E%3CfeGaussianBlur%20stdDeviation%3D%279%27%2F%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%3Crect%20width%3D%27600%27%20height%3D%27400%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cg%20filter%3D%27url%28%23b%29%27%20fill%3D%27%2316254f%27%20opacity%3D%27.85%27%3E%3Cellipse%20cx%3D%27120%27%20cy%3D%27110%27%20rx%3D%27130%27%20ry%3D%2726%27%2F%3E%3Cellipse%20cx%3D%27420%27%20cy%3D%2770%27%20rx%3D%27170%27%20ry%3D%2730%27%2F%3E%3Cellipse%20cx%3D%27330%27%20cy%3D%27190%27%20rx%3D%27240%27%20ry%3D%2734%27%2F%3E%3Cellipse%20cx%3D%2780%27%20cy%3D%27250%27%20rx%3D%27160%27%20ry%3D%2730%27%2F%3E%3Cellipse%20cx%3D%27520%27%20cy%3D%27270%27%20rx%3D%27150%27%20ry%3D%2728%27%2F%3E%3C%2Fg%3E%3Cg%20filter%3D%27url%28%23b%29%27%20fill%3D%27%239db8ee%27%20opacity%3D%27.5%27%3E%3Cellipse%20cx%3D%27150%27%20cy%3D%2792%27%20rx%3D%2780%27%20ry%3D%2710%27%2F%3E%3Cellipse%20cx%3D%27400%27%20cy%3D%27170%27%20rx%3D%27120%27%20ry%3D%2710%27%2F%3E%3Cellipse%20cx%3D%27500%27%20cy%3D%2752%27%20rx%3D%2770%27%20ry%3D%278%27%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%27M0%20372%20L90%20352%20L180%20366%20L300%20344%20L420%20364%20L520%20350%20L600%20362%20L600%20400%20L0%20400Z%27%20fill%3D%27%230a1024%27%2F%3E%3C%2Fsvg%3E) center / cover"
      />
    </div>
  );
}
