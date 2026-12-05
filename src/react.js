import React, { createContext, useContext, useState } from "react";
import { getBank, getCategory, getMerchant, getNetwork, logoUrl } from "./index.js";

const LogoContext = createContext({ baseUrl: "/logos" });

export function AtlasLogoProvider({ baseUrl = "/logos", children }) {
  return React.createElement(LogoContext.Provider, { value: { baseUrl } }, children);
}

export function MerchantTile({ merchant, size = 40, radius = 10, src, alt, style, ...rest }) {
  const { baseUrl } = useContext(LogoContext);
  const [failed, setFailed] = useState(false);
  const entry = typeof merchant === "string" ? getMerchant(merchant) : merchant;
  const resolvedSrc = src || logoUrl(entry, baseUrl);
  const label = alt ?? entry?.name ?? String(merchant ?? "");

  if (!resolvedSrc || failed) {
    return React.createElement(
      "span",
      {
        role: "img",
        "aria-label": label,
        style: {
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: size,
          height: size,
          borderRadius: radius,
          background: entry?.background || "#1E293B",
          color: entry?.foreground || "#FFFFFF",
          fontWeight: 700,
          fontSize: Math.max(10, Math.round(size * 0.3)),
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          ...style,
        },
        ...rest,
      },
      entry?.mark || label.slice(0, 3).toUpperCase()
    );
  }

  return React.createElement("img", {
    src: resolvedSrc,
    alt: label,
    width: size,
    height: size,
    onError: () => setFailed(true),
    style: { width: size, height: size, borderRadius: radius, objectFit: "cover", display: "inline-block", ...style },
    ...rest,
  });
}

export function BankLogo({ bank, height = 28, variant = "color", src, alt, style, ...rest }) {
  const { baseUrl } = useContext(LogoContext);
  const [failed, setFailed] = useState(false);
  const entry = typeof bank === "string" ? getBank(bank) : bank;
  const resolvedSrc = src || logoUrl(entry, baseUrl, variant);
  const label = alt ?? entry?.name ?? String(bank ?? "");

  if (!resolvedSrc || failed) {
    return React.createElement(
      "span",
      { style: { fontWeight: 700, fontSize: Math.round(height * 0.6), color: entry?.color || "currentColor", ...style }, ...rest },
      label
    );
  }

  return React.createElement("img", {
    src: resolvedSrc,
    alt: label,
    height,
    onError: () => setFailed(true),
    style: { height, width: "auto", display: "inline-block", ...style },
    ...rest,
  });
}

export function NetworkBadge({ network, height = 28, src, alt, style, ...rest }) {
  const { baseUrl } = useContext(LogoContext);
  const entry = typeof network === "string" ? getNetwork(network) : network;
  const resolvedSrc = src || logoUrl(entry, baseUrl);
  const label = alt ?? entry?.name ?? String(network ?? "");
  return React.createElement("img", {
    src: resolvedSrc,
    alt: label,
    height,
    style: { height, width: "auto", display: "inline-block", ...style },
    ...rest,
  });
}

export function CategoryIcon({ category, size = 20, color = "currentColor", src, style, ...rest }) {
  const { baseUrl } = useContext(LogoContext);
  const entry = typeof category === "string" ? getCategory(category) : category;
  const resolvedSrc = src || logoUrl(entry, baseUrl);
  return React.createElement("span", {
    role: "img",
    "aria-label": entry?.name || String(category || ""),
    style: {
      display: "inline-block",
      width: size,
      height: size,
      backgroundColor: color,
      WebkitMaskImage: resolvedSrc ? `url(${resolvedSrc})` : undefined,
      maskImage: resolvedSrc ? `url(${resolvedSrc})` : undefined,
      WebkitMaskRepeat: "no-repeat",
      maskRepeat: "no-repeat",
      WebkitMaskSize: "contain",
      maskSize: "contain",
      ...style,
    },
    ...rest,
  });
}
