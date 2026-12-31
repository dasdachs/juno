import { useTranslation } from 'react-i18next';
export interface ProgressProps {
  /** Text shown under the indicator and announced to screen readers. */
  label?: string;
  /** Fill the viewport and centre the indicator. */
  fullScreen?: boolean;
}

/** MD3 indeterminate circular progress indicator. */
export function Progress({ label, fullScreen }: ProgressProps) {
  const { t } = useTranslation();
  return (
    <div role="status" className={fullScreen ? 'progress-screen' : 'center-align'}>
      <progress className="circle" />
      <p>{label ?? t('common.loading')}</p>
    </div>
  );
}
