// Conflicts the user can resolve. Their messages are meant to be shown.

export class PeriodDayConflict extends Error {
  constructor() {
    super('A period is already logged on one of these days. Edit that entry or choose different dates.');
  }
}

/** The chosen date cannot be used for this period start. */
export class PeriodStartConflict extends Error {}
