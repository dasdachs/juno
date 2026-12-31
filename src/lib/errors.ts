import { t } from 'i18next';

// Conflicts the user can resolve. Their messages are meant to be shown.

export class PeriodDayConflict extends Error {
  constructor() {
    super(t('errors.periodDayConflict'));
  }
}

/** The chosen date cannot be used for this period start. */
export class PeriodStartConflict extends Error {}

/** The device has a passkey store, but it cannot give Juno a secret. */
export class BiometricsUnsupported extends Error {
  constructor() {
    super(t('errors.biometricsUnsupported'));
  }
}
