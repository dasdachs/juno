import zxcvbn from 'zxcvbn';
import { useTranslation } from 'react-i18next';
import { MIN_PASSWORD_LENGTH, MIN_PASSWORD_SCORE } from '../../lib/passwordPolicy';
import { describePasswordWarning } from '../../lib/passwordWarning';
import { cx } from '../ui';

/** Live strength meter shown while choosing a vault password. */
export function PasswordStrength({ password }: { password: string }) {
  const { t } = useTranslation();
  const passwordStrength = zxcvbn(password);
  const tooWeak = passwordStrength.score < MIN_PASSWORD_SCORE;
  const strength = t(`password.strength.${passwordStrength.score}`);

  return (
    <div className="stack tight">
      <div className="row supporting">
        <span className="max">{t('password.strengthLabel')}</span>
        <span className={cx('bold', tooWeak ? 'error-text' : 'primary-text')}>
          {tooWeak ? t('password.tooWeak', { strength }) : strength}
        </span>
      </div>
      <progress
        className={cx('strength-meter', tooWeak && 'weak')}
        aria-label={t('password.strengthLabel')}
        value={passwordStrength.score + 1}
        max={5}
      />
      {passwordStrength.feedback.warning && (
        <p className="small-text tertiary-text">{describePasswordWarning(passwordStrength.feedback.warning, t)}</p>
      )}
      {tooWeak && password.length >= MIN_PASSWORD_LENGTH && (
        <p className="small-text error-text">
          {t('password.tooEasy')}
        </p>
      )}
    </div>
  );
}
