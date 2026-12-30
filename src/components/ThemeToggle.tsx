import { useTheme } from '../contexts/ThemeContext';
import { IconButton } from './ui';

const ICONS = { light: 'light_mode', dark: 'dark_mode', auto: 'brightness_auto' };

/** One button that cycles through the themes; the icon shows the current one. */
export function ThemeToggle() {
  const { theme, systemTheme, setTheme } = useTheme();
  const opposite = systemTheme === 'dark' ? 'light' : 'dark';

  // Leaving auto goes to the opposite of the device theme, so the first tap always shows a change.
  let next: typeof theme = 'auto';
  if (theme === 'auto') next = opposite;
  else if (theme === opposite) next = systemTheme;

  return <IconButton icon={ICONS[theme]} label={`Theme: ${theme}. Switch to ${next}`} onClick={() => setTheme(next)} />;
}
