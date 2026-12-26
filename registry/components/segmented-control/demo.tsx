import type { ReactNode } from 'react';
import { SegmentedControl } from '@/components/pixikit/segmented-control';

const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {paths}
  </svg>
);

const USER = icon(
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20c.8-4 3.8-6 7.5-6s6.7 2 7.5 6" />
  </>,
);
const USERS = icon(
  <>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
    <path d="M16 4.7a3.5 3.5 0 0 1 0 6.6M18 14.8c2 .6 3.2 2.3 3.5 5.2" />
  </>,
);
const BUILDING = icon(
  <>
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4" />
  </>,
);
const LIST = icon(<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />);
const GRID = icon(
  <>
    <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
  </>,
);

export default function Demo() {
  return (
    <div className="flex flex-col items-center justify-center gap-6 p-12">
      <SegmentedControl
        options={[
          { value: 'Personal', label: 'Personal', icon: USER },
          { value: 'Team', label: 'Team', icon: USERS },
          { value: 'Studio', label: 'Studio', icon: BUILDING },
        ]}
        defaultValue="Personal"
        orientation="row"
        height={45}
        padding={4}
        itemPaddingX={14}
        gap={0}
        radius={14}
        pillRadius={10}
        fontSize={12}
        fontWeight={400}
        duration={0.3}
        easing="ease"
        borderWidth={1}
        ariaLabel="Plan type"
      />
      <div className="w-full max-w-[316px] overflow-hidden rounded-lg border border-dashed border-border bg-background p-2">
        <SegmentedControl
          fullWidth
          iconOnlyBelow={380}
          options={[
            { value: 'personal', label: 'Personal', icon: USER },
            { value: 'team', label: 'Team', icon: USERS },
            { value: 'studio', label: 'Studio', icon: BUILDING },
            { value: 'list', label: 'List', icon: LIST },
            { value: 'grid', label: 'Grid', icon: GRID },
          ]}
          defaultValue="personal"
          ariaLabel="Scope"
        />
      </div>
      <SegmentedControl
        options={[
          { value: 'list', label: '', icon: LIST, ariaLabel: 'List view' },
          { value: 'grid', label: '', icon: GRID, ariaLabel: 'Grid view' },
        ]}
        defaultValue="list"
        ariaLabel="View"
      />
    </div>
  );
}
