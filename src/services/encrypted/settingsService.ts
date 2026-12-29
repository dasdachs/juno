import { getSettings, updateSettings } from '../../vault';
import type { SettingsService } from '../types';

export const settingsService: SettingsService = {
  get: getSettings,
  update: updateSettings,
};
