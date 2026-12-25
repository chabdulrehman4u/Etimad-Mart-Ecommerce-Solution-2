export const origin='https://etimadmart.com'
export const address='Etimad Mart, Al-Quraish Super Bazaar, Zahir Pir, Tehsil Khan Pur'
export const homeTitle='Etimad Mart — Trimmers, Grooming & Beauty Products Online in Pakistan'
export const business={'@context':'https://schema.org','@type':['Organization','LocalBusiness'],name:'Etimad Mart',url:origin,image:origin+'/top-logo.png',telephone:'+923071111832',email:'info@etimadmart.com',sameAs:['https://www.facebook.com/EtimadMart/','https://www.instagram.com/etimad_mart'],address:{'@type':'PostalAddress',streetAddress:'Al-Quraish Super Bazaar, Tehsil Khan Pur',addressLocality:'Zahir Pir',addressRegion:'Punjab',addressCountry:'PK'}}
export const price=p=>p.salePrice>0&&p.salePrice<p.price?p.salePrice:p.price
export const summary=p=>p.metaDescription||p.description?.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').slice(0,160)||p.title
export const productTitle=p=>(p.metaTitle&&p.metaTitle!==p.title?p.metaTitle:'')||p.title+(/price in pakistan/i.test(p.title)?'':' Price in Pakistan')+' | Etimad Mart'
export const offer=p=>({'@type':'Offer',name:p.title,url:origin+'/product/'+p.slug,price:price(p),priceCurrency:'PKR',availability:'https://schema.org/'+(p.stock>0?'InStock':'OutOfStock'),itemCondition:'https://schema.org/NewCondition'})
export function productSchema(p){
 const reviews=p.reviews?.filter(r=>r.rating>0&&r.rating<=5)||[]
 return {'@context':'https://schema.org','@type':'Product',name:p.title,url:origin+'/product/'+p.slug,sku:String(p._id),image:p.images?.map(i=>i.url||i),description:summary(p),brand:p.brand?.name?{'@type':'Brand',name:p.brand.name}:undefined,offers:offer(p),aggregateRating:reviews.length?{'@type':'AggregateRating',ratingValue:Number((reviews.reduce((n,r)=>n+Number(r.rating),0)/reviews.length).toFixed(2)),reviewCount:reviews.length}:undefined}
}
export const listSchema=(name,path,items)=>({'@context':'https://schema.org','@type':'CollectionPage',name,url:origin+path,mainEntity:{'@type':'ItemList',itemListElement:items.map((p,i)=>({'@type':'ListItem',position:i+1,item:productSchema(p)}))}})
export const trailSchema=crumbs=>({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:origin+path}))})
export const canonical=()=>origin+(location.pathname.replace(/\/+$/,'')||'/')
export const json=value=>JSON.stringify(value).replaceAll('<','\\u003c')


export function withFaqs(p){
 const faqs=[...(p.faqs||[])]
 if(p.warrantyMonths)faqs.push({question:'How long is the warranty on '+p.title+'?',answer:'The warranty period is '+p.warrantyMonths+' months.'})
 if(p.stock===0)faqs.push({question:'Can I order '+p.title+' now?',answer:'This item is out of stock. Ordering will be available when stock returns.'})
 return {...p,faqs}
}
