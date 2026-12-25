import {slug,title} from "./kemei.js";
// Add another slug here to opt in. Omit price and shipping to use store defaults.
export const offers = {
  "kemei-6331-3in1-trimmer": {
    id: "6932c4578b6010b246f61e2c",
    title, price: 2299, shipping: 249, video: ""
  }
};

export function offerFor(product) {
  if (product?.slug === slug) return offers[slug];
  if (!product || product.variants?.length || product.volumeTierEnabled) return null;
  if (Object.hasOwn(offers, product.slug)) return offers[product.slug];
  return product.landingEnabled ? { benefits: ["Cash on delivery"] } : null;
}

export function cartOffer(item) {
  const id = item.productId || item.product?._id || item._id;
  return Object.values(offers).find(o => o.id && o.id === id);
}

export function shipping(items) {
  return items.reduce((fee, item) =>
    Math.max(fee, cartOffer(item)?.shipping ?? (item.freeShipping ? 0 : 250)), 0);
}
