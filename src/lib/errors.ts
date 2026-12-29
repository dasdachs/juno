// Conflicts the user can resolve. Their messages are meant to be shown.

export class PeriodDayConflict extends Error {
  constructor() {
    super('A period is already logged on one of these days. Edit that entry or choose different dates.');
  }
}

/** The chosen date cannot be used for this period start. */
export class PeriodStartConflict extends Error {}

/** The device has a passkey store, but it cannot give Juno a secret. */
export class BiometricsUnsupported extends Error {
  constructor() {
    super('This device or browser cannot unlock Juno this way. Keep using your password.');
  }
}
