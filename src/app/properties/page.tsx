"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { House, MapPin, Search, X } from "lucide-react";
import { FormEvent, startTransition, useEffect, useMemo, useState } from "react";
import { PropertyCard } from "@/components/PropertyCard";
import { formatNumber, isSearchable, type Property, useSureRent } from "@/lib/store";

type Filters = { location: string; type: string; price: string; bedrooms: string; purpose: string };

function getInitialFilters(): Filters {
  const query = new URLSearchParams(window.location.search);
  return {
    location: query.get("location") ?? "",
    type: query.get("type") ?? "",
    price: query.get("price") ?? "",
    bedrooms: query.get("bedrooms") ?? "",
    purpose: query.get("purpose") ?? "rent",
  };
}

export default function PropertiesPage() {
  const { data } = useSureRent();
  const router = useRouter();
  const [filters, setFilters] = useState<Filters>({ location: "", type: "", price: "", bedrooms: "", purpose: "rent" });
  const [sort, setSort] = useState("recommended");
  useEffect(() => {
    startTransition(() => setFilters(getInitialFilters()));
  }, []);
  const results = useMemo(() => {
    const filtered = data.properties.filter((property) => {
      if (!isSearchable(property, data.units)) return false;
      if (filters.purpose === "commercial" && property.type.toLowerCase() !== "commercial") return false;
      if (filters.purpose !== "commercial" && property.purpose !== filters.purpose) return false;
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
    setFilters({ location: "", type: "", price: "", bedrooms: "", purpose: "rent" });
    router.replace("/properties");
  }

  const availableMapItems: Property[] = results.slice(0, 6);

  return (
    <main className="listing-page">
      <form className="listing-toolbar" onSubmit={applyFilters}>
        <label className="listing-search"><MapPin size={18}/><input value={filters.location} onChange={(event) => setFilters({ ...filters, location: event.target.value })} placeholder="Area, city or region" aria-label="Location"/></label>
        <label className="toolbar-select"><span>Looking to</span><select value={filters.purpose} onChange={(event) => setFilters({ ...filters, purpose: event.target.value })}><option value="rent">Rent</option><option value="sale">Buy</option><option value="commercial">Commercial</option></select></label>
        <label className="toolbar-select"><span>Property type</span><select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}><option value="">All types</option><option>Apartment</option><option>House</option><option>Townhouse</option><option>Duplex</option></select></label>
        <label className="toolbar-select"><span>Price range</span><select value={filters.price} onChange={(event) => setFilters({ ...filters, price: event.target.value })}><option value="">Any price</option><option value="0-2000">Under GH₵2,000</option><option value="2000-5000">GH₵2,000–5,000</option><option value="5000-100000000">Above GH₵5,000</option></select></label>
        <label className="toolbar-select"><span>Min bedrooms</span><select value={filters.bedrooms} onChange={(event) => setFilters({ ...filters, bedrooms: event.target.value })}><option value="">Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option></select></label>
        <label className="toolbar-select"><span>Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recommended">Recommended</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label>
        <button className="listing-search-button" aria-label="Search"><Search size={18}/></button>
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
        <aside className="map-panel" aria-label="Illustrative map of search results">
          <div className="map-watermark">{filters.location || "Ghana"}</div><div className="map-road road-one"/><div className="map-road road-two"/><div className="map-road road-three"/>
          {availableMapItems.map((property, index) => <Link href={`/properties/${property.id}`} className={`map-price map-price-${index + 1}`} key={property.id} aria-label={`${property.title}, GH₵${formatNumber(property.price)}`}>GH₵{formatNumber(property.price)}</Link>)}
          {!availableMapItems.length && <span className="map-empty">No available listings in this area</span>}
        </aside>
      </section>
    </main>
  );
}
