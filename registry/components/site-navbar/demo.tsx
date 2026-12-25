import { SiteNavbar } from '@/components/pixikit/site-navbar';

const dot = (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <circle cx="10" cy="10" r="6.5" />
    <path d="M10 6.5v3.5l2.25 1.5" strokeLinecap="round" />
  </svg>
);

export default function Demo() {
  return (
    <div className="w-full" style={{ minHeight: 300 }}>
      <SiteNavbar
        brand={
          <>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 18 12 5l8 13z" />
            </svg>
            Northwind
          </>
        }
        brandHref="#"
        badge="Beta"
        defaultActive="Home"
        items={[
          { label: 'Home', href: '#home' },
          { label: 'Library', href: '#library', badge: 'New' },
          { label: 'Pricing', href: '#pricing' },
          {
            label: 'Plugins',
            children: [
              { label: 'Design tool', href: '#design-tool', icon: dot, description: 'Draw and share layouts' },
              { label: 'Code editor', href: '#code-editor', icon: dot, description: 'Edit in the browser' },
              { label: 'Desktop app', href: '#desktop-app', icon: dot },
            ],
          },
        ]}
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
        dropdownWidth={240}
        dropdownRadius={20}
        closeDelay={0.15}
        mobileBreakpoint={720}
      />
    </div>
  );
}
