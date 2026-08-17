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
  maintenanceIntervalDays?: number | null;
  lastServiceAt?: string | null;
}

export type BookingStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type IdVerificationStatus = 'UNVERIFIED' | 'VERIFIED' | 'REJECTED';

export interface Customer {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  idDocumentUrl?: string | null;
  idVerificationStatus?: IdVerificationStatus;
  idRejectionReason?: string | null;
  createdAt?: string;
}

export interface Payment {
  id: string;
  bookingId: string;
  purpose: 'RENTAL_CHARGE' | 'DEPOSIT_HOLD';
  method: string;
  amount: string;
  currency: string;
  status: 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'REFUNDED';
  providerTxRef: string;
  providerTransactionId: string | null;
  createdAt: string;
}

export interface Booking {
  id: string;
  bookingRef: string;
  vehicleId: string;
  vehicle?: Vehicle;
  customerId: string;
  customer?: Customer;
  source: 'CUSTOMER_ONLINE' | 'ADMIN_MANUAL';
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
  depositStatus: 'NONE' | 'HELD' | 'RELEASED';
  contractSigned: boolean;
  contractSignedAt?: string | null;
  createdAt: string;
  payments?: Payment[];
  flaggedForReview?: boolean;
}

export type AdminRole = 'SUPER_ADMIN' | 'STAFF';

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
}

export interface DashboardSummary {
  bookingsToday: number;
  upcomingPickups: Booking[];
  revenueThisMonth: number;
}

export interface ReportRow {
  bookingRef: string;
  vehicle: string;
  category: string;
  location: string;
  customerName: string;
  customerPhone: string;
  startAt: string;
  endAt: string;
  status: string;
  rentalAmount: number;
  discountAmount: number;
  depositAmount: number;
  totalAmount: number;
  netPaid: number;
  currency: string;
}

export interface ReportSummary {
  rows: ReportRow[];
  totals: { bookingsCount: number; revenue: number };
}

export interface Coupon {
  id: string;
  code: string;
  percentOff: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
}

export interface LongRentalDiscountTier {
  id: string;
  minDays: number;
  percentOff: number;
  isActive: boolean;
}

export interface PricingRule {
  id: string;
  vehicleId: string | null;
  categoryId: string | null;
  startDate: string;
  endDate: string;
  dailyRate: string;
}

export interface InspectionChecklistItem {
  id: string;
  label: string;
  sortOrder: number;
  isActive: boolean;
}

export interface InspectionRecord {
  id: string;
  bookingId: string;
  type: 'CHECK_IN' | 'CHECK_OUT';
  odometerReading: number | null;
  fuelLevelPercent: number | null;
  notes: string | null;
  items: { label: string; status: 'OK' | 'DAMAGED' | 'NOT_APPLICABLE'; note?: string }[];
  photos: { id: string; url: string }[];
  performedByAdmin?: { fullName: string };
  createdAt: string;
}

export interface SurgePricingRule {
  id: string;
  categoryId: string;
  category: { id: string; name: string };
  thresholdPercent: number;
  surgePercent: number;
  windowDays: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoyaltySettings {
  id: string;
  currencyPerPointEarned: string;
  pointRedemptionValue: string;
  referralBonusPoints: number;
  updatedAt: string;
}

export interface AddOn {
  id: string;
  name: string;
  pricingType: 'FLAT' | 'PER_DAY';
  amount: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceLog {
  id: string;
  vehicleId: string;
  performedAt: string;
  notes: string | null;
  cost: string | null;
  performedByAdminId: string | null;
  createdAt: string;
}

export interface MaintenanceAlert {
  vehicleId: string;
  vehicle: string;
  category: string;
  maintenanceIntervalDays: number;
  lastServiceAt: string | null;
  nextDueAt: string | null;
  status: 'OVERDUE' | 'NO_BASELINE';
}

export interface FleetUtilizationRow {
  vehicleId: string;
  vehicle: string;
  category: string;
  totalDays: number;
  bookedDays: number;
  idleDays: number;
  utilizationPercent: number;
}

export interface FleetUtilizationReport {
  from: string;
  to: string;
  rows: FleetUtilizationRow[];
}

export interface VehicleProfitabilityRow {
  vehicleId: string;
  vehicle: string;
  category: string;
  revenue: number;
  maintenanceCost: number;
  netProfit: number;
}

export interface VehicleProfitabilityReport {
  from: string;
  to: string;
  rows: VehicleProfitabilityRow[];
}

export interface CurrencyExchangeRate {
  id: string;
  currencyCode: string;
  rwfPerUnit: string;
  isActive: boolean;
  updatedAt: string;
}

export interface FraudSettings {
  id: string;
  maxBookingAttemptsPerWindow: number;
  bookingWindowMinutes: number;
  maxFailedPaymentsPerWindow: number;
  failedPaymentWindowMinutes: number;
  updatedAt: string;
}

export interface FraudFlag {
  id: string;
  customerId: string;
  customer: Customer;
  bookingId: string | null;
  booking: Booking | null;
  reason: string;
  sourceIp: string | null;
  createdAt: string;
}

export type DataDeletionRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface DataDeletionRequest {
  id: string;
  customerId: string;
  customer: Customer;
  status: DataDeletionRequestStatus;
  requestedAt: string;
  resolvedAt: string | null;
  resolvedByAdminId: string | null;
  adminNote: string | null;
}
