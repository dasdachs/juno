import { useTranslation } from 'react-i18next';
import { TextField } from '../ui';

interface NotesFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Optional free-text notes shared by the log forms. */
export function NotesField({ value, onChange }: NotesFieldProps) {
  const { t } = useTranslation();
  return (
    <TextField
      multiline
      rows={3}
      label={t('logging.notes')}
      placeholder={t('logging.notesPlaceholder')}
      value={value}
      onChange={onChange}
    />
  );
}
