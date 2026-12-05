import { SiteNavbar } from '@/components/pixikit/site-navbar';

export default function Demo() {
  return (
    <div className="w-full" style={{ minHeight: 300 }}>
      <SiteNavbar
        brand="Northwind"
        brandHref="#"
        badge="Beta"
        defaultActive="Home"
        primaryLabel="Join us"
        primaryHref="#join"
        secondaryLabel="Sign in"
        secondaryHref="#sign-in"
        height={64}
        position="static"
        navAlign="start"
        inactiveOpacity={0.5}
        fontSize={16}
        itemPaddingX={20}
        markerHeight={2}
        duration={0.3}
        dropdownTrigger="hover"
        dropdownWidth={150}
        dropdownRadius={20}
        closeDelay={0.15}
        mobileBreakpoint={720}
      />
    </div>
  );
}
