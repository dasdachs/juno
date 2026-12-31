import zxcvbn from 'zxcvbn';
import { useTranslation } from 'react-i18next';
import { MIN_PASSWORD_SCORE } from '../../lib/passwordPolicy';
import { describePasswordWarning } from '../../lib/passwordWarning';

/** zxcvbn score for a backup password as a bar, a label and an optional warning. */
export function PasswordStrengthMeter({ password }: { password: string }) {
  const { t } = useTranslation();
  const passwordStrength = password ? zxcvbn(password) : null;

  if (!password || !passwordStrength) return null;

  const strength = t(`password.strength.${passwordStrength.score}`);

  return (
    <div className="stack tight">
      <div className="row">
        <div className="max strength-track">
          <div
            className="strength-bar"
            data-score={passwordStrength.score}
            style={{
              width: `${((passwordStrength.score + 1) / 5) * 100}%`,
            }}
          />
        </div>
        <span className="small-text muted">
          {passwordStrength.score < MIN_PASSWORD_SCORE ? t('password.tooWeak', { strength }) : strength}
        </span>
      </div>
      {passwordStrength.feedback.warning && (
        <p className="small-text tertiary-text">{describePasswordWarning(passwordStrength.feedback.warning, t)}</p>
      )}
    </div>
  );
}
