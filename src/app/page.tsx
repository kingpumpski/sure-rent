"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bath,
  BedDouble,
  Building2,
  Check,
  ChevronDown,
  Heart,
  House,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { useState } from "react";

const properties = [
  {
    id: 1,
    title: "Modern 3 Bedroom Apartment",
    location: "East Legon, Accra",
    price: "GH₵4,500",
    period: "/month",
    beds: 3,
    baths: 3,
    area: "1,850 sq ft",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85",
    tag: "For Rent",
  },
  {
    id: 2,
    title: "Luxury 4 Bedroom Townhouse",
    location: "Cantonments, Accra",
    price: "GH₵8,000",
    period: "/month",
    beds: 4,
    baths: 4,
    area: "3,200 sq ft",
    image:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=85",
    tag: "For Rent",
  },
  {
    id: 3,
    title: "Premium 2 Bedroom Apartment",
    location: "Airport Residential, Accra",
    price: "GH₵6,200",
    period: "/month",
    beds: 2,
    baths: 2,
    area: "1,400 sq ft",
    image:
      "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=85",
    tag: "For Rent",
  },
];

export default function Home() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [purpose, setPurpose] = useState("Rent");
  const [favorites, setFavorites] = useState<number[]>([]);

  return (
    <main>
      <header className="header">
        <div className="nav-wrap">
          <Link href="/" className="brand" aria-label="SureRent home">
            <span className="brand-mark"><House size={20} strokeWidth={2.4} /></span>
            <span>Sure<span>Rent</span></span>
          </Link>

          <nav className={mobileOpen ? "nav-links open" : "nav-links"}>
            <Link href="/properties">Buy</Link>
            <Link href="/properties">Rent</Link>
            <Link href="/properties">Sell</Link>
            <Link href="/dashboard">Dashboard</Link>
          </nav>

          <div className="nav-actions">
            <button className="text-button">List a Property</button>
            <Link href="/dashboard" className="outline-button">Sign In</Link>
            <button
              className="mobile-menu"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="hero-copy">
            <span className="eyebrow"><ShieldCheck size={15} /> Ghana&apos;s trusted property marketplace</span>
            <h1>Find a place<br />you&apos;ll love to live.</h1>
            <p>Search verified homes and apartments from trusted property owners across Ghana.</p>
          </div>

          <div className="search-panel">
            <div className="purpose-tabs">
              {["Rent", "Buy", "Commercial"].map((item) => (
                <button
                  key={item}
                  className={purpose === item ? "active" : ""}
                  onClick={() => setPurpose(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <form className="search-fields" action="/properties">
              <label className="field location-field">
                <span>Location</span>
                <div><MapPin size={18} /><input name="location" placeholder="Area, city or region" /></div>
              </label>
              <label className="field">
                <span>Property type</span>
                <div><House size={18} /><select name="type" defaultValue="">
                  <option value="" disabled>All types</option>
                  <option>Apartment</option>
                  <option>House</option>
                  <option>Townhouse</option>
                  <option>Commercial</option>
                </select><ChevronDown size={16} /></div>
              </label>
              <label className="field">
                <span>Price range</span>
                <div><span className="cedi">GH₵</span><select name="price" defaultValue="">
                  <option value="" disabled>Any price</option>
                  <option>Under GH₵2,000</option>
                  <option>GH₵2,000 - GH₵5,000</option>
                  <option>Above GH₵5,000</option>
                </select><ChevronDown size={16} /></div>
              </label>
              <button className="search-button" type="submit" aria-label="Search properties">
                <Search size={20} />
                <span>Search</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <div><strong>12,500+</strong><span>Verified properties</span></div>
        <div><strong>8,200+</strong><span>Happy tenants</span></div>
        <div><strong>16</strong><span>Regions covered</span></div>
        <div><strong>98%</strong><span>Listing accuracy</span></div>
      </section>

      <section className="section properties-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">Handpicked for you</span>
            <h2>Featured properties</h2>
          </div>
          <Link href="/properties" className="view-all">View all properties <ArrowRight size={17} /></Link>
        </div>

        <div className="property-grid">
          {properties.map((property) => (
            <article className="property-card" key={property.id}>
              <div className="property-image" style={{ backgroundImage: `url(${property.image})` }}>
                <span className="property-tag">{property.tag}</span>
                <button
                  className={favorites.includes(property.id) ? "favorite active" : "favorite"}
                  onClick={() =>
                    setFavorites((current) =>
                      current.includes(property.id)
                        ? current.filter((id) => id !== property.id)
                        : [...current, property.id]
                    )
                  }
                  aria-label="Save property"
                >
                  <Heart size={17} fill={favorites.includes(property.id) ? "currentColor" : "none"} />
                </button>
              </div>
              <div className="property-body">
                <h3>{property.title}</h3>
                <p className="property-location"><MapPin size={15} /> {property.location}</p>
                <div className="property-meta">
                  <span><BedDouble size={16} /> {property.beds} Beds</span>
                  <span><Bath size={16} /> {property.baths} Baths</span>
                  <span><Building2 size={16} /> {property.area}</span>
                </div>
                <div className="property-footer">
                  <div><strong>{property.price}</strong><span>{property.period}</span></div>
                  <Link href={`/properties/${property.id}`} className="details-link">View details <ArrowRight size={15} /></Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section category-section">
        <div className="section-heading centered">
          <div>
            <span className="section-kicker">Explore homes</span>
            <h2>Browse by property type</h2>
          </div>
        </div>
        <div className="category-grid">
          {[
            ["Apartment", "Apartment", "2,480 properties"],
            ["House", "House", "1,860 properties"],
            ["Townhouse", "Townhouse", "840 properties"],
            ["Commercial", "Commercial", "620 properties"],
          ].map(([label, icon, count]) => (
            <Link href="/properties" className="category-card" key={label}>
              <div className="category-icon">
                {icon === "House" ? <House /> : icon === "Commercial" ? <Building2 /> : <Building2 />}
              </div>
              <div><strong>{label}s</strong><span>{count}</span></div>
              <ArrowRight size={18} />
            </Link>
          ))}
        </div>
      </section>

      <section className="confidence-section">
        <div className="confidence-copy">
          <span className="section-kicker">The SureRent standard</span>
          <h2>Properties you can<br />trust with confidence</h2>
          <p>Every listing is reviewed through a clear verification process for ownership, location and property details.</p>
          <div className="confidence-list">
            <div><span><Check /></span><div><strong>Identity & ownership checks</strong><p>Owners are verified before properties go live.</p></div></div>
            <div><span><Check /></span><div><strong>Physical property review</strong><p>Key listing details are confirmed through inspections.</p></div></div>
            <div><span><Check /></span><div><strong>Transparent pricing</strong><p>Agreed prices and property history stay visible.</p></div></div>
          </div>
          <Link href="/properties" className="dark-button">How verification works <ArrowRight size={17} /></Link>
        </div>
        <div className="confidence-image">
          <div className="verification-card">
            <div className="verification-icon"><ShieldCheck /></div>
            <div><strong>Verified Property</strong><span>All checks completed</span></div>
            <Star size={18} fill="currentColor" />
          </div>
        </div>
      </section>

      <footer>
        <div className="footer-brand">
          <Link href="/" className="brand light"><span className="brand-mark"><House size={20} /></span><span>Sure<span>Rent</span></span></Link>
          <p>Verified properties. Fair prices.<br />Secure accommodation.</p>
        </div>
        <div className="footer-links">
          <div><strong>Explore</strong><Link href="/properties">Buy</Link><Link href="/properties">Rent</Link><Link href="/properties">Commercial</Link></div>
          <div><strong>Company</strong><Link href="/dashboard">About</Link><Link href="/dashboard">For Owners</Link><Link href="/dashboard">Contact</Link></div>
          <div><strong>Support</strong><Link href="/dashboard">Help Centre</Link><Link href="/dashboard">Safety</Link><Link href="/dashboard">Complaints</Link></div>
        </div>
      </footer>
    </main>
  );
}
