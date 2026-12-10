export type Role = 'helpSeeker' | 'volunteer' | 'admin' | 'professional';
export type Domain = 'accident' | 'elderly' | 'womenSafety' | 'fire' | 'medical' | 'other';
export type RequestStatus = 'pending' | 'accepted' | 'inProgress' | 'completed' | 'cancelled' | 'escalated';

export interface LatLng { lat: number; lng: number }

export interface GeoPoint { latitude: number; longitude: number; updatedAt?: string; address?: string }

export interface User {
  _id: string;
  name: string;
  email: string;
  phoneNumber: string;
  userType: Role;
  isVerified: boolean;
  verificationStatus: 'notRequired' | 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  isBlocked: boolean;
  isAvailable: boolean;
  activeRequest?: string | null;
  domains: string[];
  location?: GeoPoint;
  vehicleType?: string;
  rating: number;
  ratingCount: number;
  completedRequests: number;
  emergencyContacts?: { name: string; relationship: string; phone: string }[];
  verificationDocuments?: { _id: string; documentName: string; documentUrl: string; status: string }[];
  createdAt: string;
}

export interface PersonRef {
  _id: string;
  name: string;
  phoneNumber?: string;
  vehicleType?: string;
  rating?: number;
  ratingCount?: number;
  completedRequests?: number;
  location?: GeoPoint;
}

export interface TimelineEntry { status: string; note?: string; at: string; by?: string }

export interface EmergencyRequest {
  _id: string;
  user: PersonRef;
  domain: Domain;
  severity: 'low' | 'medium' | 'high';
  description?: string;
  contactPhone?: string;
  peopleAffected?: number;
  location: GeoPoint;
  status: RequestStatus;
  assignedTo?: PersonRef | null;
  notifiedVolunteers?: { volunteer: string; distance: number }[];
  searchRadius?: number;
  volunteerLocation?: GeoPoint;
  timeline: TimelineEntry[];
  escalationInfo?: { type?: string; contact?: string; reason?: string };
  priority: number;
  responseTime?: string;
  completionTime?: string;
  feedback?: { rating?: number; comment?: string };
  createdAt: string;
  updatedAt: string;
  distance?: number;
}

export interface AppNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  data?: { requestId?: string; [k: string]: unknown };
  isRead: boolean;
  priority: string;
  createdAt: string;
}

export interface Booking {
  _id: string;
  kind: 'consultation' | 'petService' | 'vetVisit' | 'providerApplication' | 'contactMessage';
  user?: { _id: string; name: string; email: string; phoneNumber: string } | string;
  provider?: { id?: string; name?: string; specialty?: string };
  service?: string;
  date?: string;
  time?: string;
  name: string;
  email?: string;
  phone: string;
  notes?: string;
  petName?: string;
  petType?: string;
  price?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rejected';
  adminNote?: string;
  createdAt: string;
}
