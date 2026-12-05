import { UnfoldNav } from '@/components/pixikit/unfold-nav';

export default function Demo() {
  return (
    <div className="h-[460px] w-full rounded-xl bg-[#120f17] px-5 pt-16">
      <UnfoldNav
        logoAlt="Logo"
        logoHref="#"
        ctaLabel="Get started"
        theme="dark"
        surface="glass"
        openOn="click"
        cardEffect="rise"
        stagger={0.12}
        bounce={0.2}
        speed={1}
        cardHeight={176}
        maxWidth={800}
        accentColor="#f4f4f5"
        menuLabel
        intro
        defaultOpen={false}
        ariaLabel="Main"
      />
    </div>
  );
}
