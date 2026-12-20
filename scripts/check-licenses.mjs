import { readFile } from 'node:fs/promises';

const DISALLOWED = /^(GPL|AGPL|SSPL|Commons Clause|UNLICENSED)/i;
const REVIEW = /\bLGPL\b/i;
const lock = JSON.parse(await readFile(new URL('../package-lock.json', import.meta.url), 'utf8'));

const offenders = [];
const review = [];
for (const [name, meta] of Object.entries(lock.packages ?? {})) {
  if (!name) continue;
  const license = typeof meta.license === 'string' ? meta.license : '';
  if (DISALLOWED.test(license) || !license) offenders.push(`${name}: ${license || 'missing'}`);
  else if (REVIEW.test(license)) review.push(`${name}: ${license}`);
}

if (review.length > 0) {
  console.warn('Licenses to review (weak copyleft):\n' + review.join('\n'));
}

if (offenders.length > 0) {
  console.error('Disallowed licenses found:\n' + offenders.join('\n'));
  process.exit(1);
}

console.log('License check passed.');
