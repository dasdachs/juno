import { useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { fileToAvatarDataUrl } from '../../lib/avatarImage';
import { Button, Icon } from '../ui';

interface AvatarFieldProps {
  avatarUrl: string;
  onChange: (avatarUrl: string) => void;
}

/** Picks a picture from this device and hands back an embedded data URL. */
export function AvatarField({ avatarUrl, onChange }: AvatarFieldProps) {
  const { t } = useTranslation();
  const [error, setError] = useState('');

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError('');
    try {
      onChange(await fileToAvatarDataUrl(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.avatar.failed'));
    }
  };

  return (
    <div className="stack tight">
      <div className="avatar-actions">
        <label htmlFor="avatar-file" className="button border file-button">
          <Icon name="add_a_photo" />
          <span>{t('profile.avatar')}</span>
          <input id="avatar-file" type="file" accept="image/*" onChange={handleFile} />
        </label>
        {avatarUrl && (
          <Button variant="text" onClick={() => onChange('')}>
            {t('profile.avatarRemove')}
          </Button>
        )}
      </div>
      {error && <p className="error-text small-text">{error}</p>}
      <p className="supporting">
        {t('profile.avatarHint')}
      </p>
    </div>
  );
}
