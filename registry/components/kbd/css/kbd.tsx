'use client';

import { useSyncExternalStore, type ComponentProps, type ReactNode } from 'react';
import './kbd.css';

export type KbdProps = {
  /** One key as text. Use `keys` for a shortcut with several keys. */
  children?: ReactNode;
  /** A shortcut as a list of keys, such as `['mod', 'K']`. `mod` is Command on Apple systems and Ctrl elsewhere; `shift`, `alt`, `option`, `enter`, `esc` and the arrow names turn into their symbols. */
  keys?: string[];
  /** The size of the keycaps. */
  size?: 'sm' | 'md';
  className?: string;
};

const S = {
  group: 'pk-kbd-group',
  key: 'pk-kbd',
};

const subscribe = () => () => {};
const isApple = () => /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

const SYMBOLS: Record<string, string> = {
  shift: '⇧',
  enter: '↵',
  return: '↵',
  esc: 'Esc',
  escape: 'Esc',
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
};

const label = (key: string, apple: boolean) => {
  const name = key.toLowerCase();
  if (name === 'mod') return apple ? '⌘' : 'Ctrl';
  if (name === 'alt' || name === 'option') return apple ? '⌥' : 'Alt';
  if (SYMBOLS[name]) return SYMBOLS[name];
  return key.length === 1 ? key.toUpperCase() : key;
};

/** A keyboard key or shortcut drawn as a small keycap that fits inline in text, tooltips and menu rows. */
export function Kbd({ children, keys, size = 'sm', className, ...rest }: KbdProps & Omit<ComponentProps<'kbd'>, keyof KbdProps>) {
  const apple = useSyncExternalStore(subscribe, isApple, () => false);
  if (keys) {
    return (
      <span data-slot="kbd-group" className={[S.group, className].filter(Boolean).join(' ')}>
        {keys.map((key, i) => (
          <kbd key={`${key}-${i}`} data-slot="kbd" data-size={size} className={S.key}>
            {label(key, apple)}
          </kbd>
        ))}
      </span>
    );
  }
  return (
    <kbd {...rest} data-slot="kbd" data-size={size} className={[S.key, className].filter(Boolean).join(' ')}>
      {typeof children === 'string' ? label(children, apple) : children}
    </kbd>
  );
}
