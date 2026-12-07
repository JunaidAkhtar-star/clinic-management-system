export type Role =
  | 'admin'
  | 'receptionist'
  | 'doctor'
  | 'pharmacist'
  | 'lab_tech'
  | 'emergency'
  | 'patient';

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  password: string;
  name: string;
  role: Role;
  linkedId: string; // STF-*, DOC-*, UHID-*
  branchId: string;
  department: string;
  phone: string;
  status: 'Active' | 'Inactive';
  permissions: string[];
}

export interface Clinic {
  id: string;
  name: string;
  code: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  branchesCount: number;
  monthlyRevenue: number;
  status: 'Active' | 'Inactive';
  accreditation: string;
}

export interface Branch {
  id: string;
  clinicId: string;
  name: string;
  code: string;
  address: string;
  phone: string;
  workingHours: string;
  departmentsCount: number;
  staffCount: number;
  monthlyRevenue: number;
  status: 'Active' | 'Inactive';
}

export interface Department {
  id: string;
  name: string;
  code: string;
  headDoctorId: string;
  headDoctorName: string;
  branchId: string;
  schedule: string;
  consultationFee: number;
  status: 'Active' | 'Inactive';
}

export interface StaffMember {
  id: string;
  name: string;
  roleLabel: string;
  role: Role;
  department: string;
  branchId: string;
  phone: string;
  email: string;
  schedule: string;
  attendanceStatus: 'Present' | 'On Leave' | 'Off Duty';
  performanceScore: number;
  joinDate: string;
  status: 'Active' | 'Inactive';
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  qualification: string;
  department: string;
  branchId: string;
  phone: string;
  email: string;
  consultationFee: number;
  availability: 'Available' | 'In Consultation' | 'On Break' | 'On Leave';
  scheduleDays: string;
  scheduleHours: string;
  rating: number;
  patientsSeen: number;
  status: 'Active' | 'Inactive';
}

export interface PatientDocument {
  id: string;
  name: string;
  type: string;
  uploadedAt: string;
}

export interface Patient {
  uhid: string;
  isTemporary?: boolean;
  mergedIntoUhid?: string;
  fullName: string;
  dob: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  contactNumber: string;
  email: string;
  address: string;
  bloodGroup: string;
  emergencyContact: string;
  emergencyPhone: string;
  allergies: string[];
  chronicConditions: string[];
  documents: PatientDocument[];
  registeredAt: string;
  branchId: string;
  isDemoData?: boolean;
}

export type AppointmentStatus =
  | 'Scheduled'
  | 'Confirmed'
  | 'Checked-In'
  | 'In-Consultation'
  | 'Completed'
  | 'Cancelled';

export interface Appointment {
  id: string;
  uhid: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  department: string;
  date: string;
  timeSlot: string;
  type: 'Scheduled' | 'Walk-In' | 'Follow-Up';
  status: AppointmentStatus;
  tokenNumber?: string;
  priority: 'Normal' | 'Priority';
  notes: string;
  branchId: string;
}

export interface Vitals {
  bp: string;
  temp: string;
  pulse: string;
  spo2: string;
  weight: string;
  height: string;
  bmi: string;
}

export interface Consultation {
  id: string;
  appointmentId?: string;
  uhid: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  department: string;
  date: string;
  vitals: Vitals;
  symptoms: string;
  examination: string;
  diagnosis: string;
  treatmentPlan: string;
  clinicalNotes: string;
  followUpDate?: string;
  followUpInstructions?: string;
  status: 'In-Progress' | 'Completed';
}

export interface PrescriptionItem {
  medicineId: string;
  medicineName: string;
  strength: string;
  dosage: string;
  frequency: string;
  duration: string;
  quantity: number;
  instructions: string;
}

export interface Prescription {
  id: string;
  consultationId?: string;
  uhid: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  items: PrescriptionItem[];
  status: 'Pending' | 'Verified' | 'Dispensed';
  notes: string;
  dispensedAt?: string;
  dispensedBy?: string;
}

export interface Medicine {
  id: string;
  genericName: string;
  brandName: string;
  category: string;
  manufacturer: string;
  strength: string;
  dosageForm: string;
  unitPrice: number;
  stockQty: number;
  reorderLevel: number;
  batchNumber: string;
  expiryDate: string;
  rackLocation: string;
}

export interface StockLog {
  id: string;
  medicineId: string;
  medicineName: string;
  type: 'Stock In' | 'Stock Out' | 'Adjustment' | 'Dispensed';
  quantity: number;
  batchNumber: string;
  date: string;
  byUser: string;
  notes: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  rating: number;
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  supplierName: string;
  date: string;
  items: {
    medicineId: string;
    medicineName: string;
    quantity: number;
    unitCost: number;
  }[];
  totalAmount: number;
  status: 'Ordered' | 'Received' | 'Cancelled';
  invoiceNo?: string;
}

export interface LabTestCatalog {
  id: string;
  name: string;
  category: string;
  price: number;
  sampleType: string;
  instructions: string;
  normalRange: string;
  unit: string;
}

export interface LabRequest {
  id: string;
  uhid: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  testId: string;
  testName: string;
  category: string;
  priority: 'Routine' | 'Urgent' | 'STAT';
  clinicalInstructions: string;
  requestedAt: string;
  sampleId?: string;
  sampleStatus: 'Pending' | 'Collected' | 'Verified' | 'Rejected';
  sampleCollectedAt?: string;
  status: 'Requested' | 'Sample Collected' | 'In Progress' | 'Completed' | 'Approved';
  resultValue?: string;
  normalRange: string;
  unit: string;
  resultFlag?: 'Normal' | 'Abnormal' | 'Critical';
  observations?: string;
  reportFileName?: string;
  verifiedBy?: string;
  approvedAt?: string;
  price: number;
  billed: boolean;
}

export interface BillItem {
  description: string;
  category: 'Consultation' | 'Laboratory' | 'Pharmacy' | 'Emergency' | 'Procedure' | 'Service';
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface PaymentRecord {
  id: string;
  amount: number;
  method: 'Cash' | 'Card' | 'UPI' | 'Online';
  date: string;
  reference: string;
}

export interface Invoice {
  id: string;
  uhid: string;
  patientName: string;
  date: string;
  items: BillItem[];
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  paidAmount: number;
  balance: number;
  status: 'Paid' | 'Partial' | 'Pending' | 'Refunded';
  payments: PaymentRecord[];
  branchId: string;
}

export type TriagePriority = 'RED' | 'ORANGE' | 'YELLOW' | 'GREEN';

export interface EmergencyCase {
  id: string;
  uhid: string;
  patientName: string;
  isTemporaryUhid: boolean;
  arrivalTime: string;
  arrivalMode: 'Ambulance' | 'Walk-In' | 'Police' | 'Referral';
  emergencyContact: string;
  vitals: {
    bp: string;
    pulse: string;
    spo2: string;
    temp: string;
    respRate: string;
  };
  consciousness: 'Alert' | 'Verbal' | 'Pain' | 'Unresponsive';
  painScore: number;
  symptoms: string;
  triagePriority: TriagePriority;
  status:
    | 'Triage'
    | 'In-Queue'
    | 'In-Consultation'
    | 'Observation'
    | 'Admitted'
    | 'Discharged'
    | 'Referred';
  assignedDoctorId?: string;
  assignedDoctorName?: string;
  bedNumber?: string;
  diagnosis?: string;
  treatmentPlan?: string;
  procedures: string[];
  ambulanceId?: string;
  referralHospital?: string;
  referralReason?: string;
  handoverNotes?: string;
  billedAmount: number;
}

export interface Ambulance {
  id: string;
  vehicleNumber: string;
  type: 'ALS' | 'BLS' | 'ICU Mobile';
  driverName: string;
  driverPhone: string;
  status: 'Available' | 'Dispatched' | 'Maintenance';
  currentCaseId?: string;
}

export interface WardBed {
  id: string;
  ward: 'Emergency Bay' | 'General Ward' | 'ICU' | 'Private Suite';
  bedNumber: string;
  status: 'Available' | 'Occupied' | 'Cleaning';
  patientUhid?: string;
  patientName?: string;
  admittedAt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'critical' | 'success';
  targetRoles: Role[];
  targetUhid?: string;
  linkPath?: string;
  timestamp: string;
  readBy: string[];
}

export interface FeedbackItem {
  id: string;
  uhid: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  doctorRating: number;
  clinicRating: number;
  comment: string;
  date: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  role: string;
  action: string;
  module: string;
  details: string;
}

export interface SystemSettings {
  clinicName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  workingHours: string;
  appointmentDurationMins: number;
  defaultConsultationFee: number;
  taxRatePercent: number;
  currencySymbol: string;
  paymentMethods: string[];
  prescriptionFooter: string;
  autoTokenPrefix: string;
  lowStockThreshold: number;
  securitySessionTimeoutMins: number;
  enableNotifications: boolean;
  maintenanceMode: boolean;
}

export interface ClinicDatabase {
  users: UserAccount[];
  clinics: Clinic[];
  branches: Branch[];
  departments: Department[];
  staff: StaffMember[];
  doctors: Doctor[];
  patients: Patient[];
  appointments: Appointment[];
  consultations: Consultation[];
  prescriptions: Prescription[];
  medicines: Medicine[];
  stockLogs: StockLog[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  labCatalog: LabTestCatalog[];
  labRequests: LabRequest[];
  invoices: Invoice[];
  emergencyCases: EmergencyCase[];
  ambulances: Ambulance[];
  wardBeds: WardBed[];
  notifications: NotificationItem[];
  feedbacks: FeedbackItem[];
  auditLogs: AuditLog[];
  settings: SystemSettings;
}
