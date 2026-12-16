"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { House, MapPin, Search, X } from "lucide-react";
import { FormEvent, startTransition, useEffect, useMemo, useState } from "react";
import { PropertyCard } from "@/components/PropertyCard";
import { SelectMenu } from "@/components/SelectMenu";
import { formatNumber, ghanaRegions, isSearchable, matchesRegion, type Property, useSureRent } from "@/lib/store";

type Filters = { location: string; region: string; type: string; price: string; bedrooms: string; purpose: string };

const regionOptions = [{ value: "", label: "All regions" }, ...ghanaRegions.map((region) => ({ value: region, label: region }))];
const purposeOptions = [{ value: "rent", label: "Rent" }, { value: "sale", label: "Buy" }, { value: "commercial", label: "Commercial" }];
const typeOptions = [{ value: "", label: "All types" }, ...["Apartment", "House", "Townhouse", "Duplex"].map((type) => ({ value: type, label: type }))];
const priceOptions = [
  { value: "", label: "Any price" },
  { value: "0-2000", label: "Under GH₵2,000" },
  { value: "2000-5000", label: "GH₵2,000–5,000" },
  { value: "5000-100000000", label: "Above GH₵5,000" },
];
const bedroomOptions = [{ value: "", label: "Any" }, ...[1, 2, 3, 4].map((count) => ({ value: String(count), label: `${count}+` }))];
const sortOptions = [{ value: "recommended", label: "Recommended" }, { value: "price-low", label: "Price: low to high" }, { value: "price-high", label: "Price: high to low" }];

function getInitialFilters(): Filters {
  const query = new URLSearchParams(window.location.search);
  return {
    location: query.get("location") ?? "",
    region: query.get("region") ?? "",
    type: query.get("type") ?? "",
    price: query.get("price") ?? "",
    bedrooms: query.get("bedrooms") ?? "",
    purpose: query.get("purpose") ?? "rent",
  };
}

export default function PropertiesPage() {
  const { data } = useSureRent();
  const router = useRouter();
  const [filters, setFilters] = useState<Filters>({ location: "", region: "", type: "", price: "", bedrooms: "", purpose: "rent" });
  const [sort, setSort] = useState("recommended");
  const [mapView, setMapView] = useState<"roadmap" | "satellite">("roadmap");
  useEffect(() => {
    startTransition(() => setFilters(getInitialFilters()));
  }, []);
  const results = useMemo(() => {
    const filtered = data.properties.filter((property) => {
      if (!isSearchable(property, data.units)) return false;
      if (filters.purpose === "commercial" && property.type.toLowerCase() !== "commercial") return false;
      if (filters.purpose !== "commercial" && property.purpose !== filters.purpose) return false;
      if (filters.region && !matchesRegion(property.location, filters.region)) return false;
      if (filters.location && !property.location.toLowerCase().includes(filters.location.toLowerCase())) return false;
      if (filters.type && property.type.toLowerCase() !== filters.type.toLowerCase()) return false;
      if (filters.bedrooms && property.bedrooms < Number(filters.bedrooms)) return false;
      if (filters.price) {
        const [min, max] = filters.price.split("-").map(Number);
        if (property.price < min || property.price > max) return false;
      }
      return true;
    });
    return filtered.sort((a, b) => sort === "price-low" ? a.price - b.price : sort === "price-high" ? b.price - a.price : 0);
  }, [data.properties, data.units, filters, sort]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value) query.set(key, value); });
    router.replace(`/properties${query.size ? `?${query.toString()}` : ""}`);
  }

  function clearFilters() {
    setFilters({ location: "", region: "", type: "", price: "", bedrooms: "", purpose: "rent" });
    router.replace("/properties");
  }

  const availableMapItems: Property[] = results.slice(0, 6);
  const mapLocation = [filters.location.trim(), filters.region, "Ghana"].filter(Boolean).join(", ");
  const mapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapLocation)}&t=${mapView === "satellite" ? "k" : "m"}&z=12&output=embed`;
  const externalMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapLocation)}`;

  return (
    <main className="listing-page">
      <form className="listing-toolbar" onSubmit={applyFilters}>
        <label className="listing-search"><MapPin size={18}/><input value={filters.location} onChange={(event) => setFilters({ ...filters, location: event.target.value })} placeholder="Area, city or region" aria-label="Location"/></label>
        <div className="toolbar-select"><span>Looking to</span><SelectMenu ariaLabel="Looking to" options={purposeOptions} value={filters.purpose} onChange={(purpose) => setFilters({ ...filters, purpose })}/></div>
        <div className="toolbar-select"><span>Region</span><SelectMenu ariaLabel="Region" options={regionOptions} value={filters.region} onChange={(region) => setFilters({ ...filters, region })}/></div>
        <div className="toolbar-select"><span>Property type</span><SelectMenu ariaLabel="Property type" options={typeOptions} value={filters.type} onChange={(type) => setFilters({ ...filters, type })}/></div>
        <div className="toolbar-select"><span>Price range</span><SelectMenu ariaLabel="Price range" options={priceOptions} value={filters.price} onChange={(price) => setFilters({ ...filters, price })}/></div>
        <div className="toolbar-select"><span>Min bedrooms</span><SelectMenu ariaLabel="Minimum bedrooms" options={bedroomOptions} value={filters.bedrooms} onChange={(bedrooms) => setFilters({ ...filters, bedrooms })}/></div>
        <div className="toolbar-select"><span>Sort by</span><SelectMenu ariaLabel="Sort by" options={sortOptions} value={sort} onChange={setSort}/></div>
        <button aria-label="Search listings" className="listing-search-button" type="submit"><Search size={17}/><span>Search</span></button>
      </form>

      <section className="listing-content">
        <div className="listing-results">
          <div className="results-heading">
            <div><span>Verified and vacant only</span><strong>{results.length} available {results.length === 1 ? "property" : "properties"}</strong></div>
            <button type="button" className="clear-filter-button" onClick={clearFilters}><X size={14}/> Clear filters</button>
          </div>
          {results.length ? (
            <div className="property-grid listing-grid">{results.map((property) => <PropertyCard property={property} key={property.id}/>)}</div>
          ) : (
            <div className="empty-state"><House size={28}/><strong>No verified vacant properties match</strong><span>Occupied and unverified accommodation is intentionally excluded from search.</span><button className="secondary-button" onClick={clearFilters}>Clear search filters</button></div>
          )}
        </div>
        <aside className="map-panel" aria-label="Google Maps area view">
          <div className="map-panel-heading">
            <div className="map-view-switch" aria-label="Map style">
              <button aria-pressed={mapView === "roadmap"} className={mapView === "roadmap" ? "active" : ""} onClick={() => setMapView("roadmap")} type="button">Map</button>
              <button aria-pressed={mapView === "satellite"} className={mapView === "satellite" ? "active" : ""} onClick={() => setMapView("satellite")} type="button">Satellite</button>
            </div>
            <a href={externalMapUrl} target="_blank" rel="noopener noreferrer">Open Google Maps ↗</a>
          </div>
          <div className="map-caption"><strong>{filters.location || filters.region || "Ghana"}</strong><span>Area-level view. No exact addresses or property coordinates are published.</span></div>
          <div className="map-canvas"><iframe title={`Google Maps ${mapView} view of ${mapLocation}`} src={mapUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade"/></div>
          <div className="map-listing-heading"><strong>Available nearby</strong><span>Prices shown are listing prices, not map pins.</span></div>
          {availableMapItems.length > 0 && <div className="map-listing-strip">{availableMapItems.slice(0, 3).map((property) => <Link href={`/properties/${property.id}`} key={property.id}><span>{property.title}</span><strong>{property.purpose === "sale" ? `GH₵${formatNumber(property.price)} · sale` : `GH₵${formatNumber(property.price)} / month`}</strong></Link>)}</div>}
          {!availableMapItems.length && <span className="map-empty">No available listings in this area</span>}
        </aside>
      </section>
    </main>
  );
}
