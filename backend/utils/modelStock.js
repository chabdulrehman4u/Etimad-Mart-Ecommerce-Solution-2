// Build conditional writes from trusted inventory. Multiple rows for one SKU
// share the same counter and are applied inside the order transaction.
function modelWrite(product, item) {
  if (product.slug !== "kemei-6331-3in1-trimmer") return null;
  if (!product.variants?.length) return null;
  const [selection] = item.selectedVariants || [];
  const sku = selection?.values?.[0];
  const count = Number(item.count);
  const value = product.variants.find(v=>v.name==="Model")?.values.find(v=>v.value===sku);
  if (selection?.name !== "Model" || selection.values?.length !== 1 ||
      item.selectedVariants.length !== 1 || !["KM-6330","KM-6331"].includes(sku) ||
      !Number.isSafeInteger(count) || count < 1 || !(value?.stock >= count) ||
      Number(item.price) !== product.salePrice) {
    throw Object.assign(new Error("Please reselect an available Kemei model and check its price."), {status:409});
  }
  const key = "variants.$[group].values.$[model].stock";
  return {updateOne:{
    filter:{_id:product._id, stock:{$gte:count},salePrice:product.salePrice,
      variants:{$elemMatch:{name:"Model",values:{$elemMatch:{value:sku,stock:{$gte:count}}}}}},
    update:{$inc:{stock:-count,sold:count,[key]:-count}},
    arrayFilters:[{"group.name":"Model"},{"model.value":sku}]
  }};
}
module.exports = modelWrite;
