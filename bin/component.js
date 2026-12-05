// Standalone component writer for React, Vue, and Svelte.
// Embeds the SVG or data URI directly into the generated component so zero runtime install is needed.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export function toPascal(id) {
  return String(id)
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join("");
}

export function componentName(item) {
  const base = toPascal(item.id);
  if (item.kind === "category") return `${base}Icon`;
  if (item.kind === "atlas") return `${base}Atlas`;
  return `${base}Logo`;
}

function toDataUri(filePath) {
  const buf = readFileSync(filePath);
  if (filePath.endsWith(".svg")) {
    return `data:image/svg+xml;base64,${buf.toString("base64")}`;
  }
  return `data:image/png;base64,${buf.toString("base64")}`;
}

export function renderComponent({ item, kind, rootDir, framework = "react", typescript = true }) {
  const name = componentName({ ...item, kind });
  const fileRel =
    kind === "bank"
      ? item.logos?.color?.file
      : kind === "atlas"
        ? item.logos?.duotone?.file
        : item.logo?.file;
  const fullPath = join(rootDir, "logos", fileRel);

  if (kind === "category") {
    const rawSvg = readFileSync(fullPath, "utf8").trim();
    const inner = rawSvg.replace(/^<svg[^>]*>/i, "").replace(/<\/svg>\s*$/i, "");

    if (framework === "vue") {
      return {
        filename: `${name}.vue`,
        exportName: name,
        code: `<script setup${typescript ? ' lang="ts"' : ""}>
${typescript ? "interface Props { size?: number; strokeWidth?: number; }\nconst props = withDefaults(defineProps<Props>(), { size: 24, strokeWidth: 1.75 });" : "const props = defineProps({ size: { type: Number, default: 24 }, strokeWidth: { type: Number, default: 1.75 } });"}
</script>

<template>
  <svg xmlns="http://www.w3.org/2000/svg" :width="props.size" :height="props.size" viewBox="0 0 24 24" fill="none" stroke="currentColor" :stroke-width="props.strokeWidth" stroke-linecap="round" stroke-linejoin="round" aria-label="${item.name}">
    ${inner}
  </svg>
</template>
`,
      };
    }

    if (framework === "svelte") {
      return {
        filename: `${name}.svelte`,
        exportName: name,
        code: `<script${typescript ? ' lang="ts"' : ""}>
  let { size = 24, strokeWidth = 1.75, ...rest } = $props();
</script>

<svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={strokeWidth} stroke-linecap="round" stroke-linejoin="round" aria-label="${item.name}" {...rest}>
  ${inner}
</svg>
`,
      };
    }

    const jsxInner = inner
      .replace(/stroke-width=/g, "strokeWidth=")
      .replace(/stroke-linecap=/g, "strokeLinecap=")
      .replace(/stroke-linejoin=/g, "strokeLinejoin=");

    return {
      filename: `${item.id}-icon.${typescript ? "tsx" : "jsx"}`,
      exportName: name,
      code: `${typescript ? 'import type { SVGProps } from "react";\n\nexport interface IconProps extends SVGProps<SVGSVGElement> {\n  size?: number;\n  strokeWidth?: number;\n}\n\nexport function ' + name + '({ size = 24, strokeWidth = 1.75, ...props }: IconProps) {' : "export function " + name + "({ size = 24, strokeWidth = 1.75, ...props }) {"}
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-label="${item.name}"
      {...props}
    >
      ${jsxInner}
    </svg>
  );
}
`,
    };
  }

  // Banks, Merchants, Networks -> embed data URI cleanly
  const dataUri = toDataUri(fullPath);
  const monoUri =
    kind === "bank" && item.logos?.mono?.file
      ? toDataUri(join(rootDir, "logos", item.logos.mono.file))
      : null;

  if (framework === "vue") {
    return {
      filename: `${name}.vue`,
      exportName: name,
      code: `<script setup${typescript ? ' lang="ts"' : ""}>
const SRC = "${dataUri}";
${typescript ? "interface Props { size?: number; height?: number; }\nconst props = withDefaults(defineProps<Props>(), { size: 40, height: 28 });" : "const props = defineProps({ size: { type: Number, default: 40 }, height: { type: Number, default: 28 } });"}
</script>

<template>
  <img :src="SRC" alt="${item.name}" ${kind === "merchant" ? ':width="props.size" :height="props.size" style="border-radius: 10px; object-fit: cover;"' : ':height="props.height" style="width: auto;"'} />
</template>
`,
    };
  }

  if (framework === "svelte") {
    return {
      filename: `${name}.svelte`,
      exportName: name,
      code: `<script${typescript ? ' lang="ts"' : ""}>
  const SRC = "${dataUri}";
  let { size = 40, height = 28, ...rest } = $props();
</script>

<img src={SRC} alt="${item.name}" ${kind === "merchant" ? 'width={size} height={size} style="border-radius: 10px; object-fit: cover;"' : 'height={height} style="width: auto;"'} {...rest} />
`,
    };
  }

  const ext = typescript ? "tsx" : "jsx";
  if (kind === "merchant") {
    return {
      filename: `${item.id}.${ext}`,
      exportName: name,
      code: `${typescript ? 'import type { ImgHTMLAttributes } from "react";\n\n' : ""}const SRC = "${dataUri}";

${typescript ? `export interface ${name}Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {\n  size?: number;\n  radius?: number;\n}\n\nexport function ${name}({ size = 40, radius = 10, alt = "${item.name}", style, ...props }: ${name}Props) {` : `export function ${name}({ size = 40, radius = 10, alt = "${item.name}", style, ...props }) {`}
  return (
    <img
      src={SRC}
      alt={alt}
      width={size}
      height={size}
      style={{ width: size, height: size, borderRadius: radius, objectFit: "cover", display: "inline-block", ...style }}
      {...props}
    />
  );
}
`,
    };
  }

  return {
    filename: `${item.id}.${ext}`,
    exportName: name,
    code: `${typescript ? 'import type { ImgHTMLAttributes } from "react";\n\n' : ""}const COLOR_SRC = "${dataUri}";
${monoUri ? `const MONO_SRC = "${monoUri}";\n` : ""}
${typescript ? `export interface ${name}Props extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {\n  height?: number;\n  variant?: "color" | "mono";\n}\n\nexport function ${name}({ height = 28, variant = "color", alt = "${item.name}", style, ...props }: ${name}Props) {` : `export function ${name}({ height = 28, variant = "color", alt = "${item.name}", style, ...props }) {`}
  const src = ${monoUri ? 'variant === "mono" ? MONO_SRC : COLOR_SRC' : "COLOR_SRC"};
  return (
    <img
      src={src}
      alt={alt}
      height={height}
      style={{ height, width: "auto", display: "inline-block", ...style }}
      {...props}
    />
  );
}
`,
  };
}
