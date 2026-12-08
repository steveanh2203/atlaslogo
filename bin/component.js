import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Adapted from the existing AtlasLogo standalone component writer.
function componentName(id) {
  const base = id.split(/[^a-z0-9]+/i).filter(Boolean)
    .map(part => part[0].toUpperCase() + part.slice(1)).join('');
  return `${/^\d/.test(base) ? 'Brand' : ''}${base}Logo`;
}

export function renderComponent({ item, root, framework, typescript }) {
  const name = componentName(item.id);
  const asset = item.logo ?? item.logos.color;
  const bytes = readFileSync(join(root, 'logos', asset.file));
  const mimeType = asset.format === 'svg' ? 'image/svg+xml' : 'image/png';
  const src = `data:${mimeType};base64,${bytes.toString('base64')}`;
  const label = JSON.stringify(item.name).replace(/</g, '\\u003c');
  const language = typescript ? ' lang="ts"' : '';

  if (framework === 'vue') {
    const props = typescript
      ? `const props = withDefaults(defineProps<{ height?: number; alt?: string }>(), { height: 32, alt: ${label} });`
      : `const props = defineProps({ height: { type: Number, default: 32 }, alt: { type: String, default: ${label} } });`;
    return {
      filename: `${name}.vue`,
      code: `<script setup${language}>\nconst SRC = "${src}";\n${props}\n</script>\n\n<template>\n  <img :src="SRC" :alt="props.alt" :height="props.height" style="width: auto; object-fit: contain;" />\n</template>\n`,
    };
  }

  if (framework === 'svelte') {
    const props = typescript ? ': { height?: number; alt?: string }' : '';
    return {
      filename: `${name}.svelte`,
      code: `<script${language}>\n  const SRC = "${src}";\n  const LABEL = ${label};\n  let { height = 32, alt = LABEL }${props} = $props();\n</script>\n\n<img src={SRC} {alt} {height} style="width: auto; object-fit: contain;" />\n`,
    };
  }

  const propsType = typescript
    ? `import type { ImgHTMLAttributes } from 'react';\n\ntype Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'>;\n\n`
    : '';
  const annotation = typescript ? ': Props' : '';
  return {
    filename: `${item.id}.${typescript ? 'tsx' : 'jsx'}`,
    code: `${propsType}const SRC = "${src}";\n\nexport function ${name}({ height = 32, alt = ${label}, style, ...props }${annotation}) {\n  return <img {...props} src={SRC} alt={alt} height={height}\n    style={{ width: 'auto', objectFit: 'contain', ...style }} />;\n}\n`,
  };
}
