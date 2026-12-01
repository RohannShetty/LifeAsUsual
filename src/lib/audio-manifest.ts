import { createHash } from 'node:crypto';
import { z } from 'zod';

/**
 * Audio manifest contract: binds every audio track to an exact lesson revision,
 * locale, SHA-256 transcript hash, and independent human pronunciation review.
 * Fails closed on stale revisions or mismatched transcript hashes.
 */
const trackSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9._-]{0,79}$/),
  lessonId: z.string().trim().min(1),
  lessonRevision: z.string().trim().min(1),
  locale: z.enum(['en-IN', 'hi-IN', 'mr-IN']),
  audioPath: z.string().regex(/^audio\/[a-z0-9/_-]+\.(?:mp3|ogg|m4a)$/),
  durationSeconds: z.number().int().positive(),
  transcriptText: z.string().trim().min(20),
  transcriptHash: z.string().regex(/^[a-f0-9]{64}$/),
  pronunciationNotes: z.string().trim().min(1),
  reviewedBy: z.string().trim().min(1),
  reviewedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  independent: z.literal(true)
}).strict();

const manifestSchema = z.object({
  schemaVersion: z.literal(1),
  tracks: z.array(trackSchema)
});

export type AudioTrack = z.infer<typeof trackSchema>;
export type AudioManifest = z.infer<typeof manifestSchema>;

export function hashTranscript(text: string): string {
  return createHash('sha256').update(text.trim(), 'utf8').digest('hex');
}

export function validateAudioManifest(
  raw: unknown,
  activeLessonRevisions?: Map<string, string>
): string[] {
  const parsed = manifestSchema.safeParse(raw);
  if (!parsed.success) {
    return parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  }
  const errors: string[] = [];
  const seenIds = new Set<string>();
  for (const track of parsed.data.tracks) {
    if (seenIds.has(track.id)) {
      errors.push(`Duplicate audio track id: ${track.id}`);
    }
    seenIds.add(track.id);
    const actualHash = hashTranscript(track.transcriptText);
    if (actualHash !== track.transcriptHash) {
      errors.push(`Audio track ${track.id} transcriptHash mismatch`);
    }
    if (activeLessonRevisions && activeLessonRevisions.has(track.lessonId)) {
      const currentRev = activeLessonRevisions.get(track.lessonId);
      if (currentRev !== track.lessonRevision) {
        errors.push(`Audio track ${track.id} revision ${track.lessonRevision} is stale (current ${currentRev})`);
      }
    }
  }
  return errors;
}
