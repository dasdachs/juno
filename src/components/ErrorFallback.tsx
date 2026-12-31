import { useTranslation } from 'react-i18next';
import { Button, Card, Icon } from './ui';

interface ErrorFallbackProps {
  onReset: () => void;
  onReload: () => void;
}

/** Full-screen message shown by `ErrorBoundary` when rendering fails. */
export function ErrorFallback({ onReset, onReload }: ErrorFallbackProps) {
  const { t } = useTranslation();
  return (
    <main className="centered-screen">
      <Card variant="elevated" className="onboarding-card center-align stack">
        <div>
          <span className="icon-badge large error-container">
            <Icon name="warning" size="large" />
          </span>
        </div>
        <h2 className="h5">{t('errorFallback.title')}</h2>
        <p className="muted">{t('errorFallback.description')}</p>
        <div className="button-row onboarding-actions">
          <Button variant="outlined" onClick={onReset}>
            {t('errorFallback.tryAgain')}
          </Button>
          <Button onClick={onReload}>{t('errorFallback.reload')}</Button>
        </div>
      </Card>
    </main>
  );
}
