"use client";

import Link from "next/link";
import { Building2, ChevronDown, CircleDollarSign, House, LayoutDashboard, MessageSquare, Settings, ShieldCheck, Users } from "lucide-react";

export default function DashboardPage() {
  return (
    <main className="dashboard-page">
      <aside className="dashboard-sidebar">
        <Link href="/" className="brand light"><span className="brand-mark"><House size={20}/></span><span>Sure<span>Rent</span></span></Link>
        <nav>
          <Link href="/dashboard" className="active"><LayoutDashboard size={18}/>Overview</Link>
          <Link href="/dashboard"><Building2 size={18}/>Properties</Link>
          <Link href="/dashboard"><Users size={18}/>Enquiries</Link>
          <Link href="/dashboard"><ShieldCheck size={18}/>Verifications</Link>
          <Link href="/dashboard"><CircleDollarSign size={18}/>Payments</Link>
          <Link href="/dashboard"><MessageSquare size={18}/>Complaints</Link>
        </nav>
        <div className="sidebar-bottom"><Link href="/dashboard"><Settings size={18}/>Settings</Link><div className="user-chip"><span>KA</span><div><strong>Kofi Asante</strong><small>Property Owner</small></div></div></div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header"><div><span>Monday, 15 December</span><h1>Good morning, Kofi</h1></div><div className="dashboard-actions"><button>+ Add Property</button><span className="avatar">KA</span></div></header>
        <div className="dashboard-grid">
          <article className="metric-card"><span className="metric-icon"><Building2 /></span><div><p>Total Properties</p><strong>12</strong><small><b>+2</b> this month</small></div></article>
          <article className="metric-card"><span className="metric-icon"><ShieldCheck /></span><div><p>Verified Listings</p><strong>9</strong><small><b>75%</b> verification rate</small></div></article>
          <article className="metric-card"><span className="metric-icon"><Users /></span><div><p>Total Enquiries</p><strong>48</strong><small><b>+8</b> this week</small></div></article>
          <article className="metric-card"><span className="metric-icon"><CircleDollarSign /></span><div><p>Monthly Income</p><strong>GH₵38.4k</strong><small><b>+12%</b> from last month</small></div></article>
        </div>

        <div className="dashboard-panels">
          <article className="chart-panel">
            <div className="panel-heading"><div><span>Performance</span><h2>Listing overview</h2></div><button>Last 6 months <ChevronDown size={14}/></button></div>
            <div className="chart">
              <div className="chart-lines"><i/><i/><i/><i/></div>
              {[48,62,55,76,68,88].map((height,index)=><div className="bar-wrap" key={index}><div className="bar" style={{height:`${height}%`}}/><span>{["Jul","Aug","Sep","Oct","Nov","Dec"][index]}</span></div>)}
            </div>
          </article>
          <article className="activity-panel">
            <div className="panel-heading"><div><span>Recent</span><h2>Activity</h2></div><button>View all</button></div>
            <div className="activity-list">
              {[["New enquiry","Ama Mensah enquired about East Legon Apartment","12 min"],["Viewing confirmed","Viewing scheduled for 16 Dec, 10:30 AM","1 hr"],["Verification complete","Cantonments Townhouse is now verified","3 hrs"],["Payment received","GH₵4,500 rent payment received","Yesterday"]].map((item,index)=><div key={item[0]}><span className={`activity-dot dot-${index}`}/><div><strong>{item[0]}</strong><p>{item[1]}</p></div><small>{item[2]}</small></div>)}
            </div>
          </article>
        </div>

        <article className="table-panel">
          <div className="panel-heading"><div><span>Portfolio</span><h2>Recent properties</h2></div><button>View all</button></div>
          <table><thead><tr><th>Property</th><th>Location</th><th>Status</th><th>Enquiries</th><th>Price</th></tr></thead><tbody>
            {[
              ["Modern 3 Bedroom Apartment","East Legon","Verified","18","GH₵4,500"],
              ["Luxury Townhouse","Cantonments","Verified","12","GH₵8,000"],
              ["2 Bedroom Duplex","Labone","In review","7","GH₵5,600"],
            ].map(row=><tr key={row[0]}><td><span className="table-thumb"/><strong>{row[0]}</strong></td><td>{row[1]}</td><td><span className={row[2]==="Verified"?"status verified":"status review"}>{row[2]}</span></td><td>{row[3]}</td><td><strong>{row[4]}</strong></td></tr>)}
          </tbody></table>
        </article>
      </section>
    </main>
  );
}
