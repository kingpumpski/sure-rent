import assert from "node:assert/strict";
import test from "node:test";
import { isSearchable } from "../src/lib/property-rules.ts";

const property = { id: "property-1", verification: "verified" as const, availability: "vacant" as const };

test("verified vacant property with a vacant unit is searchable", () => {
  assert.equal(isSearchable(property, [{ propertyId: "property-1", status: "vacant" }]), true);
});
test("unverified properties are never searchable", () => {
  assert.equal(isSearchable({ ...property, verification: "pending" }, [{ propertyId: "property-1", status: "vacant" }]), false);
});
test("reserved or occupied property summaries are not searchable", () => {
  assert.equal(isSearchable({ ...property, availability: "reserved" }, [{ propertyId: "property-1", status: "vacant" }]), false);
  assert.equal(isSearchable({ ...property, availability: "occupied" }, [{ propertyId: "property-1", status: "vacant" }]), false);
});
test("a vacant property with no vacant unit is not searchable", () => {
  assert.equal(isSearchable(property, [
    { propertyId: "property-1", status: "reserved" },
    { propertyId: "property-1", status: "occupied" },
  ]), false);
});
test("a vacant unit belonging to another property does not qualify", () => {
  assert.equal(isSearchable(property, [{ propertyId: "property-2", status: "vacant" }]), false);
});
