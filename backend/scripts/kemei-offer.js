// Run from backend with MONGO_URI set. Read-only unless --apply is supplied.
const mongoose = require("mongoose");
const Product = require("../models/product");

async function run() {
  const { offers } = await import("../../frontend/src/landing.js");
  const { slug, title, description, models, photo } = await import("../../frontend/src/kemei.js");
  const offer = offers[slug];
  await mongoose.connect(process.env.MONGO_URI, { autoIndex: false, autoCreate: false });
  const filter = { _id: offer.id, slug };
  const current = await Product.findOne(filter).select("stock variants price salePrice deliveryCharges freeShipping specialOfferEnabled isDod").lean();
  if (!current) throw Error("Expected product ID and slug did not match.");
  // One-time initialization only. Never reset stock after orders have started.
  if (current.variants?.length) throw Error("Variants already exist. Review them before continuing.");
  filter.stock = current.stock;
  filter["variants.0"] = { $exists: false };
  const values = Object.keys(models).map(value => ({
    value, stock: 500, price: offer.price,
    image: photo(value,models[value].gallery[0][0])
  }));
  const next = { title, metaDescription:description, variants:[{name:"Model",values}],
    stock:values.reduce((sum,v)=>sum+v.stock,0), salePrice: offer.price, deliveryCharges: offer.shipping, freeShipping: false, isDod: false, specialOfferEnabled: false };
  console.log({ current, next });
  if (process.argv.includes("--apply")) {
    const result = await Product.updateOne(filter, { $set: next }, { runValidators: true });
    if (result.matchedCount !== 1) throw Error("Offer update did not match one product.");
    console.log("Updated products:", result.modifiedCount);
  }
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
