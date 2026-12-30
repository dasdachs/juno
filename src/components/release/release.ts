export interface Release {
  /** As shown under Settings > About, such as "Version 1.2.3". */
  label: string;
  /** Titles of the changes in this version. Empty outside release builds. */
  notes: string[];
}

export const CURRENT_RELEASE: Release = { label: __JUNO_BUILD_LABEL__, notes: __JUNO_RELEASE_NOTES__ };
