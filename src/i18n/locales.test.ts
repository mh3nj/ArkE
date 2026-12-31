import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenKeys(v as Record<string, unknown>, next));
    } else {
      out[next] = String(v);
    }
  }
  return out;
}

test('All 9 locales have matching keys and placeholders', () => {
  const localesDir = path.resolve(process.cwd(), 'src/i18n/locales');
  const expected = ['en', 'fa', 'de', 'ar', 'tr', 'ja', 'ko', 'zh', 'hi'];
  const en = flattenKeys(JSON.parse(fs.readFileSync(path.join(localesDir, 'en.json'), 'utf8')));

  for (const code of expected) {
    const filePath = path.join(localesDir, `${code}.json`);
    assert.ok(fs.existsSync(filePath), `Missing locale ${code}.json`);
    const flat = flattenKeys(JSON.parse(fs.readFileSync(filePath, 'utf8')));
    for (const [k, val] of Object.entries(en)) {
      assert.ok(k in flat, `${code}.json missing key ${k}`);
      const enVars = (val.match(/\{\{[^}]+\}\}/g) || []).sort().join(',');
      const lVars = (flat[k].match(/\{\{[^}]+\}\}/g) || []).sort().join(',');
      assert.equal(lVars, enVars, `${code}.json placeholder mismatch at ${k}`);
    }
  }
});
