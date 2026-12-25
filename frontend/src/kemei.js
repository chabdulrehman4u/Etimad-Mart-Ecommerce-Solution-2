export const slug = "kemei-6331-3in1-trimmer";
export const title = "Kemei KM-6330 / KM-6331 – 3-in-1 Rechargeable Men's Grooming Kit | 6 Months Warranty";
export const seo = "Kemei KM-6330 / KM-6331 3-in-1 Trimmer Price in Pakistan | Etimad Mart";
export const description = "Shop Kemei KM-6330 and KM-6331 3-in-1 rechargeable grooming kits with shaver, hair clipper, nose trimmer and 6 months warranty at Etimad Mart.";
export const canonical = "https://etimadmart.com/product/" + slug;
export const usb = "KM-6331";
export const ac = "KM-6330";
export const photo = (sku, name) => "/products/" + sku.toLowerCase() + "/" + sku.toLowerCase() + "-" + name + ".webp";
export const models = {
  [ac]: { name: "Direct AC", input: "AC 220–240V, 50/60Hz", cable: "Two-pin AC charging cable", gallery: [["two-pin-ac","Two-pin AC charging cable and charging port"]] },
  [usb]: { name: "USB", input: "USB 5V/1A", cable: "USB charging cable", gallery: [
    ["front-warranty", "Front packaging with six-month warranty sticker"],
    ["usb-grooming-kit", "Complete kit with USB cable and three grooming heads"],
    ["unboxing", "Original unboxed shaving kit and accessories"],
    ["back-warranty-card", "Rear packaging with specifications and warranty card"],
    ["flat-lay", "USB grooming kit with clipper, oil and cleaning brush"]
  ] }
};
export function available(product, sku) {
  const stock = product.variants?.find(v => v.name === "Model")?.values?.find(v => v.value === sku)?.stock;
  return Number.isSafeInteger(stock) ? Math.min(stock, product.stock) : null;
}
export const modelOf = item => item.selectedVariants?.find(v => v.name === "Model")?.values?.[0];
export function line(product, sku, price, deliveryCharges) {
  const first = models[sku].gallery[0];
  return { productId: product._id, cartItemId: product._id + "|Model:" + sku,
    title: sku + " · " + models[sku].name + " · Kemei 3-in-1 Grooming Kit",
    count: 1, price, deliveryCharges, freeShipping: false,
    image: first ? photo(sku,first[0]) : "",
    selectedVariants: [{name:"Model", values:[sku]}] };
}
export function structured(product,price) {
  return {"@context":"https://schema.org","@type":"ProductGroup",name:title,description,
    url:canonical,productGroupID:product._id,brand:{"@type":"Brand",name:"Kemei"},
    variesBy:["https://schema.org/model"],
    hasVariant:Object.keys(models).map(sku=>{
      const stock=available(product,sku);
      return {"@type":"Product",sku,model:sku,name:"Kemei "+sku+" "+models[sku].name+" 3-in-1 Grooming Kit",
        image:models[sku].gallery.map(([file])=>"https://etimadmart.com"+photo(sku,file)),
        offers:{"@type":"Offer",url:canonical,price,priceCurrency:"PKR",
          availability:stock===null ? undefined : "https://schema.org/"+(stock>0?"InStock":"OutOfStock")}};
    })};
}
export function campaignPath(path,search) {
  const params=new URLSearchParams();
  for(const [key,value] of new URLSearchParams(search)) if(/^utm_|^fbclid$/i.test(key)) params.append(key,value);
  return path+(params.size ? "?"+params : "");
}
