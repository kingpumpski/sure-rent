import Link from "next/link";
import { ArrowLeft, Bath, BedDouble, Heart, House, MapPin, ShieldCheck } from "lucide-react";

export default function PropertyDetailPage() {
  return (
    <main className="detail-page">
      <header className="listing-header">
        <Link href="/" className="brand"><span className="brand-mark"><House size={20}/></span><span>Sure<span>Rent</span></span></Link>
        <nav><Link href="/properties">Buy</Link><Link href="/properties" className="active">Rent</Link><Link href="/properties">Sell</Link></nav>
        <div><Link href="/dashboard" className="outline-button">Sign In</Link><Link href="/dashboard" className="green-button">Dashboard</Link></div>
      </header>
      <section className="detail-content">
        <Link href="/properties" className="back-link"><ArrowLeft size={16}/> Back to properties</Link>
        <div className="detail-layout">
          <div className="detail-main">
            <div className="detail-image">
              <button><Heart size={18}/></button>
              <span><ShieldCheck size={15}/> Verified property</span>
            </div>
            <div className="detail-info">
              <div><span className="detail-kicker">Apartment for rent</span><h1>Modern 3 Bedroom Apartment</h1><p><MapPin size={16}/> East Legon, Accra, Ghana</p></div>
              <div className="detail-price"><strong>GH₵4,500</strong><span>/ month</span></div>
            </div>
            <div className="detail-specs"><span><BedDouble/>3 Bedrooms</span><span><Bath/>3 Bathrooms</span><span><House/>1,850 sq ft</span></div>
            <div className="detail-description"><h2>About this property</h2><p>A beautifully finished modern apartment in one of Accra&apos;s most desirable residential communities. The property offers generous living spaces, secure parking, reliable utilities and a calm neighbourhood setting.</p></div>
          </div>
          <aside className="booking-card">
            <span>Request a viewing</span>
            <h3>Interested in this property?</h3>
            <label>Preferred date<input type="date"/></label>
            <label>Your phone number<input placeholder="+233 55 000 0000"/></label>
            <button>Request viewing</button>
            <button className="message-owner">Message owner</button>
            <small>Reference: SR-ACC-0001</small>
          </aside>
        </div>
      </section>
    </main>
  );
}
