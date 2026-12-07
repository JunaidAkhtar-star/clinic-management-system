import { Role } from '../types/clinic';

export interface NavGroup {
  module: string;
  items: {
    label: string;
    path: string;
    icon: string;
  }[];
}

export const ROLE_META: Record<
  Role,
  {
    label: string;
    shortLabel: string;
    homePath: string;
    description: string;
    bannerImage: string;
  }
> = {
  admin: {
    label: 'Clinic & Platform Administrator',
    shortLabel: 'Admin',
    homePath: '/admin',
    description: 'Full platform & clinic governance: clinics, admins, staff, doctors, branches, analytics & settings',
    bannerImage: '/images/clinic-banner.jpg'
  },
  receptionist: {
    label: 'Front Desk & Reception',
    shortLabel: 'Receptionist',
    homePath: '/reception',
    description: 'Patient registration, UHID generation, appointments, OPD queue & billing',
    bannerImage: '/images/reception-desk.jpg'
  },
  doctor: {
    label: 'Attending Physician',
    shortLabel: 'Doctor',
    homePath: '/doctor',
    description: 'Schedule, OPD patient queue, EMR consultations, prescriptions & lab orders',
    bannerImage: '/images/doctor-consult.jpg'
  },
  pharmacist: {
    label: 'Pharmacy Manager',
    shortLabel: 'Pharmacist',
    homePath: '/pharmacy',
    description: 'Medicine catalog, stock & batch expiry tracking, dispensing & procurement',
    bannerImage: '/images/pharmacy-shelves.jpg'
  },
  lab_tech: {
    label: 'Laboratory Technologist',
    shortLabel: 'Lab Staff',
    homePath: '/lab',
    description: 'Diagnostic test catalog, sample collection, result entry, reports & lab billing',
    bannerImage: '/images/lab-diagnostics.jpg'
  },
  emergency: {
    label: 'Emergency & Trauma Team',
    shortLabel: 'Emergency Staff',
    homePath: '/emergency',
    description: 'Rapid triage (RED/ORANGE/YELLOW/GREEN), trauma beds, ICU & ambulance dispatch',
    bannerImage: '/images/emergency-care.jpg'
  },
  patient: {
    label: 'Patient Care Portal',
    shortLabel: 'Patient',
    homePath: '/patient',
    description: 'Appointments, medical history, prescriptions, lab reports & online payments',
    bannerImage: '/images/patient-portal.jpg'
  }
};

export const ROLE_NAVIGATION: Record<Role, NavGroup[]> = {
  admin: [
    {
      module: 'Administration',
      items: [
        { label: 'Overview', path: '/admin', icon: 'LayoutDashboard' },
        { label: 'Analytics & Reports', path: '/admin/analytics', icon: 'BarChart3' }
      ]
    },
    {
      module: 'Clinics & Structure',
      items: [
        { label: 'Clinic Management', path: '/admin/clinics', icon: 'Building2' },
        { label: 'Branch Management', path: '/admin/branches', icon: 'Building' },
        { label: 'Department Management', path: '/admin/departments', icon: 'Network' }
      ]
    },
    {
      module: 'People & Access',
      items: [
        { label: 'User & Admin RBAC', path: '/admin/admins', icon: 'UserCog' },
        { label: 'Staff Management', path: '/admin/staff', icon: 'Users' },
        { label: 'Doctor Management', path: '/admin/doctors', icon: 'Stethoscope' }
      ]
    },
    {
      module: 'Emergency & Settings',
      items: [
        { label: 'Emergency KPIs', path: '/admin/emergency-kpis', icon: 'Siren' },
        { label: 'Emergency Dashboard', path: '/emergency', icon: 'Activity' },
        { label: 'Master & System Settings', path: '/admin/settings', icon: 'Settings' }
      ]
    }
  ],
  receptionist: [
    {
      module: 'Front Desk',
      items: [
        { label: 'Reception Overview', path: '/reception', icon: 'LayoutDashboard' },
        { label: 'Notifications', path: '/reception/notifications', icon: 'Bell' }
      ]
    },
    {
      module: 'Patients & OPD',
      items: [
        { label: 'Patient Registration', path: '/reception/patients', icon: 'UserPlus' },
        { label: 'Appointment Management', path: '/reception/appointments', icon: 'CalendarCheck' },
        { label: 'OPD Queue & Tokens', path: '/reception/queue', icon: 'ListOrdered' }
      ]
    },
    {
      module: 'Billing & Emergency',
      items: [
        { label: 'Billing & Payments', path: '/reception/billing', icon: 'CreditCard' },
        { label: 'Emergency Quick Action', path: '/reception/emergency-quick', icon: 'Siren' },
        { label: 'Emergency Dashboard', path: '/emergency', icon: 'Activity' }
      ]
    }
  ],
  doctor: [
    {
      module: 'Doctor Desk',
      items: [
        { label: 'Doctor Overview', path: '/doctor', icon: 'LayoutDashboard' },
        { label: 'My Schedule', path: '/doctor/schedule', icon: 'CalendarDays' },
        { label: 'Patient Queue', path: '/doctor/queue', icon: 'Users' }
      ]
    },
    {
      module: 'Consultation & EMR',
      items: [
        { label: 'Patient Management', path: '/doctor/patients', icon: 'FolderHeart' },
        { label: 'EMR / Consultation', path: '/doctor/emr', icon: 'ClipboardPlus' },
        { label: 'Prescription Management', path: '/doctor/prescriptions', icon: 'Pill' },
        { label: 'Laboratory Requests', path: '/doctor/labs', icon: 'FlaskConical' }
      ]
    },
    {
      module: 'Follow-Up & Emergency',
      items: [
        { label: 'Follow-Up Management', path: '/doctor/followups', icon: 'CalendarClock' },
        { label: 'Emergency Quick Action', path: '/doctor/emergency-quick', icon: 'Siren' },
        { label: 'Emergency Dashboard', path: '/emergency', icon: 'Activity' }
      ]
    }
  ],
  pharmacist: [
    {
      module: 'Pharmacy Desk',
      items: [
        { label: 'Pharmacy Overview', path: '/pharmacy', icon: 'LayoutDashboard' },
        { label: 'Pharmacy Reports', path: '/pharmacy/reports', icon: 'BarChart3' }
      ]
    },
    {
      module: 'Medicines & Stock',
      items: [
        { label: 'Medicine Management', path: '/pharmacy/medicines', icon: 'Pill' },
        { label: 'Stock Management', path: '/pharmacy/stock', icon: 'Boxes' },
        { label: 'Expiry Management', path: '/pharmacy/expiry', icon: 'CalendarX2' }
      ]
    },
    {
      module: 'Dispensing & Purchases',
      items: [
        { label: 'Prescription Management', path: '/pharmacy/prescriptions', icon: 'FileText' },
        { label: 'Dispensing Counter', path: '/pharmacy/dispense', icon: 'PackageCheck' },
        { label: 'Purchase Management', path: '/pharmacy/purchases', icon: 'Truck' }
      ]
    }
  ],
  lab_tech: [
    {
      module: 'Laboratory Desk',
      items: [
        { label: 'Laboratory Overview', path: '/lab', icon: 'LayoutDashboard' },
        { label: 'Test Management', path: '/lab/catalog', icon: 'Microscope' }
      ]
    },
    {
      module: 'Samples & Processing',
      items: [
        { label: 'Test Requests', path: '/lab/requests', icon: 'ClipboardList' },
        { label: 'Sample Management', path: '/lab/samples', icon: 'TestTube2' },
        { label: 'Test Processing', path: '/lab/processing', icon: 'FlaskConical' }
      ]
    },
    {
      module: 'Reports & Billing',
      items: [
        { label: 'Report Management', path: '/lab/reports-mgmt', icon: 'FileCheck2' },
        { label: 'Laboratory Billing', path: '/lab/billing', icon: 'Receipt' },
        { label: 'Laboratory Analytics', path: '/lab/analytics', icon: 'BarChart3' }
      ]
    }
  ],
  emergency: [
    {
      module: 'Intake & Triage',
      items: [
        { label: 'Emergency Overview', path: '/emergency', icon: 'Siren' },
        { label: 'Emergency Registration', path: '/emergency/register', icon: 'UserPlus' },
        { label: 'Triage Management', path: '/emergency/triage', icon: 'HeartPulse' },
        { label: 'Emergency Queue', path: '/emergency/queue', icon: 'ListOrdered' }
      ]
    },
    {
      module: 'Clinical & Billing',
      items: [
        { label: 'Emergency Consultation', path: '/emergency/consultation', icon: 'Stethoscope' },
        { label: 'Emergency Services', path: '/emergency/services', icon: 'Activity' },
        { label: 'Emergency Billing', path: '/emergency/billing', icon: 'CreditCard' }
      ]
    },
    {
      module: 'Fleet & Admissions',
      items: [
        { label: 'Ambulance Fleet', path: '/emergency/ambulances', icon: 'Ambulance' },
        { label: 'Ward & ICU Admission', path: '/emergency/admissions', icon: 'BedDouble' },
        { label: 'Referrals & Transfers', path: '/emergency/referrals', icon: 'ArrowRightLeft' },
        { label: 'Emergency Reports', path: '/emergency/reports', icon: 'BarChart3' }
      ]
    }
  ],
  patient: [
    {
      module: 'Patient Hub',
      items: [
        { label: 'Patient Overview', path: '/patient', icon: 'LayoutDashboard' },
        { label: 'Book Appointment', path: '/patient/book', icon: 'CalendarPlus' }
      ]
    },
    {
      module: 'Medical Records',
      items: [
        { label: 'My Medical Records', path: '/patient/records', icon: 'FolderHeart' },
        { label: 'My Prescriptions', path: '/patient/prescriptions', icon: 'Pill' },
        { label: 'Laboratory Reports', path: '/patient/labs', icon: 'FlaskConical' }
      ]
    },
    {
      module: 'Billing & Feedback',
      items: [
        { label: 'Billing & Payments', path: '/patient/billing', icon: 'CreditCard' },
        { label: 'Notifications', path: '/patient/notifications', icon: 'Bell' },
        { label: 'Feedback', path: '/patient/feedback', icon: 'MessageSquareHeart' }
      ]
    }
  ]
};

export function canAccessPath(role: Role, pathname: string): boolean {
  if (pathname === '/' || pathname === '/login' || pathname === '/profile') return true;
  if (pathname.startsWith('/admin')) return role === 'admin';
  if (pathname.startsWith('/reception')) return role === 'receptionist';
  if (pathname.startsWith('/doctor')) return role === 'doctor';
  if (pathname.startsWith('/pharmacy')) return role === 'pharmacist';
  if (pathname.startsWith('/lab')) return role === 'lab_tech';
  if (pathname.startsWith('/patient')) return role === 'patient';
  if (pathname.startsWith('/emergency')) {
    return ['emergency', 'doctor', 'receptionist', 'admin'].includes(role);
  }
  return false;
}
