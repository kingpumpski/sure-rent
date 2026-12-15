"use client";

import Link from "next/link";
import { Bath, BedDouble, Building2, Heart, House, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

const listings = [
  ["Modern 3 Bedroom Apartment","East Legon, Accra","GH₵4,500","3","3","1,850 sq ft","https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85"],
  ["Luxury 4 Bedroom Townhouse","Cantonments, Accra","GH₵8,000","4","4","3,200 sq ft","https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=85"],
  ["Premium 2 Bedroom Apartment","Airport Residential","GH₵6,200","2","2","1,400 sq ft","https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=85"],
  ["Furnished 1 Bedroom Apartment","Osu, Accra","GH₵3,800","1","1","900 sq ft","https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85"],
  ["Contemporary Family House","Trasacco Valley","GH₵12,500","5","5","4,100 sq ft","https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=900&q=85"],
  ["Spacious 3 Bedroom Duplex","Labone, Accra","GH₵5,600","3","3","2,100 sq ft","https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=900&q=85"],
];

export default function PropertiesPage() {
  const [saved, setSaved] = useState<number[]>([]);

  return (
    <main className="listing-page">
      <header className="listing-header">
        <Link href="/" className="brand"><span className="brand-mark"><House size={20} /></span><span>Sure<span>Rent</span></span></Link>
        <nav><Link href="/properties" className="active">Buy</Link><Link href="/properties">Rent</Link><Link href="/properties">Sell</Link></nav>
        <div><Link href="/" className="outline-button">Home</Link><Link href="/dashboard" className="green-button">Dashboard</Link></div>
      </header>

      <section className="listing-toolbar">
        <div className="listing-search">
          <MapPin size={18} />
          <input defaultValue="Accra, Ghana" aria-label="Location" />
        </div>
        <button>Property type <span>⌄</span></button>
        <button>Price range <span>⌄</span></button>
        <button>Bedrooms <span>⌄</span></button>
        <button className="filter-button"><SlidersHorizontal size={16} /> Filters</button>
        <button className="listing-search-button"><Search size={18} /></button>
      </section>

      <section className="listing-content">
        <div className="listing-results">
          <div className="results-heading"><div><span>Properties in Accra</span><strong>1,248 properties found</strong></div><button>Most relevant <span>⌄</span></button></div>
          <div className="property-grid listing-grid">
            {listings.map((item, index) => (
              <article className="property-card" key={item[0]}>
                <div className="property-image" style={{backgroundImage:`url(${item[6]})`}}>
                  <span className="property-tag">Verified</span>
                  <button className={saved.includes(index)?"favorite active":"favorite"} onClick={() => setSaved(current => current.includes(index) ? current.filter(i => i !== index) : [...current,index])}>
                    <Heart size={17} fill={saved.includes(index)?"currentColor":"none"} />
                  </button>
                </div>
                <div className="property-body">
                  <h3>{item[0]}</h3>
                  <p className="property-location"><MapPin size={15}/>{item[1]}</p>
                  <div className="property-meta"><span><BedDouble size={16}/>{item[3]} Beds</span><span><Bath size={16}/>{item[4]} Baths</span><span><Building2 size={16}/>{item[5]}</span></div>
                  <div className="property-footer"><div><strong>{item[2]}</strong><span>/month</span></div><Link href={`/properties/${index+1}`} className="details-link">View details</Link></div>
                </div>
              </article>
            ))}
          </div>
        </div>
        <aside className="map-panel">
          <div className="map-watermark">Accra</div>
          <div className="map-road road-one"></div><div className="map-road road-two"></div><div className="map-road road-three"></div>
          {["GH₵4.5k","GH₵8k","GH₵6.2k","GH₵3.8k","GH₵12k","GH₵5.6k"].map((price,index) => <span className={`map-price map-price-${index+1}`} key={price}>{price}</span>)}
        </aside>
      </section>
    </main>
  );
}
