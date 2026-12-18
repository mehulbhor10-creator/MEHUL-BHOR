export type SubscriptionPlan = 'free' | 'pro' | 'elite';

export interface UpiPaymentDetails {
  upiId: string;
  transactionId: string;
  amountPaid: number;
}

export interface UserSubscription {
  isActive: boolean;
  plan: SubscriptionPlan;
  planName: string;
  activatedAt?: string;
  expiresAt?: string;
  amountPaid?: number;
  upiId?: string;
  transactionId?: string;
  paymentMethod?: 'upi' | 'free';
  paymentStatus?: 'paid' | 'free';
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  role: 'tenant' | 'owner';
  subscription?: UserSubscription;
}

export interface HostInfo {
  name: string;
  phone: string;
  email: string;
  avatar: string;
  isSuperhost?: boolean;
  isMember?: boolean;
}

export type PropertyType = 'Studio' | '1 BHK' | '2 BHK' | '3 BHK' | 'Penthouse';

export interface Flat {
  id: string;
  title: string;
  city: string;
  neighborhood: string;
  fullAddress: string;
  pricePerMonth: number;
  securityDeposit: number;
  maintenanceFee: number;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  propertyType: PropertyType;
  amenities: string[];
  images: string[];
  rating: number;
  reviewsCount: number;
  description: string;
  host: HostInfo;
  availableFrom: string;
  floor: string;
  isFeatured?: boolean;
  isMemberListing?: boolean;
  memberTier?: 'pro' | 'elite';
  viewsCount?: number;
  ownerId?: string;
}

export interface FilterState {
  searchLocation: string;
  priceRange: [number, number];
  propertyTypes: PropertyType[];
  selectedAmenities: string[];
  minBedrooms: number;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'most-viewed' | 'newest';
}

export interface NewFlatInput {
  title: string;
  city: string;
  neighborhood: string;
  fullAddress: string;
  pricePerMonth: number;
  securityDeposit: number;
  maintenanceFee: number;
  propertyType: PropertyType;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  amenities: string[];
  description: string;
  images: string[];
  availableFrom?: string;
  floor?: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
}
