import fs from 'node:fs';
import path from 'node:path';
import { validateAudioManifest } from '../src/lib/audio-manifest';

const audioPath = path.resolve('data/india-audio.json');
const raw = JSON.parse(fs.readFileSync(audioPath, 'utf8'));
const errors = validateAudioManifest(raw);

if (errors.length > 0) {
  console.error('Audio manifest verification failed:');
  for (const err of errors) console.error(' - ' + err);
  process.exit(1);
}

const count = Array.isArray(raw.tracks) ? raw.tracks.length : 0;
console.log(`Audio manifest gate passed for ${count} approved audio track(s).`);
