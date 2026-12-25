import {withFaqs,origin,address,homeTitle,price,summary,productTitle,productSchema,listSchema,trailSchema,business,json} from '../seo.js'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(name,path)=>'<a href="'+esc(path)+'">'+esc(name)+'</a>'
const image=(p,primary=false)=>'<img width="240" height="240" style="object-fit:contain" '+(primary?'fetchpriority="high"':'loading="lazy"')+' src="'+esc(primary?p.images[0]?.url:p.images[0]?.url?.replace(/(\/ims-images\/[^?]+\?.*)$/,'$1&f_auto&q_auto&dpr=auto&w=400&h=400&c_fill'))+'" alt="'+esc(p.title)+'">'
const cost=p=>'<p>Rs. '+esc(price(p))+' · '+(p.stock>0?'In Stock':'Out of Stock')+'</p>'
export function render(shell,d){
 const {path,name,product:p,crumbs,items,post,page,copy}=d
 const title=p?productTitle(p):path==='/'?homeTitle:path==='/contact'?'Contact Etimad Mart | Zahir Pir':copy?.title||name+(/^\/(brand|category)\//.test(path)?' Price in Pakistan':'')+' | Etimad Mart'
 const desc=path==='/contact'?'Visit '+address+' or call 0307-1111832 for product support.':p?summary(p):copy?.description||post?.metaDescription||post?.excerpt||page?.description||('Explore '+name+' at Etimad Mart. '+items.slice(0,3).map(i=>i.title).join(', ')).slice(0,160)
 const url=origin+path
 const img=p?.images[0]?.url||post?.featuredImage||origin+'/top-logo.png'
 const schema=[]
 let html='<main style="max-width:1200px;margin:auto;padding:20px;font-family:system-ui">'
 if(crumbs.length>1){
   schema.push(trailSchema(crumbs))
   html+='<nav aria-label="Breadcrumb">'+crumbs.map(c=>link(...c)).join(' › ')+'</nav>'
 }
 html+='<h1>'+esc(name)+'</h1>'
 if(path==='/'||path==='/contact')schema.push(business)
 if(path==='/contact')html+='<address>'+esc(address)+' · 0307-1111832</address>'
 if(p){
   schema.push(productSchema(p))
   const {faqs}=withFaqs(p)
   if(faqs.length) schema.push({'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqs.map(f=>({'@type':'Question',name:f.question,acceptedAnswer:{'@type':'Answer',text:f.answer}}))})
   html+=image(p,true)+cost(p)+'<p>'+esc(p.description)+'</p>'+faqs.map(f=>'<details><summary>'+esc(f.question)+'</summary>'+esc(f.answer)+'</details>').join('')
 }else if(post){
   schema.push({'@context':'https://schema.org','@type':'Article',headline:name,datePublished:post.publishedAt,image:post.featuredImage||img,author:{'@type':'Person',name:post.author},mainEntityOfPage:url})
   html+='<article>'+esc(post.content)+'</article>'+link('Shop products','/shop')
 }else if(page)html+='<p>'+esc(page.body)+'</p>'
 else if(d.posts)html+=d.posts.map(b=>'<h2>'+link(b.title,'/blogs/'+b.slug)+'</h2>').join('')+link('Explore the shop','/shop')
 else{
   schema.push(listSchema(name,path,items))
   html+='<p>'+esc(copy?.body||desc)+'</p><section style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px">'
   for(const item of items)html+='<article><a href="/product/'+esc(item.slug)+'">'+image(item)+'<h2>'+esc(item.title)+'</h2></a>'+cost(item)+'</article>'
   html+='</section>'
 }
 const tags={'og:title':p?.title||title,'og:description':desc,'og:image':img,'og:url':url,'og:type':p?'product':post?'article':'website'}
 if(p)for(const prefix of ['product','og']){
   tags[prefix+':price:amount']=price(p)
   tags[prefix+':price:currency']='PKR'
   tags[prefix+':availability']=p.stock>0?'in stock':'out of stock'
 }
 let head='<title>'+esc(title)+'</title><link rel="canonical" href="'+esc(url)+'"><meta name="description" content="'+esc(desc)+'">'
 for(const [k,v] of Object.entries(tags))head+='<meta property="'+k+'" content="'+esc(v)+'">'
 if(d.hero?.startsWith('https://res.cloudinary.com/'))head+='<link rel="preload" as="image" media="(max-width: 640px)" fetchpriority="high" href="'+esc(d.hero+(d.hero.includes('?')?'&':'?')+'f_auto&q_auto:eco&dpr=auto&w=480&h=170&c=fit&fl=force_strip')+'">'
 head+=schema.map(s=>'<script type="application/ld+json">'+json(s)+'</script>').join('')
 return shell.replace(/<title>[^<]*<\/title>|<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/gi,'')
   .replace('</head>',()=>head.replace(/<(meta|link|script) /g,'<$1 data-rh="true" ')+'</head>')
   .replace('<div id="root"></div>',()=>'<div id="root">'+html+'</main></div>')
}
export default async function handler(req,res){
 const path='/'+String(req.query.route||'').toLowerCase().replace(/^\/+|\/+$/g,'')
 if(!/^\/[a-z0-9/-]*$/.test(path))return res.status(404).end()
 try{
   const [shell,data]=await Promise.all([fetch(origin+'/app-shell.html',{signal:AbortSignal.timeout(9000)}),fetch('https://etimad-mart-api.onrender.com/api/v1/seo/view?path='+encodeURIComponent(path),{signal:AbortSignal.timeout(26000)})])
   if(!shell.ok)throw Error('Shell unavailable')
   const template=await shell.text()
   if(!template.includes('id="root"'))throw Error('Invalid template')
   res.setHeader('Content-Type','text/html; charset=utf-8')
   if(data.status===404)return res.status(404).send(template)
   if(!data.ok)return res.status(503).send(template)
   const d=await data.json()
   if(d.redirect)return res.redirect(301,d.redirect)
   res.setHeader('Cache-Control','public, max-age=0, s-maxage=60, stale-while-revalidate=60')
   return res.status(200).send(render(template,d))
 }catch(err){
   console.error(err.message)
   return res.status(503).send('Temporarily unavailable. Please retry.')
 }
}
