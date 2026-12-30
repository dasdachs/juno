export interface Release {
  /** As shown under Settings > About, such as "Version 1.2.3". */
  label: string;
  /** Titles of the changes in this version. Empty outside release builds. */
  notes: string[];
  /** Made up for local development: shown on every load and never remembered. */
  isExample?: boolean;
}

const EXAMPLE: Release = {
  label: 'Version 1.2.0 (example)',
  notes: [
    'Add feedback and source code links',
    'Stay unlocked in the installed app',
    'Wrap long notes and align edit icons in entry rows',
    'Keep profile fields and labels inside their cards',
    'Open the calendar faster',
  ],
  isExample: true,
};

export const CURRENT_RELEASE: Release = import.meta.env.MODE === 'development'
  ? EXAMPLE
  : { label: __JUNO_BUILD_LABEL__, notes: __JUNO_RELEASE_NOTES__ };
