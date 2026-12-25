const router=require('express').Router();
const db=()=>require('mongoose').connection.db;
const {isAuthorized,isAdmin}=require('../middlewares/auth');
const Product=require('../models/product');
const Category=require('../models/category');
const Sub=require('../models/subCategory');
const Brand=require('../models/brand');
const Blog=require('../models/blog');
const Page=require('../models/dynamicPage');
const {decode}=require('he');
const copy=()=>db().collection('categorySeo');
const plain=s=>decode((s||'').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
const routes=async()=>{
 const [cats,subs]=await Promise.all([Category.find().lean(),Sub.find().lean()]);
 return [...cats.map(c=>({name:c.name,path:'/category/'+c.slug})),...subs.map(c=>({name:c.name,path:'/category/'+c.parentCategorySlug+'/subcategory/'+c.slug}))];
};
router.get('/categories',async(req,res,next)=>{
 try{
 const [all,edits]=await Promise.all([routes(),copy().find().toArray()]);
 res.json(all.map(c=>({...c,...edits.find(x=>x._id===c.path)})));
 }catch(e){next(e)}
});
router.put('/categories',isAuthorized,isAdmin,async(req,res,next)=>{
 try{
 const {path,title,description,body}=req.body;
 if(!(await routes()).some(c=>c.path===path)||[title,description,body].some((s,i)=>typeof s!=='string'||s.length>[180,500,6000][i]))return res.sendStatus(400);
 await copy().updateOne({_id:path},{$set:{title,description,body}},{upsert:true});
 res.sendStatus(200);
 }catch(e){next(e)}
});
router.get('/view',async(req,res,next)=>{
 try{
 const path=req.query.path;
 if(typeof path!=='string'||!/^\/[a-z0-9/-]*$/.test(path))return res.sendStatus(400);
 const [,kind,key,part,child]=path.split('/');
 const crumbs=[['Home','/']];
 const data={path,crumbs,items:[]};
 const filter={};
 let limit=24;
 if(path==='/')data.hero=(await require('../models/banner').findOne({isActive:true},'image alt').lean())?.image;
 if(kind==='category'){
 const cat=await Category.findOne({slug:key}).lean();
 if(!cat)return res.json({redirect:'/shop'});
 crumbs.push([cat.name,'/category/'+key]);
 filter.category=cat._id;
 data.name=cat.name;
 if(part){
 const sub=await Sub.findOne({category:cat._id,slug:child}).lean();
 if(!sub||part!=='subcategory')return res.json({redirect:'/category/'+key});
 filter.subCategory=sub._id;
 data.name=sub.name;
 crumbs.push([sub.name,path]);
 }
 data.copy=await copy().findOne({_id:path});
 }else if(kind==='brand'){
 const brand=await Brand.findOne({slug:key}).lean();
 if(!brand)return res.json({redirect:'/shop'});
 data.name=brand.name;filter.brand=brand._id;crumbs.push([brand.name,path]);
 }else if(kind==='product'||kind==='products'){
 const lookup=/^[a-f0-9]{24}$/.test(key)?{_id:key}:{slug:key};
 const p=await Product.findOne(lookup,'slug title price salePrice stock images category subCategory description metaTitle metaDescription brand warrantyMonths').populate('category subCategory brand','name slug').lean();
 if(!p)return kind==='products'?res.json({redirect:'/shop'}):res.sendStatus(404);
 if(path!=='/product/'+p.slug)return res.json({redirect:'/product/'+p.slug});
 const parent='/category/'+p.category.slug;
 crumbs.push([p.category.name,parent],[p.subCategory.name,parent+'/subcategory/'+p.subCategory.slug],[p.title,path]);
 p.description=plain(p.description);
 return res.json({...data,name:p.title,product:p});
 }else if(kind==='blogs'){
 if(key){
 const post=await Blog.findOne({slug:key,isPublished:true},'title slug content excerpt metaDescription publishedAt featuredImage author').lean();
 if(!post)return res.sendStatus(404);
 post.content=plain(post.content);
 return res.json({...data,name:post.title,post});
 }
 return res.json({...data,name:'Buying Guides',posts:await Blog.find({isPublished:true},'title slug excerpt').sort({publishedAt:-1}).lean()});
 }else if(kind&&kind!=='shop'){
 const page=await Page.findOne({slug:kind,isPublished:true},'title content metaDescription').lean();
 if(!page&&kind!=='contact')return res.sendStatus(404);
 return res.json({...data,name:page?.title||'Contact Etimad Mart',page:{body:plain(page?.content),description:page?.metaDescription}});
 }else{
 data.name=kind?'Shop':'Trimmers, Grooming & Beauty Products Online in Pakistan';
 if(!kind)limit=12;else limit=16;
 }
 data.items=await Product.find(filter,'title slug price salePrice stock images').sort(kind==='shop'?{createdAt:-1}:{featured:-1,_id:1}).limit(limit).lean();
 for(const p of data.items)p.images=p.images.slice(0,1);
 res.json(data);
 }catch(e){next(e)}
});
module.exports=router;
