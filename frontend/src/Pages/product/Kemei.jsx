import PropTypes from "prop-types";
import { useRef, useState } from "react";
import { models, title, available, photo, usb } from "../../kemei";

const money = n => "Rs. " + n.toLocaleString("en-US");
const heads = [
  ["Foil Shaver", "For close facial shaving.", "foil-shaver", "100%", 0, 0],
  ["Hair & Beard Clipper", "Trim and maintain hair and beard styles.", "unboxing", "230%", -82, -116],
  ["Nose & Ear Trimmer", "Remove unwanted nose and ear hair.", "heads", "330%", -136, -174]
];

function Gallery({sku}) {
  const [index,setIndex] = useState(0);
  const [zoom,setZoom] = useState(false);
  const dialog = useRef(null);
  const touch = useRef(null);
  const gallery = models[sku].gallery;
  if (!gallery.length) return <div className="grid place-content-center aspect-square max-h-72 mx-auto text-center rounded-xl bg-gray-50">
    <strong>{sku} · Direct AC</strong><p>Two-pin plug</p><p>Photo pending</p>
  </div>;
  const [file,alt] = gallery[index];
  const src = photo(sku,file);
  return <div className="lg:sticky lg:top-6">
    <button className="block mx-auto cursor-zoom-in w-full touch-pan-y" aria-label="Zoom product photo"
      onTouchStart={e=>{touch.current=e.touches[0].clientX}}
      onTouchEnd={e=>{
        const distance=touch.current-e.changedTouches[0].clientX;
        if(Math.abs(distance)>45) setIndex((index+Math.sign(distance)+gallery.length)%gallery.length);
      }} onClick={()=>{setZoom(false);dialog.current.showModal()}}>
      <img className="mx-auto aspect-square h-[min(34svh,80vw)] lg:h-auto lg:w-full object-contain" src={src} alt={sku+" "+alt} loading="eager"/>
    </button>
    <div className={gallery.length===1?"hidden":"flex gap-2 justify-center py-2"}>
      {gallery.map(([name,text],i)=><button key={name} onClick={()=>setIndex(i)} aria-pressed={index===i}
        className={"p-1 border-2 rounded-lg "+(index===i?"border-orange-500":"border-gray-100")}>
        <img width="40" height="40" className="object-contain w-10 h-10" loading="lazy" src={photo(sku,name)} alt={sku+" "+text}/>
      </button>)}
    </div>
    <dialog ref={dialog} className="m-auto rounded-xl max-w-[96vw] backdrop:bg-black/70">
      <button className="sticky top-0 bg-white w-full p-3" onClick={()=>dialog.current.close()}>Close ×</button>
      <div className="overflow-auto max-h-[80vh]"><button onClick={()=>setZoom(!zoom)} aria-label="Toggle magnification">
        <img className="max-w-none" style={{width:zoom?"1400px":"min(90vw,75vh)"}} src={src} alt={sku+" "+alt}/>
      </button></div>
    </dialog>
  </div>;
}

export default function Kemei({product,offer,sku,choose,buy,cart,whatsapp,reviews,drawer}) {
  const model=models[sku];
  const stock=available(product,sku);
  const label=stock===null?"Stock unconfirmed":stock>0?"Buy Now":"Out of stock";
  const buyButton=<button className="bg-secondary text-black rounded-xl font-bold min-h-[50px] flex-1 disabled:bg-gray-200" disabled={!stock} onClick={buy}>{label}</button>;
  const specs={Brand:"Kemei",Models:"KM-6330 / KM-6331",Type:"3-in-1 Rechargeable Grooming Kit","Motor voltage":"2.4V",Battery:"500mAh × 2",Power:"5W","Charging time":"8 hours",Runtime:"Up to 60 minutes",[sku+" input"]:model.input,Warranty:"6 months"};
  return <section className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-3 lg:gap-10 text-gray-900 text-base py-3">
    <div className="min-w-0"><Gallery key={sku} sku={sku}/></div>
    <div className="space-y-3 min-w-0">
      <h1 className="text-xl lg:text-3xl font-bold leading-tight">{title}</h1>
      <div className="flex gap-2 flex-wrap items-center">
        <strong className="text-2xl">{money(offer.price)}</strong>
        {product.price>offer.price && <del className="text-gray-500">{money(product.price)}</del>}
        <a className="text-sm text-green-900 bg-green-50 px-2 py-1 rounded-lg font-semibold no-underline" href="#warranty">✓ 6 Months Warranty</a>
      </div>
      <fieldset><legend className="font-semibold mb-1">Choose charging type</legend>
        <div className="grid grid-cols-2 gap-2">{Object.entries(models).map(([id,m])=>
          <button key={id} aria-pressed={id===sku} onClick={()=>choose(id)}
            className={"text-left rounded-xl border-2 p-2 "+(id===sku?"border-orange-500 bg-orange-50":"border-gray-200")}>
            <strong>{id} {id===sku?"✓":""}</strong><br/>{m.name} charging
            <span className="block text-sm">{available(product,id)===null?"Stock unconfirmed":available(product,id)>0?"In stock":"Out of stock"}</span>
          </button>)}</div>
      </fieldset>
      <p aria-live="polite" className="text-sm">SKU {sku} · {model.cable} · {model.input}</p>
      <div className="grid grid-cols-2 gap-2 text-sm font-medium">
        {["3-in-1 Grooming Kit","Up to 60 Minutes Runtime","3 Interchangeable Grooming Heads","Rechargeable & Cordless","Hair, Beard, Nose & Ear Grooming"].map(t=><span key={t}>✓ {t}</span>)}
      </div>
      <div className="flex gap-2">{buyButton}<button className="flex-1 border border-black rounded-xl font-semibold disabled:opacity-50" disabled={!stock} onClick={cart}>Add to Cart</button></div>
      <p>Delivery {money(offer.shipping)} · <strong>Total {money(offer.price+offer.shipping)}</strong></p>
      <p>Cash on delivery · <button className="text-green-800 underline py-2" onClick={whatsapp}>Ask on WhatsApp</button></p>
      {offer.video && <video className="w-full" controls playsInline preload="none" src={offer.video}/>}
      <h2 className="font-bold text-xl">Three grooming functions</h2>
      <p>Upgrade your daily grooming routine with the Kemei 3-in-1 Rechargeable Men&apos;s Grooming Kit. Designed for convenient personal grooming, this versatile device combines a foil shaver, hair clipper and nose and ear trimmer in one compact machine.</p>
      <div className="grid gap-2 sm:grid-cols-3">{heads.map(([name,copy,image,width,x,y])=>
        <article key={name} className="rounded-xl border p-2 flex sm:block items-center gap-3">
          <div className="relative aspect-square overflow-hidden w-24 shrink-0 sm:w-full">
            <img loading="lazy" className="absolute max-w-none" style={{width,left:x+"%",top:y+"%"}} src={photo(usb,image)} alt={"Kemei "+name+" attachment"}/>
          </div>
          <div><h3 className="font-bold">{name}</h3><p className="text-sm">{copy}</p></div>
        </article>)}</div>
      <p>Its interchangeable heads allow you to shave, trim and maintain your appearance without purchasing multiple grooming devices.</p>
      <p>Available in two charging variants at the same price, with a six-month warranty subject to warranty terms.</p>
      <details><summary className="font-bold py-3 cursor-pointer border-t">Technical specifications</summary>
        <table className="w-full text-left"><tbody>{Object.entries(specs).map(([k,v])=><tr key={k} className="border-b"><th className="py-2 pr-3">{k}</th><td>{v}</td></tr>)}</tbody></table>
      </details>
      <details><summary className="font-bold py-3 cursor-pointer border-t">What&apos;s in the box?</summary>
        <ul className="pl-5">{["Rechargeable grooming device","Foil shaving head","Hair clipper attachment","Nose and ear trimmer attachment",model.cable,"Cleaning brush","Lubricating oil","Retail packaging with warranty card"].map(t=><li key={t}>{t}</li>)}</ul>
      </details>
      <div id="warranty" className="scroll-mt-32 border-t py-3">
        <h2 className="font-bold mb-2">Six-month warranty</h2>
        <p>Supplier terms apply. Keep your original receipt and warranty card. Accessories, batteries, blades and chargers are excluded. Physical damage, misuse and voltage damage are not covered.</p>
        <a href={photo(usb,"back-warranty-card")} target="_blank" rel="noreferrer"><img loading="lazy" width="240" height="240" src={photo(usb,"back-warranty-card")} alt="KM-6331 warranty card on the original box"/>View KM-6331 warranty card</a>
      </div>
      {product.reviews?.length>0 && <button onClick={reviews}>Customer reviews ({product.reviews.length})</button>}
    </div>
    {!drawer && <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t p-2 pb-[max(8px,env(safe-area-inset-bottom))] flex gap-4 items-center">
      <strong>{money(offer.price)}<small className="block">{sku}</small></strong>{buyButton}
    </div>}
  </section>;
}

Gallery.propTypes = {sku:PropTypes.string.isRequired};
Kemei.propTypes = {
  product:PropTypes.shape({price:PropTypes.number,reviews:PropTypes.array}).isRequired,
  offer:PropTypes.shape({price:PropTypes.number,shipping:PropTypes.number,video:PropTypes.string}).isRequired,
  sku:PropTypes.string.isRequired,choose:PropTypes.func.isRequired,buy:PropTypes.func.isRequired,
  cart:PropTypes.func.isRequired,whatsapp:PropTypes.func.isRequired,reviews:PropTypes.func.isRequired,drawer:PropTypes.bool
};
