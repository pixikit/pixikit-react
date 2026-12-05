import { CapsuleNav } from '@/components/pixikit/capsule-nav';

export default function Demo() {
  return (
    <div className="grid min-h-[360px] w-full place-items-center rounded-xl bg-[#120f17] p-8">
      <CapsuleNav
        logoAlt="Logo"
        logoHref="#"
        defaultActiveIndex={0}
        theme="dark"
        layout="split"
        itemStyle="pill"
        hoverEffect="fill"
        indicator="dot"
        surface="glass"
        size="md"
        highlightColor="#f4f4f5"
        bounce={0.3}
        stretch={0.5}
        collapse="auto"
        intro
        ariaLabel="Main"
      />
    </div>
  );
}
