// WebAuthn Level 3 parts that TypeScript 5.6's DOM types do not have yet.

interface PrfValues {
  first: BufferSource;
}

interface AuthenticationExtensionsClientInputs {
  prf?: { eval?: PrfValues };
}

interface AuthenticationExtensionsClientOutputs {
  prf?: { enabled?: boolean; results?: Partial<PrfValues> };
}
