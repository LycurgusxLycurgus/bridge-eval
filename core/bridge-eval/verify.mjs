import fs from 'node:fs';
import crypto from 'node:crypto';

// The maintainer owns the manifest. Trial accounts only need read access.
const manifest = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (manifest.hold || !manifest.requires?.length) throw Error('Held or incomplete kit. Ask the maintainer to refresh it.');
// Git ref and clean-tree requirements were checked by the maintainer at generation.
const files = manifest.requires.filter(e => !e.ref && !e.clean);
for (const entry of files) {
  if (!entry.ok || !entry.path || !entry.sha256) throw Error('Missing approved snapshot: ' + entry.label);
  const actual = crypto.createHash('sha256').update(fs.readFileSync(entry.path)).digest('hex');
  if (actual !== entry.sha256) throw Error('Target changed since maintainer verification: ' + entry.label);
}
console.log('Verified ' + files.length + ' target files. Proceed to project setup.');
