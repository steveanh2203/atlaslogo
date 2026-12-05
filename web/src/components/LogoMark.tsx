import type { CSSProperties } from "react";
import { logoSrc, type UnifiedItem } from "../lib/catalog";

interface Props {
  item: UnifiedItem;
  file?: string;
  className?: string;
  /** Colour for stroke-only category icons; other assets keep their own colours. */
  tint?: string;
}

export function LogoMark({ item, file = item.logoFile, className = "h-10 w-10", tint }: Props) {
  if (item.kind === "category") {
    const url = `url(${logoSrc(file)})`;
    const style: CSSProperties = { color: tint ?? item.primaryColor, WebkitMaskImage: url, maskImage: url };
    return <span role="img" aria-label={item.name} className={`ma-mask ${className}`} style={style} />;
  }
  return <img src={logoSrc(file)} alt={item.name} className={`object-contain ${className}`} loading="lazy" draggable />;
}
