const Product = require("../models/product");

// Temporary release migration. Compare and set the approved product snapshot.
module.exports = async function initializeKemei() {
  if (process.env.RENDER_EXTERNAL_HOSTNAME !== "etimad-mart-api.onrender.com") return;
  const db = Product.db.db;
  if (db.databaseName !== "my-comm") return;
  const topology = await db.command({hello: 1});
  if (!topology.setName && topology.msg !== "isdbgrid") throw Error("Transactions unavailable");
  const result = await Product.updateOne({
    _id:"6932c4578b6010b246f61e2c", slug:"kemei-6331-3in1-trimmer",
    stock:728, salePrice:1997, "variants.0":{$exists:false}
  }, {$set:{
    title:"Kemei KM-6330 / KM-6331 – 3-in-1 Rechargeable Men's Grooming Kit | 6 Months Warranty",
    metaDescription:"Shop Kemei KM-6330 and KM-6331 3-in-1 rechargeable grooming kits with shaver, hair clipper, nose trimmer and 6 months warranty at Etimad Mart.",
    salePrice:2299, deliveryCharges:249, freeShipping:false, isDod:false,
    specialOfferEnabled:false, stock:1000, variants:[{name:"Model",values:[
      {value:"KM-6330",stock:500,price:2299,image:"/products/km-6330/km-6330-two-pin-ac.webp"},
      {value:"KM-6331",stock:500,price:2299,image:"/products/km-6331/km-6331-front-warranty.webp"}
    ]}]
  }}, {runValidators:true});
  console.log("Kemei migration matched:", result.matchedCount);
};
