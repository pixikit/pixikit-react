import { ExpandFrame } from '@/components/effects/expand-frame';

export default function Demo() {
  return (
    <ExpandFrame
      className="h-[460px] rounded-xl"
      src="data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%20600%20400%27%20preserveAspectRatio%3D%27xMidYMid%20slice%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27s%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%270%27%20y2%3D%271%27%3E%3Cstop%20offset%3D%270%27%20stop-color%3D%27%23b9c7c9%27%2F%3E%3Cstop%20offset%3D%27.6%27%20stop-color%3D%27%237d9488%27%2F%3E%3Cstop%20offset%3D%271%27%20stop-color%3D%27%233f5a3c%27%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%27b%27%3E%3CfeGaussianBlur%20stdDeviation%3D%272%27%2F%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%3Crect%20width%3D%27600%27%20height%3D%27400%27%20fill%3D%27url%28%23s%29%27%2F%3E%3Cg%20fill%3D%27%234a3a37%27%20filter%3D%27url%28%23b%29%27%3E%3Crect%20x%3D%2720%27%20y%3D%270%27%20width%3D%2716%27%20height%3D%27400%27%2F%3E%3Crect%20x%3D%2788%27%20y%3D%270%27%20width%3D%2710%27%20height%3D%27380%27%2F%3E%3Crect%20x%3D%27150%27%20y%3D%270%27%20width%3D%2722%27%20height%3D%27400%27%2F%3E%3Crect%20x%3D%27230%27%20y%3D%270%27%20width%3D%279%27%20height%3D%27360%27%2F%3E%3Crect%20x%3D%27372%27%20y%3D%270%27%20width%3D%2711%27%20height%3D%27370%27%2F%3E%3Crect%20x%3D%27430%27%20y%3D%270%27%20width%3D%2724%27%20height%3D%27400%27%2F%3E%3Crect%20x%3D%27505%27%20y%3D%270%27%20width%3D%2712%27%20height%3D%27385%27%2F%3E%3Crect%20x%3D%27560%27%20y%3D%270%27%20width%3D%2718%27%20height%3D%27400%27%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%27%232f4a2e%27%3E%3Cpath%20d%3D%27M0%20330%20Q150%20300%20300%20325%20T600%20320%20V400%20H0Z%27%2F%3E%3C%2Fg%3E%3Ccircle%20cx%3D%27300%27%20cy%3D%27250%27%20r%3D%2734%27%20fill%3D%27%23b7a0c9%27%2F%3E%3Cpath%20d%3D%27M236%20400%20Q240%20290%20300%20282%20Q360%20290%20364%20400Z%27%20fill%3D%27%231f4f86%27%2F%3E%3C%2Fsvg%3E"
      alt="A person in a blue hood facing a forest"
      title="Built to scale"
      scrollHint="Scroll inside the frame"
    >
      Every pixel, everywhere
    </ExpandFrame>
  );
}
