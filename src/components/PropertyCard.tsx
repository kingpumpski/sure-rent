"use client";

import Link from "next/link";
import { Bath, BedDouble, Building2, Heart, MapPin, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { formatMoney, isSearchable, type Property, useSureRent } from "@/lib/store";

export function PropertyCard({ property }: { property: Property }) {
  const { data, currentUser, updateData, addNotice } = useSureRent();
  const router = useRouter();
  const saved = Boolean(currentUser && data.favorites.some((favorite) => favorite.userId === currentUser.id && favorite.propertyId === property.id));

  if (!isSearchable(property, data.units)) return null;

  function toggleFavorite() {
    if (!currentUser) {
      router.push("/auth/sign-in?next=/properties");
      return;
    }
    updateData((current) => ({
      ...current,
      favorites: saved
        ? current.favorites.filter((favorite) => favorite.userId !== currentUser.id || favorite.propertyId !== property.id)
        : [...current.favorites, { userId: currentUser.id, propertyId: property.id, createdAt: new Date().toISOString() }],
    }));
    if (!saved) addNotice(currentUser.id, "Property saved", `${property.title} was added to your saved properties.`, "/account");
  }

  return (
    <article className="property-card">
      <div className="property-image" style={{ backgroundImage: `url(${property.image})` }}>
        <span className="property-tag"><ShieldCheck size={12} /> Verified · Vacant</span>
        <button className={saved ? "favorite active" : "favorite"} onClick={toggleFavorite} aria-label={saved ? "Remove saved property" : "Save property"}>
          <Heart size={17} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="property-body">
        <h3>{property.title}</h3>
        <p className="property-location"><MapPin size={15} /> {property.location}</p>
        <div className="property-meta">
          <span><BedDouble size={16} /> {property.bedrooms} Beds</span>
          <span><Bath size={16} /> {property.bathrooms} Baths</span>
          <span><Building2 size={16} /> {property.area}</span>
        </div>
        <div className="property-footer">
          <div><strong>{formatMoney(property.price)}</strong><span>{property.purpose === "sale" ? " asking price" : property.purpose === "lease" ? " / lease" : " / month"}</span></div>
          <Link href={`/properties/${property.id}`} className="details-link">View details</Link>
        </div>
      </div>
    </article>
  );
}
