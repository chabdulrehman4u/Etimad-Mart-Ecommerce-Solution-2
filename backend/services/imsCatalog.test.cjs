const test=require('node:test');
const assert=require('node:assert/strict');
const {MongoMemoryReplSet}=require('mongodb-memory-server');
const mongoose=require('mongoose');
const {refresh,image,collections}=require('./imsCatalog');
const {saveOrder,quote}=require('./imsCheckout');
test('published catalog lifecycle and concurrent checkout',async t=>{
  const repl=await MongoMemoryReplSet.create({binary:{version:'7.0.24'},replSet:{count:1}});
  t.after(async()=>{await mongoose.disconnect();await repl.stop()});
  await mongoose.connect(repl.getUri('shop'));
  const db=mongoose.connection.db,ims=db.client.db('inventory');
  await db.collection('products').insertOne({legacy:true});
  await ims.collection('categories').insertOne({name:'Clippers',parentCategory:"Men's Grooming"});
  const source=ims.collection('products'),publicItems=db.collection(collections.products);
  const review=new mongoose.Types.ObjectId();
  const p={legacyListing:{reviews:[review],images:[{url:'https://res.cloudinary.com/test/photo.jpg'}]},category:'Clippers',websitePrice:300,originalPrice:4,stock:1,photoKey:'one',photoData:[Buffer.from('abc')],
    website:{title:'Clipper',slug:'clipper',description:'<script>',status:'published',gallery:['data:image/webp;base64,YWJj'],cover:0}};
  const {insertedId:id}=await source.insertOne({...p});
  await source.insertMany([{...p,website:{status:'hidden'}},{...p,website:{status:'draft'}},{stock:1}]);
  const sync=()=>refresh(ims,db,'https://shop.test');
  await sync();
  assert.equal(await publicItems.countDocuments(),1);
  const product=await publicItems.findOne();
  assert.equal(product.reviews[0].toString(),String(review));
  assert.equal(product.images[2].url,'https://res.cloudinary.com/test/photo.jpg');
  await publicItems.updateOne({_id:id},{$push:{reviews:new mongoose.Types.ObjectId()}});
  assert.equal(product.originalPrice,undefined);
  assert.equal(product.description,'&lt;script&gt;');
  assert.match(product.images[0].url,/\/0\?/);
  assert.equal((await image(ims,String(id),'primary')).toString(),'abc');
  assert.equal((await image(ims,String(id),'0')).toString(),'abc');
  const body={cartSummary:[{productId:id,count:1,price:300}],totalPrice:550,deliveryCharges:250};
  const Product={findById:()=>publicItems.findOne({_id:id})};
  await quote(body,Product);
  await assert.rejects(quote({...body,totalPrice:1},Product),/total changed/);
  const order=()=>({_id:new mongoose.Types.ObjectId(),cartSummary:[{product:id,count:1,price:300}],
    validate:async()=>{},save:async()=>true,constructor:{findById:()=>({read:async()=>null})}});
  await assert.rejects(saveOrder({...order(),save:async()=>{throw Error('save failed')}},ims),/save failed/);
  assert.equal((await source.findOne({_id:id})).stock,1);
  const results=await Promise.allSettled([saveOrder(order(),ims),saveOrder(order(),ims)]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
  await sync();
  assert.equal((await publicItems.findOne()).stock,0);
  assert.equal((await publicItems.findOne()).reviews.length,2);
  await source.updateOne({_id:id},{$set:{stock:3,websitePrice:500}});
  await assert.rejects(saveOrder(order(),ims),/price changed/);
  await sync();
  assert.equal((await publicItems.findOne()).price,500);
  await source.updateOne({_id:id},{$set:{'website.status':'hidden'}});
  await sync();
  assert.equal(await publicItems.countDocuments(),0);
  assert.equal(await image(ims,String(id),'primary'),undefined);
  assert.equal(await db.collection(collections.categories).countDocuments(),0);
  await source.updateOne({_id:id},{$set:{'website.status':'published'}});
  await sync();
  await source.deleteOne({_id:id});
  await sync();
  assert.equal(await publicItems.countDocuments(),0);
  assert.equal(await db.collection('products').countDocuments(),1);
});

test('brand warranties and gallery limits respect IMS exceptions',()=>{
 const {catalog}=require('./imsCatalog');
 const item={name:'Kemei',model:'KM 6330',category:'Kits',photoKey:'first',websitePrice:2280,
   website:{status:'published',title:'Kemei',description:'Test',slug:'example',cover:1,gallery:['a','b']},
   legacyListing:{images:Array.from({length:5},(_,i)=>({url:'https://res.cloudinary.com/test/'+i}))}};
 const view=patch=>catalog([{...item,...patch}],[{name:'Kits',parentCategory:'Grooming'}],'https://shop.test').products[0];
 assert.equal(view({}).warrantyMonths,6);
 assert.equal(view({name:'Jawa Flawless'}).warrantyMonths,12);
 assert.equal(view({name:'Kemei Copy'}).warrantyMonths,0);
 assert.equal(view({hideWarrantyBadge:true}).warrantyMonths,0);
 assert.equal(view({name:'VGR'}).warrantyMonths,0);
 assert.equal(view({}).images.length,5);
 assert.match(view({}).images[0].url,/\/1\?/);
});

test('IMS brand text and legacy product identities share a public brand',()=>{
 const item={category:'Kits',photoKey:'first',websitePrice:1,website:{status:'published',title:'Jawa JW-1025',description:'Kit',slug:'jw'}};
 const data=require('./imsCatalog').catalog([{...item,brand:'Jawa'},{...item,brand:new mongoose.Types.ObjectId()},{...item,brand:'VGR'},{...item,website:{...item.website,title:'Comb'}}],[{name:'Kits',parentCategory:'Care'}],'https://shop.test');
 assert.deepEqual(data.brands.map(x=>x.slug),['jawa','vgr']);
 assert.equal(data.products[0].brand,data.brands[0]._id);
 assert.equal(data.products[1].brand,data.products[0].brand);
 assert.equal(data.products[2].brand,data.brands[1]._id);
 assert.equal(data.products[3].brand,null);
});
