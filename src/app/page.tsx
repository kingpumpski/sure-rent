"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight, Building2, Check, House,
  MapPin, Search, ShieldCheck, Star,
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { PropertyCard } from "@/components/PropertyCard";
import { SelectMenu } from "@/components/SelectMenu";
import { ghanaRegions, isSearchable, useSureRent } from "@/lib/store";

const regionOptions = [{ value: "", label: "All regions" }, ...ghanaRegions.map((region) => ({ value: region, label: region }))];
const propertyTypeOptions = ["Apartment", "House", "Townhouse", "Duplex", "Commercial"].map((type) => ({ value: type, label: type }));
const priceOptions = [
  { value: "", label: "Any price" },
  { value: "0-2000", label: "Under GH₵2,000" },
  { value: "2000-5000", label: "GH₵2,000–5,000" },
  { value: "5000-100000000", label: "Above GH₵5,000" },
];

export default function Home() {
  const { data } = useSureRent();
  const router = useRouter();
  const [purpose, setPurpose] = useState("Rent");
  const [location, setLocation] = useState("");
  const [region, setRegion] = useState("");
  const [type, setType] = useState("");
  const [priceRange, setPriceRange] = useState("");
  const available = useMemo(() => data.properties.filter((property) => isSearchable(property, data.units)), [data.properties, data.units]);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (location.trim()) query.set("location", location.trim());
    if (region) query.set("region", region);
    if (type) query.set("type", type);
    if (priceRange) query.set("price", priceRange);
    query.set("purpose", purpose === "Buy" ? "sale" : purpose === "Commercial" ? "commercial" : "rent");
    router.push(`/properties?${query.toString()}`);
  }

  return (
    <main>
      <section className="hero">
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="hero-copy">
            <span className="eyebrow"><ShieldCheck size={15} /> Verified homes, available now</span>
            <h1>Find a place<br />you&apos;ll love to live.</h1>
            <p>Search verified, vacant homes and rooms from trusted property owners across Ghana.</p>
          </div>
          <div className="search-panel">
            <div className="purpose-tabs">
              {["Rent", "Buy", "Commercial"].map((item) => (
                <button key={item} className={purpose === item ? "active" : ""} onClick={() => setPurpose(item)}>{item}</button>
              ))}
            </div>
            <form className="search-fields" onSubmit={search}>
              <label className="field location-field"><span>Location</span><div><MapPin size={18} /><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Area, city or region" /></div></label>
              <div className="field"><span>Region</span><div className="field-control"><SelectMenu ariaLabel="Region" className="field-select-menu" options={regionOptions} value={region} onChange={setRegion}/></div></div>
              <div className="field"><span>Property type</span><div className="field-control"><House size={18}/><SelectMenu ariaLabel="Property type" className="field-select-menu" options={[{ value: "", label: "All types" }, ...propertyTypeOptions]} value={type} onChange={setType}/></div></div>
              <div className="field"><span>Price range</span><div className="field-control"><span className="cedi">GH₵</span><SelectMenu ariaLabel="Price range" className="field-select-menu" options={priceOptions} value={priceRange} onChange={setPriceRange}/></div></div>
              <button className="search-button" type="submit"><Search size={20} /><span>Search</span></button>
            </form>
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <div><strong>{available.length}</strong><span>Verified & vacant listings</span></div>
        <div><strong>16</strong><span>Regions covered</span></div>
        <div><strong>100%</strong><span>Availability checked</span></div>
        <div><strong>GH</strong><span>Built for Ghana</span></div>
      </section>

      <section className="section properties-section">
        <div className="section-heading">
          <div><span className="section-kicker">Verified & vacant right now</span><h2>Find your next home</h2></div>
          <Link href="/properties" className="view-all">View all available homes <ArrowRight size={17} /></Link>
        </div>
        {available.length ? <div className="property-grid">{available.slice(0, 3).map((property) => <PropertyCard key={property.id} property={property} />)}</div> : <div className="empty-state"><House size={28}/><strong>No vacant verified properties right now</strong><span>Try another location or check back later.</span></div>}
      </section>

      <section className="section category-section">
        <div className="section-heading centered"><div><span className="section-kicker">Explore homes</span><h2>Browse by property type</h2></div></div>
        <div className="category-grid">
          {[["Apartment", Building2], ["House", House], ["Townhouse", House], ["Commercial", Building2]].map(([label, Icon]) => {
            const count = available.filter((property) => property.type === label).length;
            const CategoryIcon = Icon;
            return <Link href={`/properties?type=${encodeURIComponent(String(label))}`} className="category-card" key={String(label)}><div className="category-icon"><CategoryIcon size={21}/></div><div><strong>{String(label)}s</strong><span>{count} verified & vacant</span></div><ArrowRight size={18}/></Link>;
          })}
        </div>
      </section>

      <section className="confidence-section">
        <div className="confidence-copy">
          <span className="section-kicker">The SureRent standard</span><h2>Verified first.<br/>Available always.</h2>
          <p>Listings stay searchable only while verification is current and the accommodation is confirmed vacant. Signed tenancy agreements automatically remove properties from search.</p>
          <div className="confidence-list">
            <div><span><Check/></span><div><strong>Owner and property review</strong><p>New submissions stay private until an officer verifies them.</p></div></div>
            <div><span><Check/></span><div><strong>Availability comes first</strong><p>Reserved and occupied accommodation is never searchable.</p></div></div>
            <div><span><Check/></span><div><strong>Clear tenancy records</strong><p>Written terms help owners and tenants keep track.</p></div></div>
          </div>
          <Link href="/about/verification" className="dark-button">How verification works <ArrowRight size={17}/></Link>
        </div>
        <div className="confidence-image"><div className="verification-card"><div className="verification-icon"><ShieldCheck/></div><div><strong>Verified & vacant</strong><span>Available to enquire</span></div><Star size={18} fill="currentColor"/></div></div>
      </section>

      <section className="owner-partner-section">
        <div><span className="section-kicker">For property owners</span><h2>Make every vacancy count.</h2><p>Reach people searching verified, available homes, then manage enquiries, occupancy and tenancy records in one place.</p>
          <div className="owner-partner-benefits"><span><Check size={15}/> Visibility only while vacant</span><span><Check size={15}/> Track rooms and reservations</span><span><Check size={15}/> Keep tenancy terms organised</span></div>
          <p className="owner-payment-note">Recommended model: optional owner tools plans plus a clearly disclosed, mutually agreed service fee per completed tenancy. Demo notice: SureRent does not collect rent or deduct fees here. Production payouts should use a licensed provider with compliant split settlement; SureRent should not hold pooled rent.</p>
        </div>
        <div className="owner-partner-actions"><Link href="/properties/new" className="primary-button">List your property <ArrowRight size={16}/></Link><Link href="/about/verification">See how listing review works</Link></div>
      </section>

      <footer>
        <div className="footer-brand"><Link href="/" className="brand light"><span className="brand-mark"><House size={20}/></span><span>Sure<span>Rent</span></span></Link><p>Verified properties. Fair prices.<br/>Secure accommodation.</p></div>
        <div className="footer-links">
          <div><strong>Explore</strong><Link href="/properties">Available homes</Link><Link href="/properties?type=Apartment">Apartments</Link><Link href="/properties?type=House">Houses</Link></div>
          <div><strong>Owners</strong><Link href="/properties/new">Submit a property</Link><Link href="/dashboard">Owner workspace</Link><Link href="/agreements">Agreements</Link></div>
          <div><strong>Support</strong><Link href="/complaints/new">Report an issue</Link><Link href="/reports">Reports</Link><Link href="/notifications">Notifications</Link></div>
        </div>
      </footer>
    </main>
  );
}
