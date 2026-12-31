import { useTranslation } from 'react-i18next';
import { Avatar } from '../common';
import { Card, TextField } from '../ui';
import { AvatarField } from './AvatarField';
import type { ProfileFormValues, SetProfileField } from './useProfileForm';

interface ProfileCardProps {
  values: ProfileFormValues;
  setField: SetProfileField;
}

export function PersonalInfoCard({ values, setField }: ProfileCardProps) {
  const { t } = useTranslation();
  return (
    <Card variant="outlined" className="stack">
      <h2 className="card-title">{t('profile.personalInformation')}</h2>

      <div className="profile-identity">
        <Avatar avatarUrl={values.avatarUrl || undefined} name={values.name || undefined} size="lg" />
        <TextField
          label={t('profile.displayName')}
          type="text"
          value={values.name}
          onChange={(v) => setField('name', v)}
          placeholder={t('profile.displayNamePlaceholder')}
        />
      </div>

      <AvatarField avatarUrl={values.avatarUrl} onChange={(v) => setField('avatarUrl', v)} />

      <TextField
        label={t('profile.birthYear')}
        type="number"
        value={values.birthYear}
        onChange={(v) => setField('birthYear', v)}
        placeholder={t('profile.birthYearPlaceholder')}
        min="1900"
        max={new Date().getFullYear()}
        helper={t('profile.birthYearHint')}
      />

      <div className="field-grid">
        <TextField
          label={t('profile.height')}
          type="number"
          value={values.height}
          onChange={(v) => setField('height', v)}
          placeholder={t('profile.heightPlaceholder')}
        />
        <TextField
          label={t('profile.weight')}
          type="number"
          value={values.weight}
          onChange={(v) => setField('weight', v)}
          placeholder={t('profile.weightPlaceholder')}
        />
      </div>
    </Card>
  );
}
