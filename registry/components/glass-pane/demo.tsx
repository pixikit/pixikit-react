import { GlassPane } from '@/components/pixikit/glass-pane';

export default function Demo() {
  return (
    <div className="grid min-h-[480px] place-items-center overflow-hidden p-10">
      <GlassPane
        width={320}
        height={76}
        borderRadius={38}
        displace={0.5}
        backgroundOpacity={0.1}
        className="before:absolute before:-inset-x-[230px] before:-inset-y-[200px] before:rounded-2xl before:bg-[radial-gradient(34%_9%_at_18%_14%,#a9bdf0cc,transparent_70%),radial-gradient(30%_8%_at_66%_26%,#a9bdf0cc,transparent_70%),radial-gradient(26%_7%_at_36%_40%,#b9c9f2bb,transparent_70%),radial-gradient(22%_6%_at_84%_10%,#a9bdf0bb,transparent_70%),radial-gradient(20%_6%_at_80%_52%,#a9bdf0aa,transparent_70%),radial-gradient(18%_5%_at_10%_48%,#a9bdf0aa,transparent_70%),radial-gradient(44%_12%_at_30%_66%,#081029dd,transparent_70%),radial-gradient(44%_13%_at_82%_74%,#081029dd,transparent_70%),linear-gradient(#0a1a47,#1c3d85_52%,#2c3a5e_84%,#9a5a3a)] before:content-['']"
      />
    </div>
  );
}
