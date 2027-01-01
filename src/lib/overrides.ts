import data from '../../data/india-overrides.json' with { type: 'json' };

export type OverrideReviewStatus = 'unverified' | 'ai-reviewed-draft' | 'human-reviewed' | 'withdrawn';

interface OverrideTarget {
  targetId: string;
  anchor: string | null;
  number: number | null;
}

interface Review {
  reviewStatus: OverrideReviewStatus;
  approval?: { signer: string; commit: string; contentHash: string; signature: string };
}

export interface LanguageOverride extends OverrideTarget, Review {
  locale: string;
  copy: string;
}

export interface CityStateOverride extends OverrideTarget, Review {
  state: string;
  city: string | null;
  notes: string;
}

export interface InformationFlowItem extends Review {
  id: string;
  title: string;
  copy: string;
}

export interface IndiaOverrides {
  schemaVersion: 1;
  language: LanguageOverride[];
  cityState: CityStateOverride[];
  informationFlow: InformationFlowItem[];
}

/** Editorial data. Reader routes must apply their publication gates to override copy. */
export const indiaOverrides = data as IndiaOverrides;

export function findLanguageOverride(targetId: string, locale: string) {
  return indiaOverrides.language.find((row) =>
    row.targetId === targetId && row.locale === locale && row.reviewStatus === 'human-reviewed');
}

export function findCityStateOverride(targetId: string, state: string, city?: string) {
  const matches = indiaOverrides.cityState.filter((row) =>
    row.targetId === targetId && row.state === state && row.reviewStatus === 'human-reviewed');
  return matches.find((row) => row.city === city) ?? matches.find((row) => row.city === null);
}

export function publishedLanguageOverridesFor(targetId: string) {
  return indiaOverrides.language.filter((row) =>
    row.targetId === targetId && row.reviewStatus === 'human-reviewed');
}

export function publishedCityStateOverridesFor(targetId: string) {
  return indiaOverrides.cityState.filter((row) =>
    row.targetId === targetId && row.reviewStatus === 'human-reviewed');
}

export function publishedCitiesByState(): Record<string, string[]> {
  const byState = new Map<string, Set<string>>();
  for (const row of indiaOverrides.cityState) {
    if (row.reviewStatus !== 'human-reviewed' || !row.city) continue;
    let cities = byState.get(row.state);
    if (!cities) {
      cities = new Set<string>();
      byState.set(row.state, cities);
    }
    cities.add(row.city);
  }
  const result: Record<string, string[]> = {};
  for (const [state, cities] of byState) {
    result[state] = [...cities].sort((a, b) => a.localeCompare(b));
  }
  return result;
}

export function publishedInformationFlow() {
  return indiaOverrides.informationFlow.filter((row) => row.reviewStatus === 'human-reviewed');
}
