import { expect, test } from '@playwright/test';
import { challengeClaim, researchFor, type ChallengeResearch } from '../src/lib/evidence-challenge';
import type { ExtractedClaim } from '../src/lib/claim-extraction';
import type { EvidenceArtifact } from '../src/lib/confidence-scoring';

const claim = (overrides: Partial<ExtractedClaim> = {}): ExtractedClaim => ({
  claimId: '9-99-c1',
  text: 'The national cyber-fraud helpline number is 1930.',
  kind: 'factual',
  risk: 'high',
  requiresStateEvidence: false,
  sourceCandidates: ['https://example.org/helpline'],
  ...overrides,
});

const art = (overrides: Partial<EvidenceArtifact> = {}): EvidenceArtifact => ({
  claimId: '9-99-c1',
  sourceId: 'https://example.org/helpline',
  sourceUrl: 'https://example.org/helpline',
  canonicalUrl: 'https://example.org/helpline',
  publisher: 'Example',
  issuingAuthority: 'Example authority',
  jurisdiction: 'IN',
  docType: 'web-page',
  retrievedAt: '2026-12-01T00:00:00.000Z',
  retrievalStatus: 'http-200',
  locator: 'Section 1: helpline list',
  passage: 'The national cyber-fraud helpline number is 1930 and works in every state.',
  contentHash: 'sha256:abc',
  relationship: 'supports',
  retrievalMethod: 'http-fetch',
  freshness: 'current',
  verificationStatus: 'spot-checked',
  ...overrides,
});

test.describe('adversarial challenge (synthetic fixtures)', () => {
  test('no artifact means NOT_RUN, never a silent pass', () => {
    const record = challengeClaim(claim(), [], '2026-12-01T00:00:00.000Z');
    expect(record.outcome).toBe('NOT_RUN');
    expect(record.issues.length).toBeGreaterThan(0);
  });

  test('a contradicting artifact contradicts the claim', () => {
    const record = challengeClaim(
      claim(),
      [art({ relationship: 'contradicts', passage: 'The helpline 1930 was discontinued in 2024.' })],
      '2026-12-01T00:00:00.000Z',
    );
    expect(record.outcome).toBe('CONTRADICTED');
  });

  test('a fully verified claim with no open issue passes', () => {
    const record = challengeClaim(claim({ risk: 'low' }), [art()], '2026-12-01T00:00:00.000Z');
    expect(record.outcome).toBe('PASSED');
    expect(record.issues).toEqual([]);
  });

  test('a verified but unchecked claim qualifies instead of passing', () => {
    const record = challengeClaim(
      claim({ risk: 'low' }),
      [art({ freshness: 'unknown', verificationStatus: 'unverified' })],
      '2026-12-01T00:00:00.000Z',
    );
    expect(record.outcome).toBe('QUALIFIED');
  });

  test('a high-stakes claim on foreign hosts alone is flagged', () => {
    const record = challengeClaim(
      claim(),
      [art({ canonicalUrl: 'https://example.com/page', freshness: 'current', verificationStatus: 'spot-checked' })],
      '2026-12-01T00:00:00.000Z',
    );
    expect(record.outcome).toBe('QUALIFIED');
    expect(record.issues.join(' ')).toContain('India-specific authority');
  });

  test('independent research contradicting the claim decides CONTRADICTED', () => {
    const research: ChallengeResearch[] = [{
      claimId: '9-99-c1',
      researcher: 'test',
      searchedAt: '2026-12-01',
      queries: ['helpline number'],
      sources: [{ url: 'https://example.org/official', passage: 'The number is 14416.', locator: 's1', retrievedAt: '2026-12-01' }],
      findings: 'Official source gives a different number.',
      amendmentsChecked: true,
      contradictsClaim: true,
      qualifiesClaim: true,
    }];
    const record = challengeClaim(claim(), [], '2026-12-01T00:00:00.000Z', researchFor('9-99-c1', research));
    expect(record.outcome).toBe('CONTRADICTED');
    expect(record.sources).toContain('https://example.org/official');
  });

  test('research lookup misses return undefined', () => {
    expect(researchFor('missing', [])).toBe(undefined);
  });
});
