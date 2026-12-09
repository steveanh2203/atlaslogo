import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const cli = fileURLToPath(new URL('../bin/atlaslogo-assets.js', import.meta.url));
const logoIds = ['digitalocean', 'digital-ocean'];
for (const framework of ['vue', 'svelte']) {
  test(`${framework}: independently added IDs have portable, stable filenames`, t => {
    const cwd = mkdtempSync(join(tmpdir(), 'atlaslogo-filenames-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const out = join(cwd, 'components');
    const add = (...args) => execFileSync(process.execPath, [cli, 'add', ...args, '--' + framework, '--dir', out], { cwd, encoding: 'utf8' });
    add('openai', logoIds[0]);
    add(logoIds[1]);
    const files = readdirSync(out).sort();
    assert.ok(files.includes('OpenaiLogo.' + framework), 'ordinary filenames stay unchanged');
    assert.equal(new Set(files.map(file => file.toLowerCase())).size, 3, 'each requested ID gets its own file even on case-insensitive systems');
    const contents = files.map(file => readFileSync(join(out, file), 'utf8'));
    const catalog = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url), 'utf8'));
    for (const id of logoIds) {
      const item = catalog.merchants.find(item => item.id === id);
      assert.ok(contents.some(code => code.includes(JSON.stringify(item.name))), id);
    }
    assert.doesNotMatch(add(...logoIds.toReversed()), /Added /);
    add(...logoIds.toReversed(), '--overwrite');
    assert.deepEqual(readdirSync(out).sort(), files);
    assert.deepEqual(files.map(file => readFileSync(join(out, file), 'utf8')), contents);
  });
}
