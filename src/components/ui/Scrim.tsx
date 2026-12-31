import { useTranslation } from 'react-i18next';
export interface ScrimProps {
  onClose: () => void;
  /** Accessible name of the backdrop button. */
  label?: string;
}

/** Dimmed backdrop behind a modal surface; activating it closes the surface. */
export function Scrim({ onClose, label }: ScrimProps) {
  const { t } = useTranslation();
  return (
    <button type="button" aria-label={label ?? t('common.close')} tabIndex={-1} onClick={onClose} className="scrim" />
  );
}
