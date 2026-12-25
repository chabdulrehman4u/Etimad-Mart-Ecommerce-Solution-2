const {ObjectId} = require('mongoose').Types;
const fields = {title:180, description:12000, specifications:4000, slug:180, metaTitle:180, metaDescription:500, video:500};
const locked = brand => ['Kemei','Jawa'].includes(brand);
function check(ok,message) {
  if (!ok) throw Object.assign(new Error(message),{status:400});
}
function validate(body,product) {
  const listing = {};
  for (const [key,max] of Object.entries(fields)) {
    const value = body[key] ?? '';
    check(typeof value==='string' && value.length<=max,'Check '+key+' (maximum '+max+' characters).');
    listing[key]=value.trim();
  }
  check(!listing.video || /^https:\/\/[^\s/]+(\/\S*)?$/.test(listing.video),'Use an HTTPS video URL.');
  check(!listing.slug || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(listing.slug),'Use lowercase letters, digits and hyphens for the slug.');
  check(['draft','published','hidden'].includes(body.status),'Choose a listing status.');
  const gallery=body.gallery;
  check(Array.isArray(gallery) && gallery.length<=5,'Choose up to five additional photos.');
  for(const image of gallery) {
    check(typeof image==='string' && image.length<=80000 && /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(image),'Invalid gallery photo.');
    const b=Buffer.from(image.split(',')[1],'base64');
    check(b.length>=26 && b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP' && b.readUInt32LE(4)===b.length-8,'Invalid WebP photo.');
  }
  check(Number.isInteger(body.cover) && body.cover>=-1 && body.cover<gallery.length,'Choose a valid cover.');
  check(Number.isFinite(body.price) && body.price>=0,'Check website price.');
  check(!locked(product.brand) || body.price===product.websitePrice,'This brand uses IMS pricing.');
  if(body.status==='published') {
    check(listing.title && listing.description && listing.slug && body.price>0,'Add title, description, slug and a positive price before publishing.');
    check(body.cover>=0 || product.photoKey || product.photoKeys?.length || product.photo,'Select a cover photo before publishing.');
  }
  if(!listing.slug) delete listing.slug;
  return {...listing,status:body.status,gallery,cover:body.cover,featured:body.featured===true,revision:(product.website?.revision||0)+1};
}
const summary={name:1,brand:1,model:1,category:1,stock:1,retailPrice:1,websitePrice:1,photoKey:1,photoKeys:1,updatedAt:1,'website.status':1,'website.title':1};
function router(connect) {
  const routes=require('express').Router();
  const handle=fn=>async(req,res)=>{
    res.set('Cache-Control','private, no-store');
    try {
      const db=await connect();
      const id=req.params.id;
      if(id) check(/^[a-f0-9]{24}$/i.test(id),'Invalid IMS ID.');
      await fn(req,res,db.collection('products'),db.collection('categories'),id && new ObjectId(id));
    } catch(err) {
      if(err.code===11000)return res.status(409).json({message:'This slug is already in use.'});
      res.status(err.status===400?400:503).json({message:err.status===400?err.message:'IMS unavailable. Check the IMS connection.'});
    }
  };
  routes.get('/',handle(async(req,res,p,c)=>{
    const products=await p.find({name:{$type:'string'},model:{$type:'string'},category:{$type:'string'}},{projection:summary}).sort({name:1,model:1}).toArray();
    const categories=await c.find({},{projection:{name:1,parentCategory:1}}).sort({name:1}).toArray();
    res.json({products,categories});
  }));
  const projection={...summary,photoData:{$slice:1},photo:1,website:1,catalogSpecs:1};
  delete projection['website.status'];
  delete projection['website.title'];
  routes.get('/:id',handle(async(req,res,p,c,_id)=>{
    const item=await p.findOne({_id},{projection});
    if(!item)return res.sendStatus(404);
    const {photoData,photo,...rest}=item;
    const bytes=photoData?.[0]?.buffer;
    const primary=bytes?'data:image/'+(bytes[0]===255?'jpeg':'webp')+';base64,'+bytes.toString('base64'):photo;
    res.json({...rest,primary,priceLocked:locked(item.brand)});
  }));
  routes.put('/:id',handle(async(req,res,p,c,_id)=>{
    const item=await p.findOne({_id},{projection});
    if(!item)return res.sendStatus(404);
    const body=req.body;
    const conflict=()=>res.status(409).json({message:'Product changed. Reopen it before saving.'});
    if(body.revision!==(item.website?.revision||0) || body.updatedAt!==(item.updatedAt?.toISOString()??null))return conflict();
    check(typeof body.category==='string' && await c.findOne({name:body.category}),'Select an IMS category.');
    const website=validate(body,item);
    await p.createIndex({'website.slug':1},{unique:true,partialFilterExpression:{'website.slug':{$type:'string'}}});
    const result=await p.updateOne({_id,updatedAt:item.updatedAt??null,'website.revision':item.website?.revision??null},
      {$set:{website,category:body.category,websitePrice:body.price,updatedAt:new Date()}});
    if(!result.matchedCount)return conflict();
    res.json({saved:true});
  }));
  return routes;
}
module.exports={router,validate};

