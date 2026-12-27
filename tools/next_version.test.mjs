// Run: node --test tools/next_version.test.mjs
// The release script's version rule (owner, 2026-12-02): every number runs 0 to 9, so 1.1.9 is followed by 1.2.0 and
// 1.9.9 by 2.0.0. The script takes the next version from tools/next_version.sh; this test runs that same function.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Forward slashes work for Git Bash on Windows and for Linux alike.
const script = fileURLToPath(new URL('./next_version.sh', import.meta.url)).split('\\').join('/');
const next = (v) => {
  const r = spawnSync('bash', ['-c', `source "${script}" && next_version "$1"`, '_', v], { encoding: 'utf8' });
  return { out: r.stdout.trim(), code: r.status };
};

test('the last number counts to 9, then the middle number moves on', () => {
  for (const [from, to] of [
    ['1.1.8', '1.1.9'],
    ['1.1.9', '1.2.0'],
    ['1.2.9', '1.3.0'],
    ['1.0.0', '1.0.1'],
    ['0.0.9', '0.1.0'],
  ]) {
    assert.deepEqual(next(from), { out: to, code: 0 }, `${from} -> ${to}`);
  }
});

test('after x.9.9 the first number moves on: 1.9.9 -> 2.0.0, 9.9.9 -> 10.0.0', () => {
  assert.deepEqual(next('1.9.8'), { out: '1.9.9', code: 0 });
  assert.deepEqual(next('1.9.9'), { out: '2.0.0', code: 0 });
  assert.deepEqual(next('9.9.9'), { out: '10.0.0', code: 0 });
});

test('a number already past 9 only rolls on its own 9: 1.10.2 -> 1.10.3, 1.10.9 -> 1.11.0; leading zeros are read as decimal', () => {
  assert.equal(next('1.10.2').out, '1.10.3');
  assert.equal(next('1.10.9').out, '1.11.0');
  assert.equal(next('1.08.09').out, '1.9.0');
});

test('anything that is not X.Y.Z is refused', () => {
  for (const bad of ['', '1.1', '1.1.x', 'v1.1.8', '1.1.8+23', '1..8']) {
    assert.notEqual(next(bad).code, 0, `"${bad}" should fail`);
  }
});

test('the release script uses it, and no longer adds one to the last number by hand', () => {
  const release = readFileSync(new URL('./release_android.sh', import.meta.url), 'utf8');
  assert.match(release, /source "\$\(dirname "\$0"\)\/next_version\.sh"/);
  assert.match(release, /VERSION=\$\(next_version "\$VERSION"\)/);
  assert.doesNotMatch(release, /\+ 1 \)\)"/, 'the old patch-only bump is gone');
});
