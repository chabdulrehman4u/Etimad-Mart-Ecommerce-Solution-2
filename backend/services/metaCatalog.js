const {decode}=require('he');
const {writeToString}=require('fast-csv');
const headers='id,title,description,availability,condition,price,sale_price,link,image_link,additional_image_link,brand,product_type,custom_label_0,custom_label_1'.split(',');
function plain(value,max){
  const clean=decode(decode(String(value||'')).replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
    .replace(/<!--[\s\S]*?-->|<\/?[a-z][^>]*>/gi,' ')).replace(/\s+/g,' ').trim();
  return Array.from(clean).slice(0,max).join('');
}
function row(p){
  const title=plain(p.title,200);
  const main=p.category?.name||'',sub=p.subCategory?.name||'';
  const type=[main,sub].filter(Boolean).join(' > ');
  const images=[...new Set(p.images.map(i=>i.url).filter(url=>/^https:\/\/[^\s]+$/i.test(url)))];
  if(!title||!type||!p.slug||!images.length||!Number.isFinite(p.price)||p.price<=0)
    throw Error('Incomplete public product '+p._id);
  return [String(p._id),title,plain(p.description,9999)||title+' - '+type,
    p.stock>0?'in stock':'out of stock','new',p.price+' PKR',
    p.salePrice>0&&p.salePrice<p.price?p.salePrice+' PKR':'',
    'https://etimadmart.com/product/'+encodeURIComponent(p.slug),images[0],images.slice(1).join(','),
    p.brand?.name||'Etimad Mart',type,main,sub];
}
async function feed(req,res){
  res.set('Cache-Control','no-store');
  if(!require('./imsCatalog').enabled)return res.sendStatus(503);
  try{
    const products=await require('../models/product').find({},'title description stock price salePrice slug images brand category subCategory')
      .sort({_id:1}).populate('brand category subCategory','name').lean();
    const csv=await writeToString([headers,...products.map(row)],{rowDelimiter:'\r\n'});
    res.attachment('meta-catalog.csv').type('text/csv; charset=utf-8').send(csv);
  }catch(err){
    console.error('Meta feed unavailable',err.name);
    res.sendStatus(503);
  }
}
module.exports={feed,row};

