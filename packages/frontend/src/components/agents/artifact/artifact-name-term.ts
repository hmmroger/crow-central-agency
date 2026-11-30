/** Canonical composition, so a name stored or typed as composed or decomposed characters compares equal */
const NAME_NORMALIZATION_FORM = "NFC";

/**
 * The form an artifact name filter term, and the filename it is matched against, are compared in:
 * trimmed, lowercased, then Unicode-normalized, since lowercasing can itself produce decomposed characters.
 */
export function normalizeArtifactNameTerm(text: string): string {
  return text.trim().toLowerCase().normalize(NAME_NORMALIZATION_FORM);
}
