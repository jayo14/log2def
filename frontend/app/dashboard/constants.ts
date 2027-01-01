// Approved Design Constants: seven-phase wizard flow
export const SN = [
  'Upload logbook',
  'Confirm details',
  'Check reading',
  'About organisation',
  'Your experience',
  'Extras',
  'Ready to generate',
];

export const GS = [
  'Cover page',
  'Front matter',
  'Introduction',
  'Organisation profile',
  'Training activities',
  'Skills and experience',
  'Conclusion',
  'Contents and page numbers',
];

export const SEC = [
  'Cover page',
  'Certification',
  'Dedication',
  'Acknowledgement',
  'Abstract',
  'Chapter 1: Introduction',
  'Chapter 2: Organisation profile',
  'Chapter 3: Training activities',
  'Chapter 4: Skills and experience',
  'Chapter 5: Conclusion',
  'References',
];

export const RECOMMENDATION_SUGGESTIONS = [
  'Provide interns with dedicated computing workstations and test environments',
  'Organize structured onboarding sessions on production toolchains and git workflows',
  'Increase practical hands-on project assignments aligned with university curriculum',
  'Strengthen liaison visits between industrial supervisors and university SIWES coordinators',
  'Grant interns expanded access to internal technical documentation and APIs',
];

export const FLD: [string, string][] = [
  ['name', 'Full name'],
  ['matric', 'Matric number'],
  ['dept', 'Department'],
  ['fac', 'Faculty or College'],
  ['degree', 'Degree'],
  ['inst', 'Institution'],
  ['co', 'Company'],
  ['addr', 'Company address'],
  ['start', 'Training start date'],
  ['end', 'Training end date'],
];

export const COLLEGES = [
  'College of Basic Science',
  'College of Engineering',
  'College of Applied Arts',
  'College of Environmental Technology',
  'College of Applied Sciences and Technology',
  'College of Agriculture',
  'College of Management Sciences',
  'College of Information and Communications Technology',
  'Other',
];

export const OTHER = 'Other';

export const INSTITUTIONS = ['Lagos State University of Science and Technology', OTHER];

/** Mirrors is_lasustech in backend/api/institutions.py. */
export const isLasustech = (name: string) =>
  name.trim() === '' || /lasustech|lagos state university of science (and |& )?tech/i.test(name);

export const CAMPUS_LOCATIONS = [
  'LASUSTECH Ikorodu Main Campus — First Gate',
  'LASUSTECH Ikorodu Main Campus — Senate Building',
  'LASUSTECH Ikorodu Main Campus — College of Engineering',
  'LASUSTECH Ikorodu Main Campus — Student Union Building (SUB)',
  'LASUSTECH Ikorodu Main Campus — College of Basic Science',
  'Off-Campus / Hostels / Residence Address (Specify below)',
];

export interface LogPage {
  id?: number;
  n: string;
  pdf: boolean;
  th: string;
  q?: string;
  file?: File;
  status?: string;
  isUploading?: boolean;
  uploadProgress?: number;
  bytesUploaded?: number;
  totalBytes?: number;
}

export interface LogEntry {
  id?: number;
  w: number;
  t: string;
  activity_summary?: string;
  area: string;
  tools: string;
  u?: number;
  ph?: string;
  ok?: number;
}

export interface ReportImage {
  id: number;
  caption: string;
  placement: string;
  week_number?: number | null;
  processed_url?: string | null;
  low_resolution_warning?: boolean;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
