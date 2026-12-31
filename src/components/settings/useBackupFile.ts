import { useState } from 'react';
import { t } from 'i18next';
import type { ExportManifest } from '../../lib/exportImport';
import { useServices } from '../../services/ServicesContext';

/** The chosen backup file, its raw content and its parsed manifest. */
export function useBackupFile(setError: (message: string) => void) {
  const { backup } = useServices();
  const [file, setFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);
  const [manifest, setManifest] = useState<ExportManifest | null>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setError('');
    setManifest(null);

    try {
      const content = await selectedFile.text();
      setFileContent(content);
      const parsedManifest = backup.readManifest(content);
      setManifest(parsedManifest);
    } catch {
      setError(t('data.backup.invalid'));
      setFile(null);
      setFileContent(null);
    }
  };

  return { file, setFile, fileContent, setFileContent, manifest, setManifest, handleFileSelect };
}
