// Add another slug here to opt in. Omit price and shipping to use store defaults.
export const offers = {
  "kemei-6331-3in1-trimmer": {
    id: "6932c4578b6010b246f61e2c",
    title: "Kemei KM-6331 3-in-1 Grooming Kit",
    summary: "Trim your beard, shave and tidy nose hair with one rechargeable handle.",
    price: 2299, shipping: 249, hero: 2,
    video: "", // HTTPS MP4 URL
    benefits: ["Three interchangeable heads", "Up to 60 minutes per charge", "USB rechargeable", "Cash on delivery"],
    sections: [
      ["What's in the box?", "KM-6331 handle, trimmer, shaver and nose heads, USB cable, brush, oil, manual and warranty card."],
      ["Specifications", "Kemei KM-6331 · Rechargeable electric grooming kit · USB charging · 3 detachable heads."],
      ["Warranty & returns", "Kemei Store lists six months of repair coverage with the original receipt and warranty card. Batteries, blades, accessories, misuse and broken seals are excluded. Ask Etimad Mart on WhatsApp to confirm eligibility and return terms before purchase."],
      ["Frequently asked questions", "Can I pay when it arrives? Yes, choose COD. Need a delivery estimate or help with a claim? Send us your city or order number on WhatsApp."]
    ],
    policy: "https://kemeistore.pk/pages/warranty-policy"
  }
};

export function offerFor(product) {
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
