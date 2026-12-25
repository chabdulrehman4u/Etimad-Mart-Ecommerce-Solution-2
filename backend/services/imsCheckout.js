const {inventoryDatabase}=require('./imsCatalog');
function conflict(message){
  throw Object.assign(Error(message),{checkoutStatus:409});
}
async function quote(body,Product,validateCoupon){
  let subtotal=0,delivery=0;
  for(const line of body.cartSummary){
    const product=await Product.findById(line.productId||line.product||line._id);
    const count=Number(line.count);
    if(!product||!Number.isSafeInteger(count)||count<1||product.stock<count||Number(line.price)!==product.price)
      conflict('Stock or price changed. Please refresh your cart.');
    line.productId=String(product._id);
    line.categoryIds=product.categories.map(String);
    line.count=count;
    line.title=product.title;
    line.image=product.images[0].url;
    line.price=product.price;
    subtotal+=count*product.price;
    delivery=Math.max(delivery,product.freeShipping?0:product.deliveryCharges);
  }
  if(subtotal>=4000 && Number(body.deliveryCharges)===0)delivery=0;
  let discount=0;
  if(body.couponCode){
    const result=await validateCoupon({body:{...body,code:body.couponCode,deliveryCharges:delivery,subtotal}},
      {status(){return this},json(value){return value}});
    if(!result?.valid)conflict('Coupon no longer valid.');
    discount=result.discount;
  }
  if(Number(body.deliveryCharges)!==delivery||Number(body.discountAmount||0)!==discount||
    Math.abs(Number(body.totalPrice)-Math.max(0,subtotal+delivery-discount))>0.001||!Number.isFinite(Number(body.totalPrice)))
    conflict('Order total changed. Please refresh your cart.');
}
async function transact(ims,fn){
  const session=ims.client.startSession();
  try{await session.withTransaction(()=>fn(session))}finally{await session.endSession()}
}
async function saveOrder(order,ims){
  ims=ims||await inventoryDatabase();
  await order.validate();
  const products=ims.collection('products'),holds=ims.collection('websiteReservations');
  const lines=order.cartSummary.map(l=>({id:l.product,count:l.count,price:l.price}));
  await transact(ims,async session=>{
    await holds.insertOne({_id:order._id,lines,createdAt:new Date(),state:'reserved'},{session});
    for(const {id,count,price} of lines){
      if(!Number.isSafeInteger(count)||count<1)conflict('Invalid quantity.');
      const result=await products.updateOne({_id:id,'website.status':'published',stock:{$gte:count},websitePrice:price},
        {$inc:{stock:-count},$currentDate:{updatedAt:true}},{session});
      if(result.matchedCount!==1)conflict('Product unavailable or price changed. Please refresh your cart.');
    }
  });
  let saved;
  try{
    saved=await order.save({w:'majority'});
  }catch(error){
    // A lost acknowledgement must not release inventory for a committed order.
    saved=await order.constructor.findById(order._id).read('primary');
    if(!saved){
      await transact(ims,async session=>{
        const hold=await holds.updateOne({_id:order._id,state:'reserved'},{$set:{state:'released'}},{session});
        if(!hold.modifiedCount)return;
        for(const {id,count} of lines){
          const result=await products.updateOne({_id:id},{$inc:{stock:count},$currentDate:{updatedAt:true}},{session});
          if(!result.matchedCount)throw Error('Product removed during reservation');
        }
      });
      throw error;
    }
  }
  await holds.updateOne({_id:order._id,state:'reserved'},{$set:{state:'confirmed'}})
    .catch(()=>console.error('Check reservation',order._id));
  return saved;
}
module.exports={quote,saveOrder};
