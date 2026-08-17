export interface VehicleCategory {
  id: string;
  name: string;
  description?: string | null;
}

export interface VehiclePhoto {
  id: string;
  url: string;
  position: number;
}

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  plateNumber: string;
  categoryId: string;
  category: VehicleCategory;
  dailyRate: string;
  hourlyRate: string | null;
  depositAmount: string;
  currency: string;
  location: string;
  status: 'ACTIVE' | 'MAINTENANCE' | 'RETIRED';
  description?: string | null;
  photos: VehiclePhoto[];
}

export type BookingStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface Booking {
  id: string;
  bookingRef: string;
  vehicleId: string;
  vehicle?: Vehicle;
  rentalType: 'HOURLY' | 'DAILY';
  startAt: string;
  endAt: string;
  pickupLocation: string;
  returnLocation: string;
  driverFullName: string;
  driverPhone: string;
  status: BookingStatus;
  rentalAmount: string;
  couponDiscountAmount: string;
  longRentalDiscountAmount: string;
  depositAmount: string;
  totalAmount: string;
  advanceAmount: string;
  remainingBalanceAmount: string;
  remainingBalanceCollectedAt: string | null;
  currency: string;
  contractSigned: boolean;
  createdAt: string;
  addOnsAmount: string;
  pointsRedeemed: number;
  pointsRedemptionDiscountAmount: string;
  pointsEarned: number;
}

export type IdVerificationStatus = 'UNVERIFIED' | 'VERIFIED' | 'REJECTED';

export interface Customer {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  isPhoneVerified: boolean;
  idDocumentUrl?: string | null;
  idVerificationStatus?: IdVerificationStatus;
  idRejectionReason?: string | null;
  referralCode: string;
  loyaltyPointsBalance: number;
}

export interface AddOn {
  id: string;
  name: string;
  pricingType: 'FLAT' | 'PER_DAY';
  amount: string;
  isActive: boolean;
}

export interface LoyaltyLedgerEntry {
  id: string;
  customerId: string;
  bookingId: string | null;
  points: number;
  reason: string;
  createdAt: string;
}

export interface CurrencyRate {
  id: string;
  currencyCode: string;
  rwfPerUnit: string;
  isActive: boolean;
}

export interface DataExportBundle {
  exportedAt: string;
  customer: Record<string, unknown>;
  bookings: unknown[];
  loyaltyLedger: unknown[];
}

export type DataDeletionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface DataDeletionRequest {
  id: string;
  status: DataDeletionStatus;
  requestedAt: string;
  resolvedAt: string | null;
  adminNote: string | null;
}
