export type ListingAvailability = "vacant" | "reserved" | "occupied";
export type ListingVerification = "pending" | "verified" | "rejected" | "suspended";
export type SearchableProperty = { id: string; verification: ListingVerification; availability: ListingAvailability };
export type SearchableUnit = { propertyId: string; status: ListingAvailability };

/** Public discovery rule for the local prototype. Production must enforce the equivalent rule in the database too. */
export function isSearchable(property: SearchableProperty, units: SearchableUnit[]): boolean {
  return property.verification === "verified" &&
    property.availability === "vacant" &&
    units.some((unit) => unit.propertyId === property.id && unit.status === "vacant");
}
