"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  useState,
  type ReactNode,
} from "react";
import type { User as SupabaseAuthUser } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type Role = "owner" | "tenant" | "officer" | "finance";
export type VerificationStatus = "pending" | "verified" | "rejected" | "suspended";
export type Availability = "vacant" | "reserved" | "occupied";
export type ListingPurpose = "rent" | "sale" | "lease";

export const ghanaRegions = [
  "Ahafo",
  "Ashanti",
  "Bono",
  "Bono East",
  "Central",
  "Eastern",
  "Greater Accra",
  "North East",
  "Northern",
  "Oti",
  "Savannah",
  "Upper East",
  "Upper West",
  "Volta",
  "Western",
  "Western North",
];

const regionLocationTerms: Record<string, string[]> = {
  Ahafo: ["goaso", "kenyasi"],
  Ashanti: ["kumasi", "obuasi", "ejisu", "mampong"],
  Bono: ["sunyani", "berekum", "dormaa"],
  "Bono East": ["techiman", "kintampo", "atebubu"],
  Central: ["cape coast", "winneba", "elmina", "kasoa"],
  Eastern: ["koforidua", "nkawkaw", "akosombo", "nsawam"],
  "Greater Accra": ["accra", "tema", "madina", "tshie", "teshie", "legon", "osu", "labone", "cantonments"],
  "North East": ["nalerigu", "gambaga"],
  Northern: ["tamale", "yendi", "savelugu"],
  Oti: ["dambai", "nkwanta"],
  Savannah: ["damongo", "bole"],
  "Upper East": ["bolgatanga", "navrongo", "bawku"],
  "Upper West": ["wa", "lawra", "tumu"],
  Volta: ["ho", "keta", "aflao", "hohoe"],
  Western: ["sekondi", "takoradi", "tarkwa", "axim"],
  "Western North": ["sefwi", "bibiani", "enchi"],
};

export function matchesRegion(location: string, region: string) {
  if (!region) return true;
  const normalizedLocation = location.toLowerCase();
  const terms = [region.toLowerCase(), ...(regionLocationTerms[region] ?? [])];
  return terms.some((term) => normalizedLocation.includes(term));
}

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  createdAt: string;
};

export type Property = {
  id: string;
  ownerId: string;
  title: string;
  type: string;
  purpose: ListingPurpose;
  location: string;
  digitalAddress?: string;
  region?: string;
  town?: string;
  suburb?: string;
  landmarks?: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  area: string;
  image: string;
  description: string;
  verification: VerificationStatus;
  availability: Availability;
  createdAt: string;
  updatedAt?: string;
  availableFrom?: string;
  verifiedAt?: string;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
};

export type Notice = {
  id: string;
  userId: string;
  title: string;
  message: string;
  href: string;
  createdAt: string;
  readAt?: string;
};

export type Agreement = {
  id: string;
  propertyId: string;
  unitId: string;
  ownerId: string;
  tenantId: string;
  ownerName: string;
  tenantName: string;
  monthlyRent: number;
  deposit: number;
  startDate: string;
  endDate: string;
  terms: string;
  ownerSignature: string;
  tenantSignature: string;
  status: "pending_tenant" | "signed" | "ended";
  createdAt: string;
};

export type Complaint = {
  id: string;
  userId: string;
  propertyId?: string;
  category: string;
  description: string;
  status: "Open" | "Under review" | "Resolved";
  createdAt: string;
  history: { status: "Open" | "Under review" | "Resolved"; actorId: string; note: string; at: string }[];
};

export type ViewingRequest = {
  id: string;
  propertyId: string;
  requesterId: string;
  ownerId: string;
  preferredDate: string;
  message: string;
  status: "Requested" | "Confirmed" | "Declined";
  createdAt: string;
};

export type SavedFavorite = {
  userId: string;
  propertyId: string;
  createdAt: string;
};

export type AccommodationUnit = {
  id: string;
  propertyId: string;
  label: string;
  kind: "home" | "unit" | "room" | "bed";
  price: number;
  status: Availability;
  agreementId?: string;
};

export type SureRentData = {
  users: User[];
  currentUserId: string | null;
  properties: Property[];
  units: AccommodationUnit[];
  notifications: Notice[];
  agreements: Agreement[];
  complaints: Complaint[];
  viewings: ViewingRequest[];
  favorites: SavedFavorite[];
};

const STORAGE_KEY = "surerent.local-demo.v1";
const DEMO_CREATED_AT = "2026-01-01T00:00:00.000Z";
const propertyImages = [
  "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=900&q=85",
];

const today = () => new Date().toISOString();
const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function createInitialData(): SureRentData {
  const users: User[] = [
    { id: "demo-owner", name: "Kofi Asante", email: "owner@surerent.demo", phone: "+233 55 000 0000", role: "owner", createdAt: DEMO_CREATED_AT },
    { id: "demo-tenant", name: "Ama Mensah", email: "tenant@surerent.demo", phone: "+233 24 000 0000", role: "tenant", createdAt: DEMO_CREATED_AT },
    { id: "demo-officer", name: "Akosua Owusu", email: "officer@surerent.demo", phone: "+233 20 000 0000", role: "officer", createdAt: DEMO_CREATED_AT },
    { id: "demo-finance", name: "Nana Asare", email: "finance@surerent.demo", phone: "+233 50 000 0000", role: "finance", createdAt: DEMO_CREATED_AT },
  ];
  const rows = [
    ["Modern 3 Bedroom Apartment", "Apartment", "East Legon, Accra", 4500, 3, 3, "1,850 sq ft"],
    ["Luxury 4 Bedroom Townhouse", "Townhouse", "Cantonments, Accra", 8000, 4, 4, "3,200 sq ft"],
    ["Premium 2 Bedroom Apartment", "Apartment", "Airport Residential, Accra", 6200, 2, 2, "1,400 sq ft"],
    ["Furnished 1 Bedroom Apartment", "Apartment", "Osu, Accra", 3800, 1, 1, "900 sq ft"],
    ["Contemporary Family House", "House", "Trasacco Valley, Accra", 12500, 5, 5, "4,100 sq ft"],
    ["Spacious 3 Bedroom Duplex", "Duplex", "Labone, Accra", 5600, 3, 3, "2,100 sq ft"],
  ] as const;
  const properties: Property[] = rows.map((row, index) => ({
    id: `SR-ACC-${String(index + 1).padStart(4, "0")}`,
    ownerId: "demo-owner",
    title: row[0],
    type: row[1],
    purpose: "rent",
    location: row[2],
    price: row[3],
    bedrooms: row[4],
    bathrooms: row[5],
    area: row[6],
    image: propertyImages[index],
    description: "A well-maintained property in a convenient neighbourhood. Contact the verified owner to arrange a viewing and confirm current availability.",
    verification: "verified",
    availability: index === 5 ? "occupied" : "vacant",
    createdAt: DEMO_CREATED_AT,
    verifiedAt: DEMO_CREATED_AT,
  }));
  const units: AccommodationUnit[] = properties.map((property) => ({
      id: `${property.id}-home`,
      propertyId: property.id,
      label: property.type === "Apartment" ? "Entire apartment" : "Entire property",
      kind: "home" as const,
      price: property.price,
      status: property.availability,
    }));
  return {
    users,
    currentUserId: null,
    properties,
    units,
    notifications: [
      { id: "notice-demo-1", userId: "demo-owner", title: "Welcome to SureRent", message: "Your local demo owner workspace is ready. New properties require an officer review before they can be listed.", href: "/dashboard", createdAt: DEMO_CREATED_AT },
      { id: "notice-demo-2", userId: "demo-officer", title: "Verification queue ready", message: "Review pending owner submissions before they appear in property search.", href: "/review", createdAt: DEMO_CREATED_AT },
    ],
    agreements: [],
    complaints: [],
    viewings: [],
    favorites: [],
  };
}

const serverSnapshot = createInitialData();
let storeSnapshot = serverSnapshot;
let storeHydrated = false;
const storeListeners = new Set<() => void>();

function notifyStoreListeners() {
  storeListeners.forEach((listener) => listener());
}

function readStoredData(): SureRentData {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return storeSnapshot;
  const parsed = JSON.parse(saved) as Partial<SureRentData>;
  const initial = createInitialData();
  const storedUsers = Array.isArray(parsed.users) && parsed.users.length ? parsed.users : initial.users;
  const demoFinanceUser = initial.users.find((user) => user.role === "finance");
  const users = demoFinanceUser && !storedUsers.some((user) => user.role === "finance")
    ? [...storedUsers, demoFinanceUser]
    : storedUsers;
  const properties = (Array.isArray(parsed.properties) ? parsed.properties : initial.properties).map((property) => ({
    ...property,
    purpose: property.purpose || "rent",
  }));
  const savedUnits = Array.isArray(parsed.units) ? parsed.units : [];
  const favorites = Array.isArray(parsed.favorites)
    ? parsed.favorites.filter((favorite): favorite is SavedFavorite =>
      typeof favorite === "object" &&
      favorite !== null &&
      "userId" in favorite &&
      "propertyId" in favorite &&
      "createdAt" in favorite,
    )
    : [];
  const units: AccommodationUnit[] = savedUnits.length
    ? savedUnits
    : properties.map((property) => ({
      id: `${property.id}-legacy-unit`,
      propertyId: property.id,
      label: property.type === "Apartment" ? "Entire apartment" : "Entire property",
      kind: "home" as const,
      price: property.price,
      status: property.availability,
    }));
  return {
    ...initial,
    ...parsed,
    users,
    properties,
    units,
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications : initial.notifications,
    agreements: Array.isArray(parsed.agreements) ? parsed.agreements : [],
    complaints: Array.isArray(parsed.complaints) ? parsed.complaints.map((complaint) => ({
      ...complaint,
      history: Array.isArray(complaint.history) ? complaint.history : [{ status: complaint.status, actorId: complaint.userId, note: "Report submitted.", at: complaint.createdAt }],
    })) : [],
    viewings: Array.isArray(parsed.viewings) ? parsed.viewings : [],
    favorites,
  };
}

function syncFromAnotherTab(event: StorageEvent) {
  if (event.key !== STORAGE_KEY) return;
  try {
    storeSnapshot = event.newValue ? readStoredData() : createInitialData();
    notifyStoreListeners();
  } catch (error) {
    console.error("Could not sync SureRent data between tabs.", error);
  }
}

function subscribeToStore(listener: () => void) {
  storeListeners.add(listener);
  window.addEventListener("storage", syncFromAnotherTab);
  return () => {
    storeListeners.delete(listener);
    window.removeEventListener("storage", syncFromAnotherTab);
  };
}

const getStoreSnapshot = () => storeSnapshot;
const getHydrationSnapshot = () => storeHydrated;
const getServerDataSnapshot = () => serverSnapshot;
const getServerHydrationSnapshot = () => false;

type StoreContextValue = {
  data: SureRentData;
  hydrated: boolean;
  currentUser: User | null;
  updateData: (updater: (current: SureRentData) => SureRentData) => void;
  addNotice: (userId: string, title: string, message: string, href?: string) => void;
  announceAvailableProperty: (property: Property) => void;
  refreshCloudData: () => void;
  signIn: (user: User) => void;
  signOut: () => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const localData = useSyncExternalStore(subscribeToStore, getStoreSnapshot, getServerDataSnapshot);
  const hydrated = useSyncExternalStore(subscribeToStore, getHydrationSnapshot, getServerHydrationSnapshot);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudRefreshVersion, setCloudRefreshVersion] = useState(0);
  const [cloudProperties, setCloudProperties] = useState<Property[]>([]);
  const [cloudUnits, setCloudUnits] = useState<AccommodationUnit[]>([]);
  const cloudAuthConfigured = isSupabaseConfigured();

  useEffect(() => {
    if (storeHydrated) return;
    try {
      storeSnapshot = readStoredData();
    } catch (error) {
      console.error("Could not read SureRent local demo data.", error);
    }
    storeHydrated = true;
    notifyStoreListeners();
  }, []);

  useEffect(() => {
    const client = createSupabaseBrowserClient();
    if (!client) return;
    const supabaseClient = client as NonNullable<typeof client>;

    let active = true;

    async function syncAuthenticatedUser(authUser: SupabaseAuthUser | null) {
      if (!authUser) {
        if (active) setCloudUser(null);
        return;
      }

      const [profileResult, grantsResult] = await Promise.all([
        supabaseClient
          .from("profiles")
          .select("full_name, phone, account_type")
          .eq("id", authUser.id)
          .maybeSingle(),
        supabaseClient
          .from("role_grants")
          .select("role")
          .eq("user_id", authUser.id)
          .eq("scope_type", "platform")
          .is("scope_id", null)
          .is("revoked_at", null)
          .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`),
      ]);

      if (!active) return;
      const grantedRoles = (grantsResult.data ?? []).map((grant) => grant.role as string);
      const role: Role = grantedRoles.includes("platform_admin") || grantedRoles.includes("officer")
        ? "officer"
        : grantedRoles.includes("finance")
          ? "finance"
          : profileResult.data?.account_type === "owner"
            ? "owner"
            : "tenant";

      setCloudUser({
        id: authUser.id,
        name: profileResult.data?.full_name || authUser.email?.split("@")[0] || "SureRent user",
        email: authUser.email ?? "",
        phone: profileResult.data?.phone ?? "",
        role,
        createdAt: authUser.created_at,
      });
    }

    void supabaseClient.auth.getUser().then(({ data: authData, error }) => {
      if (!error) void syncAuthenticatedUser(authData.user);
    });

    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((_event, session) => {
      void syncAuthenticatedUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!cloudAuthConfigured) return;
    const client = createSupabaseBrowserClient();
    if (!client) return;
    const supabaseClient = client as NonNullable<typeof client>;

    let active = true;

    async function loadCloudProperties() {
      const { data: publicRows, error: publicError } = await supabaseClient
        .from("public_property_listings")
        .select("*")
        .order("created_at", { ascending: false });

      if (!active) return;
      if (publicError) {
        console.error("SureRent public property listings could not be loaded.");
        return;
      }

      const propertyMap = new Map<string, Property>();
      const unitMap = new Map<string, AccommodationUnit>();

      for (const row of publicRows ?? []) {
        if (!row.property_id || !row.unit_id || propertyMap.has(row.property_id) && unitMap.has(row.unit_id)) continue;
        if (!propertyMap.has(row.property_id)) {
          propertyMap.set(row.property_id, {
            id: row.property_id,
            ownerId: "",
            title: row.title ?? "Property listing",
            type: row.property_type ?? "Property",
            purpose: row.purpose ?? "rent",
            location: [row.suburb, row.town, row.region].filter(Boolean).join(", "),
            region: row.region ?? undefined,
            town: row.town ?? undefined,
            suburb: row.suburb ?? undefined,
            landmarks: row.landmarks ?? undefined,
            price: Number(row.asking_price ?? 0),
            bedrooms: Number(row.bedrooms ?? 0),
            bathrooms: Number(row.bathrooms ?? 0),
            area: row.floor_area_sqm ? `${row.floor_area_sqm} sqm` : "Property",
            image: row.image_url ?? propertyImages[0],
            description: row.description ?? "",
            verification: "verified",
            availability: "vacant",
            createdAt: row.created_at ?? today(),
          });
        }
        unitMap.set(row.unit_id, {
          id: row.unit_id,
          propertyId: row.property_id,
          label: row.unit_label ?? "Available unit",
          kind: (row.unit_type ?? "home") as AccommodationUnit["kind"],
          price: Number(row.unit_price ?? row.asking_price ?? 0),
          status: "vacant",
        });
      }

      if (cloudUser && (cloudUser.role === "owner" || cloudUser.role === "officer")) {
        const [propertyResult, unitResult, privateDetailsResult] = await Promise.all([
          supabaseClient
            .from("properties")
            .select("id, owner_id, title, description, property_type, purpose, region, town, suburb, landmarks, price, bedrooms, bathrooms, floor_area_sqm, image_url, status, created_at, updated_at")
            .order("created_at", { ascending: false }),
          supabaseClient
            .from("property_units")
            .select("id, property_id, label, unit_type, price, status"),
          supabaseClient
            .from("property_private_details")
            .select("property_id, digital_address, review_note, reviewed_by, reviewed_at"),
        ]);

        if (!active) return;
        if (propertyResult.error || unitResult.error || privateDetailsResult.error) {
          console.error("Owner/reviewer property records could not be loaded.");
        } else {
          const ownedUnits = unitResult.data ?? [];
          const privateDetails = new Map((privateDetailsResult.data ?? []).map((detail) => [detail.property_id, detail]));
          for (const row of ownedUnits) {
            unitMap.set(row.id, {
              id: row.id,
              propertyId: row.property_id,
              label: row.label,
              kind: row.unit_type as AccommodationUnit["kind"],
              price: Number(row.price),
              status: row.status,
            });
          }

          for (const row of propertyResult.data ?? []) {
            const relatedUnits = ownedUnits.filter((unit) => unit.property_id === row.id);
            const availability: Availability = relatedUnits.some((unit) => unit.status === "vacant")
              ? "vacant"
              : relatedUnits.some((unit) => unit.status === "reserved")
                ? "reserved"
                : "occupied";
            propertyMap.set(row.id, {
              id: row.id,
              ownerId: row.owner_id,
              title: row.title,
              type: row.property_type,
              purpose: row.purpose,
              location: [row.suburb, row.town, row.region].filter(Boolean).join(", "),
              region: row.region,
              town: row.town,
              suburb: row.suburb ?? undefined,
              landmarks: row.landmarks ?? undefined,
              digitalAddress: privateDetails.get(row.id)?.digital_address ?? undefined,
              reviewNote: privateDetails.get(row.id)?.review_note ?? undefined,
              reviewedBy: privateDetails.get(row.id)?.reviewed_by ?? undefined,
              reviewedAt: privateDetails.get(row.id)?.reviewed_at ?? undefined,
              price: Number(row.price),
              bedrooms: row.bedrooms,
              bathrooms: Number(row.bathrooms),
              area: row.floor_area_sqm ? `${row.floor_area_sqm} sqm` : `${relatedUnits.length} units`,
              image: row.image_url ?? propertyImages[0],
              description: row.description,
              verification: row.status === "approved" ? "verified" : row.status === "rejected" ? "rejected" : row.status === "suspended" ? "suspended" : "pending",
              availability,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              verifiedAt: privateDetails.get(row.id)?.reviewed_at ?? undefined,
            });
          }
        }
      }

      if (active) {
        setCloudProperties([...propertyMap.values()]);
        setCloudUnits([...unitMap.values()]);
      }
    }

    void loadCloudProperties();
    return () => { active = false; };
  }, [cloudAuthConfigured, cloudRefreshVersion, cloudUser]);

  const currentUser = useMemo(
    () => cloudAuthConfigured
      ? cloudUser
      : localData.users.find((user) => user.id === localData.currentUserId) ?? null,
    [cloudAuthConfigured, cloudUser, localData.currentUserId, localData.users],
  );

  const data = useMemo(() => cloudAuthConfigured
    ? {
        ...localData,
        users: currentUser ? [currentUser] : [],
        currentUserId: currentUser?.id ?? null,
        properties: cloudProperties,
        units: cloudUnits,
        notifications: [],
        agreements: [],
        complaints: [],
        viewings: [],
        favorites: [],
      }
    : localData, [cloudAuthConfigured, cloudProperties, cloudUnits, currentUser, localData]);

  const refreshCloudData = useCallback(() => {
    setCloudRefreshVersion((version) => version + 1);
  }, []);

  const updateData = useCallback((updater: (current: SureRentData) => SureRentData) => {
    const updated = updater(storeSnapshot);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      console.error("Could not save SureRent local demo data.", error);
      throw new Error("Your browser could not save this change. Check available local storage and try again.");
    }
    storeSnapshot = updated;
    storeHydrated = true;
    notifyStoreListeners();
  }, []);

  const addNotice = useCallback((userId: string, title: string, message: string, href = "/notifications") => {
    updateData((current) => ({
      ...current,
      notifications: [
        { id: makeId("N"), userId, title, message, href, createdAt: today() },
        ...current.notifications,
      ],
    }));
  }, [updateData]);

  const announceAvailableProperty = useCallback((property: Property) => {
    if (!isSearchable(property, storeSnapshot.units)) return;
    const tenants = storeSnapshot.users.filter((user) => user.role === "tenant");
    if (!tenants.length) return;
    const params = new URLSearchParams({
      location: property.suburb || property.location,
      purpose: property.purpose,
    });
    if (property.region) params.set("region", property.region);
    const purposeLabel = property.purpose === "sale" ? "for sale" : property.purpose === "lease" ? "for lease" : "for rent";
    const priceLabel = property.purpose === "sale"
      ? `Asking price GH₵${formatNumber(property.price)}.`
      : `From GH₵${formatNumber(property.price)} per month.`;
    const createdAt = today();
    const notices: Notice[] = tenants.map((tenant) => ({
      id: makeId("N"),
      userId: tenant.id,
      title: `New verified property ${purposeLabel}`,
      message: `${property.title} in ${property.location} is now verified and available. ${priceLabel}`,
      href: `/properties?${params.toString()}`,
      createdAt,
    }));
    updateData((current) => ({ ...current, notifications: [...notices, ...current.notifications] }));
  }, [updateData]);

  const signIn = useCallback((user: User) => {
    updateData((current) => ({
      ...current,
      users: current.users.some((existing) => existing.id === user.id)
        ? current.users
        : [...current.users, user],
      currentUserId: user.id,
    }));
  }, [updateData]);

  const signOut = useCallback(() => {
    updateData((current) => ({ ...current, currentUserId: null }));
  }, [updateData]);

  useEffect(() => {
    if (!hydrated) return;
    const now = new Date();
    const todayDate = now.toISOString().slice(0, 10);
    const unstarted = data.agreements
      .filter((agreement) => agreement.status === "signed" && agreement.startDate > todayDate)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
    const needsActivation = data.agreements.some((agreement) =>
      agreement.status === "signed" &&
      agreement.startDate <= todayDate &&
      data.units.some((unit) => unit.id === agreement.unitId && unit.status === "reserved"),
    );
    if (!unstarted && !needsActivation) return;
    let timer: number;
    const activateDueAgreements = () => {
      const date = new Date().toISOString().slice(0, 10);
      const activating = storeSnapshot.agreements.filter((agreement) =>
        agreement.status === "signed" &&
        agreement.startDate <= date &&
        storeSnapshot.units.some((unit) => unit.id === agreement.unitId && unit.status === "reserved"),
      );
      if (!activating.length) {
        timer = window.setTimeout(activateDueAgreements, 24 * 60 * 60 * 1000);
        return;
      }
      updateData((current) => {
        const dueUnitIds = new Set(activating.map((agreement) => agreement.unitId));
        const units = current.units.map((unit) => dueUnitIds.has(unit.id) ? { ...unit, status: "occupied" as const } : unit);
        const propertyIds = new Set(activating.map((agreement) => agreement.propertyId));
        return {
          ...current,
          units,
          properties: current.properties.map((property) => {
            if (!propertyIds.has(property.id)) return property;
            const propertyUnits = units.filter((unit) => unit.propertyId === property.id);
            return {
              ...property,
              availability: propertyUnits.some((unit) => unit.status === "vacant")
                ? "vacant" as const
                : propertyUnits.some((unit) => unit.status === "reserved")
                  ? "reserved" as const
                  : "occupied" as const,
            };
          }),
        };
      });
      activating.forEach((agreement) => {
        addNotice(agreement.ownerId, "Tenancy period started", `The agreed term for ${agreement.id} has started.`, `/agreements/${agreement.id}`);
        addNotice(agreement.tenantId, "Tenancy period started", `Your agreed term for ${agreement.id} has started.`, `/agreements/${agreement.id}`);
      });
    };
    const untilStart = unstarted
      ? Math.max(0, new Date(`${unstarted.startDate}T00:00:00`).getTime() - now.getTime())
      : 0;
    timer = window.setTimeout(activateDueAgreements, Math.min(untilStart, 24 * 60 * 60 * 1000));
    return () => window.clearTimeout(timer);
  }, [data.agreements, data.units, hydrated, updateData, addNotice]);

  const value = useMemo(
    () => ({ data, hydrated, currentUser, updateData, addNotice, announceAvailableProperty, refreshCloudData, signIn, signOut }),
    [data, hydrated, currentUser, updateData, addNotice, announceAvailableProperty, refreshCloudData, signIn, signOut],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useSureRent() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useSureRent must be used within StoreProvider");
  return context;
}

export function isSearchable(property: Property, units: AccommodationUnit[]) {
  return property.verification === "verified" &&
    property.availability === "vacant" &&
    units.some((unit) => unit.propertyId === property.id && unit.status === "vacant");
}

export function formatMoney(value: number) {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-GH", { maximumFractionDigits: 0 }).format(value);
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(value));
}

export function makeSureRentId(prefix: string) {
  return makeId(prefix);
}

export { propertyImages };
