import { useTranslation } from 'react-i18next';
import { useTheme } from '../../contexts/ThemeContext';
import { SegmentedButton } from '../ui';

const OPTIONS = [
  { value: 'light', icon: 'light_mode' },
  { value: 'dark', icon: 'dark_mode' },
  { value: 'auto', icon: 'computer' },
] as const;

export default function ThemeSwitcher() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();

  const segments = OPTIONS.map((option) => ({
    ...option,
    label: t(`settings.theme.${option.value}`),
    ariaLabel: t(`settings.theme.${option.value}Label`),
  }));

  return <SegmentedButton label={t('settings.theme.title')} segments={segments} value={theme} onChange={setTheme} />;
}
