import { useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { TiShoppingCart } from "react-icons/ti";

const money = n => "Rs. " + Number(n).toLocaleString("en-US");

export default function Landing({ product, offer, price, getImageUrl, buy, cart, whatsapp, reviews }) {
  const [active, select] = useState(0);
  const images = (product.images || []).map(getImageUrl).filter(Boolean);
  if (images[offer.hero]) images.unshift(...images.splice(offer.hero, 1));
  const title = offer.title || product.title;
  const fee = offer.shipping ?? (product.freeShipping ? 0 : 250);
  const unavailable = product.stock <= 0;
  const actions = <>
    <button type="button" onClick={whatsapp} aria-label="Order on WhatsApp" className="flex items-center justify-center gap-2 rounded-xl bg-green-700 text-white">
      <FaWhatsapp size={24}/><span className="hidden sm:inline">WhatsApp</span>
    </button>
    <button type="button" disabled={unavailable} onClick={buy} className="rounded-xl bg-orange-600 text-white font-bold disabled:bg-gray-500">
      {unavailable ? "Out of stock" : "Buy Now · COD · " + money(price)}
    </button>
  </>;
  return <section className="mx-auto max-w-6xl grid gap-6 lg:grid-cols-2 lg:gap-12 py-4 text-base text-gray-900">
    <div>
      {images.length > 0 && <div className="sticky top-6">
        <img src={images[active]} alt={title} fetchpriority="high" className="w-full aspect-square max-h-[45vh] lg:max-h-[560px] object-contain rounded-2xl border"/>
        <div className="flex gap-2 overflow-x-auto py-3">
          {images.map((url,i) => <button key={i} type="button" aria-pressed={active===i} onClick={()=>select(i)}
            className={"shrink-0 border-2 rounded-lg p-1 " + (active===i ? "border-orange-500" : "border-gray-100")}>
            <img loading="lazy" src={url} alt={"View photo " + (i+1)} className="w-12 h-12 object-contain"/>
          </button>)}
        </div>
      </div>}
    </div>
    <div className="space-y-4">
      <h1 className="text-2xl lg:text-4xl font-bold tracking-tight">{title}</h1>
      <p className="text-gray-600">{offer.summary}</p>
      <div className="flex flex-wrap gap-3 items-center">
        <strong className="text-3xl">{money(price)}</strong>
        {product.price > price && <><del>{money(product.price)}</del><span className="text-green-800 bg-green-50 rounded-full px-3 py-1">Save {money(product.price-price)}</span></>}
      </div>
      <div className="flex justify-between flex-wrap gap-2 rounded-xl p-4 bg-gray-100">
        <span>Delivery {money(fee)}</span><strong>Total {money(price+fee)}</strong>
      </div>
      {offer.benefits?.map(b => <p key={b}><span className="text-green-700">✓ </span>{b}</p>)}
      <div className="hidden lg:grid grid-cols-[35%_1fr] gap-2 h-[52px]">{actions}</div>
      <button disabled={unavailable} onClick={cart} className="flex gap-2 items-center font-semibold py-2"><TiShoppingCart size={24}/> Add to cart</button>
      {offer.video && <details><summary className="cursor-pointer font-semibold py-3">Watch the demonstration</summary>
        <video controls playsInline preload="none" src={offer.video} className="w-full"/></details>}
      {!offer.sections && <details className="border-t">
        <summary className="font-semibold py-3 cursor-pointer">Product details</summary>
        <p className="whitespace-pre-line">{new DOMParser().parseFromString(product.longDescription || product.description || "", "text/html").body.textContent}</p>
      </details>}
      {offer.sections?.map(([heading,body]) => <details key={heading} className="border-t">
        <summary className="cursor-pointer font-semibold py-3">{heading}</summary><p>{body}</p>
        {heading === "Warranty & returns" && offer.policy && <a className="underline" href={offer.policy}>Kemei Store warranty policy</a>}
      </details>)}
      {product.reviews?.length > 0 && product.averageRating > 0 &&
        <button onClick={reviews} className="font-semibold">★ {product.averageRating.toFixed(1)} · Customer reviews ({product.reviews.length})</button>}
      <a className="block underline" href="tel:+923071111832">Etimad Mart · 0307 1111832</a>
    </div>
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t p-2 pb-[max(8px,env(safe-area-inset-bottom))]">
      <div className="grid grid-cols-[30%_1fr] gap-2 h-[52px]">{actions}</div>
    </div>
  </section>;
}
