import assert from "node:assert/strict";
import test from "node:test";
import modelWrite from "../../backend/utils/modelStock.js";
import {ac, usb, available, line, structured, slug, campaignPath} from "./kemei.js";

const product = {slug, _id:"test", stock:500,salePrice:2299,
  variants:[{name:"Model",values:[{value:ac,stock:0},{value:usb,stock:500}]}]};
test("stock is isolated and missing inventory cannot be sold",()=>{
  assert.equal(available(product,usb),500);
  assert.equal(available(product,ac),0);
  assert.equal(available({},usb),null);
  assert.throws(()=>modelWrite(product,line(product,ac,2299,249)),{status:409});
  const item=line(product,usb,2299,249);
  for(const fields of [{count:501},{count:0},{price:1997},{selectedVariants:[]}]){
    assert.throws(()=>modelWrite(product,{...item,...fields}),{status:409});
  }
  const write=modelWrite(product,item).updateOne;
  assert.equal(write.arrayFilters[1]["model.value"],usb);
  assert.equal(write.update.$inc["variants.$[group].values.$[model].stock"],-1);
  assert.equal(write.filter.stock.$gte,1);
});
test("one product has separate cart keys, images and accurate offers",()=>{
  const lines=[ac,usb].map(sku=>line(product,sku,2299,249));
  assert.notEqual(lines[0].cartItemId,lines[1].cartItemId);
  assert.match(lines[0].image,/two-pin-ac/);
  const {hasVariant}=structured(product,2299);
  assert.match(hasVariant[0].offers.availability,/OutOfStock/);
  assert.match(hasVariant[1].offers.availability,/InStock/);
  assert.equal(campaignPath("/cart","?utm_source=ad&other=1"),"/cart?utm_source=ad");
});
