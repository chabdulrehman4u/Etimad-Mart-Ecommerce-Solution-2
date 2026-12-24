import test from "node:test";
import assert from "node:assert/strict";
import { offerFor, cartOffer, shipping } from "./landing.js";

const promo = offerFor({ slug: "kemei-6331-3in1-trimmer" });
const kit = { productId: promo.id, count: 1 };
test("guest and signed-in carts agree", () => {
  assert.equal(cartOffer(kit).price, 2299);
  assert.equal(cartOffer({ product: { _id: kit.productId } }), promo);
  assert.equal(shipping([kit]), 249);
  assert.equal(promo.price + shipping([kit]), 2548);
});
test("other products keep their shipping rules", () => {
  assert.equal(shipping([]), 0);
  assert.equal(shipping([{freeShipping:true}]), 0);
  assert.equal(shipping([kit, {productId:"other"}]), 250);
  assert.equal(shipping([{productId:"other"}]), 250);
});
test("simple products opt in and complex products retain selectors", () => {
  const product = {slug:"another"};
  assert.equal(offerFor(product), null);
  product.landingEnabled = true;
  assert.ok(offerFor(product));
  assert.equal(offerFor({...product, variants:[{}]}),null);
  assert.equal(offerFor({...product, volumeTierEnabled:true}),null);
});
