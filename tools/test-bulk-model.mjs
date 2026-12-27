import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { test } from "node:test";

const require = createRequire(new URL("../bartardigital-panel/package.json", import.meta.url));
const ts = require("typescript");
const source = await readFile(new URL("../bartardigital-panel/src/features/bulk-editor/model.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const model = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

const product = {
  id: "product-1", name: "گوشی تست", bulk_revision: "a".repeat(64),
  category: { id: "category-1" }, variants: [{ id: "variant-1", name: "نسخه آبی", offers: [{
    id: "offer-1", price: 1000, compare_at_price: null, stock: 8, status: "active",
    inventories: [{ warehouse_id: "warehouse-1", stock: 5, reserved: 2, low_stock_threshold: 1 }],
  }] }],
};
const target = { offerId: "offer-1", warehouseId: "" };

test("Persian and Arabic numbers preserve integer prices", () => {
  assert.equal(model.readNumeric("۱٬۲۳۴٬۵۶۷"), 1234567);
  assert.equal(model.readNumeric("١٢٣٤٥"), 12345);
  assert.equal(model.readNumeric(""), "");
  assert.equal(model.readNumeric("", true), null);
  assert.equal(model.readNumeric("-20"), "-20");
  assert.equal(model.readNumeric("1.5"), "1.5");
});

test("reverting the last change removes the draft and target metadata", () => {
  const edited = model.changed({}, product, "price", 1200, target);
  assert.equal(edited[product.id].changes.offer_id, target.offerId);
  assert.deepEqual(model.changed(edited, product, "price", 1000, target), {});
});

test("new edits retain the original revision across data refreshes", () => {
  let draft = model.changed({}, product, "price", 1100, target);
  const refreshed = { ...product, bulk_revision: "b".repeat(64), name: "تغییر توسط همکار" };
  draft = model.changed(draft, refreshed, "name", "نام جدید", target);
  assert.equal(draft[product.id].revision, "a".repeat(64));
  assert.equal(draft[product.id].row.name, product.name);
  assert.equal(model.payload(draft)[0].expected_revision, "a".repeat(64));
});

test("price edits do not imply a warehouse edit", () => {
  const draft = model.changed({}, product, "price", 1200, { ...target, warehouseId: "warehouse-1" });
  assert.equal(draft[product.id].changes.warehouse_id, undefined);
});

test("warehouse stock uses the selected warehouse and pins its target", () => {
  const selected = { ...target, warehouseId: "warehouse-1" };
  assert.equal(model.baseValue(product, "stock", selected), 5);
  assert.equal(model.baseValue(product, "stock", target), 8);
  const draft = model.changed({}, product, "stock", 3, selected);
  assert.equal(draft[product.id].changes.warehouse_id, "warehouse-1");
  assert.deepEqual(model.targetFor(product, { [product.id]: { offerId: "another", warehouseId: "" } }, draft), selected);
});

test("undoing offer changes preserves unrelated product changes", () => {
  let draft = model.changed({}, product, "name", "نام جدید", target);
  draft = model.changed(draft, product, "price", 1200, target);
  draft = model.changed(draft, product, "price", 1000, target);
  assert.deepEqual(draft[product.id].changes, { name: "نام جدید" });
});

test("CSV quotes text and neutralizes spreadsheet formulas", () => {
  assert.equal(model.csvValue('a"b'), '"a""b"');
  assert.equal(model.csvValue('=1+1'), '"\'=1+1"');
  assert.equal(model.csvValue('@SUM(A1)'), '"\'@SUM(A1)"');
  assert.equal(model.csvValue(1250), '"1250"');
});
