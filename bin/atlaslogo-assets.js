#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { componentFileStems, renderComponent } from './component.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const usage = 'Usage: atlaslogo-assets add <id...> [--react|--vue|--svelte] [--ts|--js] [--dir <path>] [--overwrite]';

function projectDefaults(cwd) {
  const manifest = join(cwd, 'package.json');
  const project = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : {};
  const deps = { ...project.dependencies, ...project.devDependencies };
  return {
    framework: deps.svelte ? 'svelte' : deps.vue ? 'vue' : 'react',
    typescript: Boolean(deps.typescript || existsSync(join(cwd, 'tsconfig.json'))),
    directory: deps['@sveltejs/kit'] ? 'src/lib/components/logos' : 'src/components/logos',
  };
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      react: { type: 'boolean' },
      vue: { type: 'boolean' },
      svelte: { type: 'boolean' },
      ts: { type: 'boolean' },
      js: { type: 'boolean' },
      dir: { type: 'string' },
      overwrite: { type: 'boolean' },
    },
  });
  const [command, ...ids] = positionals;
  if (values.help || !command) {
    console.log(usage);
    return;
  }
  if (command !== 'add' || ids.length === 0) throw new Error(usage);
  const choices = ['react', 'vue', 'svelte'].filter(framework => values[framework]);
  if (choices.length > 1 || (values.ts && values.js)) {
    throw new Error('Choose one framework and one output language.');
  }

  const catalog = JSON.parse(readFileSync(join(root, 'data/catalog.json'), 'utf8'));
  const entries = new Map([...catalog.banks, ...catalog.merchants, ...catalog.networks].map(item => [item.id, item]));
  const fileStems = componentFileStems(entries.keys());
  const defaults = projectDefaults(process.cwd());
  const directory = resolve(values.dir ?? defaults.directory);
  const framework = choices[0] ?? defaults.framework;
  const typescript = values.ts || (!values.js && defaults.typescript);
  const outputs = [...new Set(ids)].map(id => {
    const item = entries.get(id);
    if (!item) throw new Error(`Unknown logo ID: ${id}. Find IDs in catalog.json.`);
    return renderComponent({ item, root, framework, typescript, fileStem: fileStems.get(id) });
  });

  mkdirSync(directory, { recursive: true });
  for (const { filename, code } of outputs) {
    const destination = join(directory, filename);
    try {
      writeFileSync(destination, code, { flag: values.overwrite ? 'w' : 'wx' });
      console.log(`Added ${destination}`);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      console.log(`Skipped ${destination} because it already exists.`);
    }
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
