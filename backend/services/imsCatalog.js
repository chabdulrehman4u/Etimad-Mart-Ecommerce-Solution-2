const mongoose = require('mongoose');
const {createHash} = require('node:crypto');
const enabled = process.env.IMS_STOREFRONT === 'true';
const collections = {products:'imsPublicProducts',categories:'imsPublicCategories',subs:'imsPublicSubs'};
let connection;
async function inventoryDatabase(){
  if(!process.env.IMS_MONGODB_URI) throw Error('Missing IMS_MONGODB_URI');
  if(!connection) connection=mongoose.createConnection(process.env.IMS_MONGODB_URI,{
    maxPoolSize:6,serverSelectionTimeoutMS:6000
  }).asPromise().catch(error=>{connection=null;throw error});
  return (await connection).db;
}
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const slug=name=>name.toLowerCase().replace(/'/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const escape=value=>String(value||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\n','<br>');
function warrantyMonths(item){
  const identity=[item.brand,item.name,item.model].join(' ');
  if(item.hideWarrantyBadge||/\b(?:copy|copies)\b|\(C\)/i.test(identity))return 0;
  if(/\bjawa\b/i.test(identity))return 12;
  if(/\bkemei\b/i.test(identity)||(item.model==='8001'&&item.name==='5 in 1 tool kit'))return 6;
  return 0;
}
function catalog(items,categories,origin){
  const byName=new Map(categories.map(c=>[c.name,c]));
  const parents=new Map(),subs=new Map(),products=[];
  for(const item of items){
    const w=item.website;
    const cat=byName.get(item.category);
    if(w?.status!=='published'||!cat?.parentCategory||!w.slug||!w.title||!w.description||!(item.websitePrice>0))continue;
    const revision=w.revision||0;
    const keys=(w.gallery||[]).map((_,i)=>String(i));
    if(item.photoKey||item.photoKeys?.length)keys.unshift('primary');
    const cover=String(w.cover);
    if(keys.includes(cover))keys.unshift(...keys.splice(keys.indexOf(cover),1));
    if(!keys.length)continue;
    const images=keys.map(key=>({
      url:origin+'/api/v1/ims-images/'+item._id+'/'+key+'?v='+revision+'-'+(item.photoKeys?.[0]||item.photoKey||''),
      public_id:item._id+'-'+key,alt:w.title
    }));
    // Keep the IMS primary and editor-selected cover ahead of the original gallery.
    for(const photo of item.legacyListing?.images||[]){
      if(photo.url?.startsWith('https://res.cloudinary.com/') && !images.some(x=>x.url===photo.url))
        images.push({url:photo.url,public_id:photo.public_id,alt:photo.alt||w.title});
    }
    if(/\b(kemei|kemie|jawa|vgr|dingling|daling)\b/i.test([item.name,item.brand,w.title].join(' ')))images.splice(5);
    const name=cat.parentCategory;
    if(!parents.has(name))parents.set(name,{_id:new mongoose.Types.ObjectId(digest(name).slice(0,24)),name,slug:slug(name),Image:images[0].url,menu:true});
    const parent=parents.get(name);
    if(!subs.has(cat.name))subs.set(cat.name,{_id:cat._id,name:cat.name,slug:slug(cat.name),category:parent._id,parentCategorySlug:parent.slug,image:images[0].url});
    products.push({_id:item._id,warrantyMonths:warrantyMonths(item),reviews:item.legacyListing?.reviews||[],title:w.title,slug:w.slug,price:item.websitePrice,stock:Math.max(0,item.stock||0),
      description:escape(w.description),longDescription:[w.description,w.specifications].filter(Boolean).map(escape).join('<br><br>'),
      metaDescription:w.metaDescription||'',metaTitle:w.metaTitle||'',video:w.video||'',featured:!!w.featured,
      category:parent._id,categories:[parent._id],subCategory:cat._id,deliveryCharges:250,freeShipping:false,images,
      createdAt:item.createdAt,updatedAt:item.updatedAt});
  }
  return {products,categories:[...parents.values()],subs:[...subs.values()]};
}
async function snapshot(ims,origin){
  const items=await ims.collection('products').aggregate([
    {$match:{'website.status':'published'}},{$sort:{_id:1}},
    {$project:{name:1,brand:1,model:1,hideWarrantyBadge:1,legacyListing:1,category:1,stock:1,websitePrice:1,createdAt:1,updatedAt:1,photoKey:1,photoKeys:1,
      website:{$mergeObjects:['$website',{gallery:{$range:[0,{$size:{$ifNull:['$website.gallery',[]]}}]}}]}}}
  ]).toArray();
  const categories=await ims.collection('categories').find({},{projection:{name:1,parentCategory:1}}).toArray();
  return catalog(items,categories,origin);
}
// Refresh only the isolated public projection. Never delete legacy Products.
async function refresh(ims,store,origin){
  const state=store.collection('imsPublicState');
  const data=await snapshot(ims,origin);
  const hash=digest(data);
  if((await state.findOne({_id:'catalog'}))?.hash===hash)return;
  const session=store.client.startSession();
  try{await session.withTransaction(async()=>{
    const opts={session};
    await state.updateOne({_id:'catalog'},{$inc:{generation:1}},{...opts,upsert:true});
    const fresh=await snapshot(ims,origin);
    for(const [key,name] of Object.entries(collections)){
      const col=store.collection(name),rows=fresh[key];
      await col.deleteMany({_id:{$nin:rows.map(x=>x._id)}},opts);
      const existing=await col.find({},{session,projection:{_id:1,imsHash:1}}).toArray();
      const hashes=new Map(existing.map(r=>[String(r._id),r.imsHash]));
      const changed=rows.filter(r=>hashes.get(String(r._id))!==digest(r));
      if(changed.length)await col.bulkWrite(changed.map(row=>{
        const {_id,reviews,...fields}=row;
        const update={$set:{...fields,imsHash:digest(row)}};
        if(reviews?.length)update.$addToSet={reviews:{$each:reviews}};
        return {updateOne:{filter:{_id},update,upsert:true}};
      }),opts);
    }
    await state.updateOne({_id:'catalog'},{$set:{hash:digest(fresh)}},opts);
  });}finally{await session.endSession()}
}
async function image(ims,id,key){
  if(!/^[a-f0-9]{24}$/.test(id)||!/^(primary|[0-4])$/.test(key))return;
  const primary=key==='primary';
  const projection=primary?{photo:1,photoData:{$slice:1}}:{'website.gallery':1};
  const row=await ims.collection('products').findOne({_id:new mongoose.Types.ObjectId(id),'website.status':'published'},{projection});
  if(!row)return;
  const bin=primary&&row.photoData?.[0]?.buffer;
  if(bin)return Buffer.from(bin);
  const data=primary?row.photo:row.website.gallery?.[Number(key)];
  if(/^data:image\/(webp|jpeg);base64,/.test(data))return Buffer.from(data.split(',')[1],'base64');
}
function mount(app){
  if(!enabled)return;
  app.get('/api/v1/ims-images/:id/:key',async(req,res)=>{
    try{
      const b=await image(await inventoryDatabase(),req.params.id,req.params.key);
      if(!b)return res.sendStatus(404);
      res.set('Cross-Origin-Resource-Policy','cross-origin').set('Cache-Control','no-store').type(b[0]===255?'image/jpeg':'image/webp').send(b);
    }catch{return res.sendStatus(503)}
  });
  app.use(async(req,res,next)=>{
    if(/^\/api\/v1\/product\/ims-listings(?:\/|$)/i.test(req.path))return next();
    if(!/^\/(api\/v1\/(product|category|sub|homepage-data|search|brand|cart|order|review|coupon|pageLayout)(\/|$)|sitemap\.xml|product-feed\.csv)/i.test(req.path))return next();
    if(!['GET','HEAD','OPTIONS'].includes(req.method)&&/^\/api\/v1\/(product|category|sub)(\/|$)/i.test(req.path))
      return res.status(409).json({message:'Manage products in IMS or Website listings.'});
    try{
      const origin=new URL(process.env.STOREFRONT_API_ORIGIN || "https://etimad-mart-api.onrender.com").origin;
      await refresh(await inventoryDatabase(),mongoose.connection.db,origin);
      res.set('Cache-Control','no-store');
      next();
    }catch(error){
      console.error('IMS catalog unavailable',error.name,error.code);
      res.status(503).json({message:'Catalog temporarily unavailable.'});
    }
  });
}
module.exports={enabled,collections,inventoryDatabase,catalog,refresh,image,mount};
