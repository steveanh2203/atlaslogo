import { defineComponent, h, inject } from "vue";
import { getBank, getCategory, getMerchant, getNetwork, logoUrl } from "./index.js";

const BASE_URL_KEY = Symbol("atlaslogo-base-url");

export const atlaslogoPlugin = {
  install(app, options = {}) {
    app.provide(BASE_URL_KEY, options.baseUrl || "/logos");
  },
};

export const MerchantTile = defineComponent({
  name: "MerchantTile",
  props: {
    merchant: { type: [String, Object], required: true },
    size: { type: Number, default: 40 },
    radius: { type: Number, default: 10 },
    src: { type: String, default: undefined },
  },
  setup(props) {
    const baseUrl = inject(BASE_URL_KEY, "/logos");
    return () => {
      const entry = typeof props.merchant === "string" ? getMerchant(props.merchant) : props.merchant;
      const url = props.src || logoUrl(entry, baseUrl);
      return h("img", {
        src: url,
        alt: entry?.name || String(props.merchant),
        width: props.size,
        height: props.size,
        style: { width: `${props.size}px`, height: `${props.size}px`, borderRadius: `${props.radius}px` },
      });
    };
  },
});

export const BankLogo = defineComponent({
  name: "BankLogo",
  props: {
    bank: { type: [String, Object], required: true },
    height: { type: Number, default: 28 },
    variant: { type: String, default: "color" },
    src: { type: String, default: undefined },
  },
  setup(props) {
    const baseUrl = inject(BASE_URL_KEY, "/logos");
    return () => {
      const entry = typeof props.bank === "string" ? getBank(props.bank) : props.bank;
      const url = props.src || logoUrl(entry, baseUrl, props.variant);
      return h("img", {
        src: url,
        alt: entry?.name || String(props.bank),
        height: props.height,
        style: { height: `${props.height}px`, width: "auto" },
      });
    };
  },
});

export const NetworkBadge = defineComponent({
  name: "NetworkBadge",
  props: {
    network: { type: [String, Object], required: true },
    height: { type: Number, default: 28 },
    src: { type: String, default: undefined },
  },
  setup(props) {
    const baseUrl = inject(BASE_URL_KEY, "/logos");
    return () => {
      const entry = typeof props.network === "string" ? getNetwork(props.network) : props.network;
      const url = props.src || logoUrl(entry, baseUrl);
      return h("img", { src: url, alt: entry?.name || String(props.network), height: props.height });
    };
  },
});

export const CategoryIcon = defineComponent({
  name: "CategoryIcon",
  props: {
    category: { type: [String, Object], required: true },
    size: { type: Number, default: 20 },
    color: { type: String, default: "currentColor" },
    src: { type: String, default: undefined },
  },
  setup(props) {
    const baseUrl = inject(BASE_URL_KEY, "/logos");
    return () => {
      const entry = typeof props.category === "string" ? getCategory(props.category) : props.category;
      const url = props.src || logoUrl(entry, baseUrl);
      return h("span", {
        role: "img",
        "aria-label": entry?.name || String(props.category),
        style: {
          display: "inline-block",
          width: `${props.size}px`,
          height: `${props.size}px`,
          backgroundColor: props.color,
          maskImage: url ? `url(${url})` : undefined,
          WebkitMaskImage: url ? `url(${url})` : undefined,
          maskSize: "contain",
          WebkitMaskSize: "contain",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
        },
      });
    };
  },
});
