import { ArcInput } from '@/components/pixikit/arc-input';

export default function Demo() {
  return (
    <ArcInput
      theme="dark"
      backgroundColor="#1b1722"
      textColor="#f5f5f5"
      borderColor="#392e4e"
      buttonColor="#a855f7"
      buttonTextColor="#ffffff"
      buttonText="Get Started"
      placeholder="Enter your email"
      shadowSize="md"
      width={450}
      bend={28}
      height={64}
      cornerRadius={18}
      borderWidth={1.5}
      fontSize={16}
      showButton
      showIcon
    />
  );
}
