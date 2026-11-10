export type AssetType =
  | "PoP"
  | "ODC"
  | "ODP"
  | "Joint Closure"
  | "Slack Loop"
  | "Repair Splice";

export type InstallationType = "aerial" | "underground";

export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface FiberRoute {
  id: string;
  name: string;
  code: string;
  fiberCount: number;
  points: RoutePoint[];
  geoLengthKm: number;
  installationType?: InstallationType;
  customColor?: string | null;
  createdAt?: string;
}

export type UserRole = "SUPER ADMIN" | "USER";

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole | string;
  isActive: boolean;
  createdAt?: string;
}

export interface CableColorSettings {
  aerial: string;
  underground: string;
}

export interface FiberAsset {
  id: string;
  routeId: string;
  type: AssetType;
  name: string;
  lat: number;
  lng: number;
  extraCableM: number;
  /** Distance along the route from start, in km */
  distanceAlongKm: number;
}

export interface FaultResult {
  otdrDistanceKm: number;
  slackSubtractedM: number;
  correctedMapDistanceKm: number;
  lat: number;
  lng: number;
  details: { assetName: string; slackM: number }[];
  faultInSlackOf?: string;
}

export interface Incident {
  id: string;
  routeId: string;
  fault: FaultResult;
  cableNeededM: number;
  upstreamAssetName: string;
  downstreamAssetName: string;
  status: string;
  timestamp: string;
}

export interface EditLog {
  id: number;
  userId: number | null;
  userName: string;
  userEmail: string;
  userRole: string;
  entityType: "ROUTE" | "USER" | "ASSET" | "SYSTEM";
  entityId: string;
  entityName: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface SystemSettings {
  id: number;
  appName: string;
  appTagline: string;
  appLogoUrl: string;
  footerText: string;
  contactEmail: string;
  contactHotline: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  canonicalUrl: string;
  robots: string;
  updatedAt?: string;
}
