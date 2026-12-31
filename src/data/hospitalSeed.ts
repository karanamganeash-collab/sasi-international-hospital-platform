import { PENDING_VERIFICATION_TEXT } from '../utils/bookingLogic';

export const HOSPITAL_MEDIA = {
  heroExterior: '/src/assets/images/hero_hospital_exterior_1798707864521.jpg',
  operationTheatre: '/src/assets/images/facility_operation_theatre_1798707865298.jpg',
  icuWard: '/src/assets/images/facility_icu_ward_1798707865421.jpg',
  diagnosticLab: '/src/assets/images/facility_diagnostic_lab_1798707865427.jpg',
  consultationRoom: '/src/assets/images/dept_consultation_room_1798707865524.jpg',
  receptionAtrium: '/src/assets/images/hospital_reception_atrium_1798707866050.jpg',
};

export interface DepartmentRecord {
  id: string;
  nameEn: string;
  nameTe: string;
  descriptionEn: string;
  descriptionTe: string;
  iconKey: string;
  imageUrl?: string;
  servicesEn: string[];
  servicesTe: string[];
  consultationTimings: string;
  active: boolean;
  displayOrder: number;
}

export interface DoctorRecord {
  id: string;
  fullName: string;
  designation: string;
  qualification: string;
  specialization: string;
  medicalRegistration: string;
  experience: string;
  consultationFee: string;
  departmentId: string;
  departmentName: string;
  availableWeekdays: string[];
  timeSlots: string[];
  consultationTimings: string;
  slotDurationMinutes: number;
  imageUrl?: string;
  active: boolean;
  displayOrder: number;
}

export interface FacilityRecord {
  id: string;
  titleEn: string;
  titleTe: string;
  descriptionEn: string;
  descriptionTe: string;
  iconKey: string;
  imageUrl?: string;
  active: boolean;
  displayOrder: number;
}

export interface HospitalConfigRecord {
  id: string;
  hospitalName: string;
  address: string;
  appointmentPhone: string;
  emergencyPhone: string;
  websiteUrl: string;
  founderName: string;
  heroHeadingEn: string;
  heroHeadingTe: string;
  heroSubtitleEn: string;
  heroSubtitleTe: string;
  taglineEn: string;
  taglineTe: string;
  aboutIntroEn: string;
  aboutIntroTe: string;
  missionEn: string;
  visionEn: string;
  outpatientTimings: string;
  emergencyTimings: string;
}

export interface TestimonialRecord {
  id: string;
  patientDisplayName: string;
  departmentName: string;
  quoteEn: string;
  quoteTe: string;
  approved: boolean;
  consentVerified: boolean;
}

export const DEFAULT_TIME_SLOTS = [
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '12:00 PM',
  '04:30 PM',
  '05:00 PM',
  '05:30 PM',
  '06:00 PM',
];

export const DEFAULT_WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const SEED_HOSPITAL_CONFIG: HospitalConfigRecord = {
  id: 'main',
  hospitalName: 'Sasi International Hospital',
  address:
    'Main Road, Nelimarla Road, Near Ayyappa Swamy Temple, Ayyappa Nagar, Phool Bagh Colony, Vizianagaram, Andhra Pradesh – 535002.',
  appointmentPhone: '+91 90594 74225',
  emergencyPhone: '08922 242455',
  websiteUrl: 'https://sasiinternationalhospital.com/',
  founderName: 'Dr. S. Sasi Bhushana Rao Sasapu',
  heroHeadingEn: 'Your Health, Our Priority.',
  heroHeadingTe: 'మీ ఆరోగ్యం, మా ప్రాధాన్యత.',
  heroSubtitleEn: 'Advanced Healthcare. Compassionate Care. Better Living.',
  heroSubtitleTe: 'ఆధునిక వైద్యం. కరుణామయ సేవ. మెరుగైన జీవనం.',
  taglineEn: 'Your Health, Our Mission. Your Trust, Our Strength.',
  taglineTe: 'మీ ఆరోగ్యమే మా లక్ష్యం. మీ నమ్మకమే మా బలం.',
  aboutIntroEn:
    'Sasi International Hospital is located on Main Road, Nelimarla Road in Vizianagaram, Andhra Pradesh. Founded by Managing Director Dr. S. Sasi Bhushana Rao Sasapu, the hospital delivers coordinated multi-specialty outpatient consultation and 24/7 emergency contact support for patients and families across the region.',
  aboutIntroTe:
    'శశి ఇంటర్నేషనల్ హాస్పిటల్ విజయనగరం, ఆంధ్రప్రదేశ్‌లోని నెలిమర్ల మెయిన్ రోడ్‌లో ఉంది. మేనేజింగ్ డైరెక్టర్ డా. ఎస్. శశి భూషణ రావు సాసపు గారి నేతృత్వంలో, ఈ ఆసుపత్రి రోగులకు బహుళ-ప్రత్యేకత వైద్య సంప్రదింపులు మరియు 24/7 అత్యవసర సేవలను అందిస్తుంది.',
  missionEn: PENDING_VERIFICATION_TEXT,
  visionEn: PENDING_VERIFICATION_TEXT,
  outpatientTimings: PENDING_VERIFICATION_TEXT,
  emergencyTimings: '24/7 Emergency & Trauma Contact: 08922 242455',
};

export const SEED_DEPARTMENTS: DepartmentRecord[] = [
  {
    id: 'orthopaedics-trauma',
    nameEn: 'Orthopaedics & Trauma Care',
    nameTe: 'ఆర్థోపెడిక్స్ & ట్రామా కేర్',
    descriptionEn: 'Department dedicated to bone, joint, musculoskeletal, and trauma consultation. Detailed service list editable in Admin.',
    descriptionTe: 'ఎముకలు, కీళ్లు మరియు గాయాల చికిత్స విభాగం. ధృవీకరించబడిన సేవల వివరాలు అడ్మిన్ ద్వారా నవీకరించబడతాయి.',
    iconKey: 'bone',
    imageUrl: HOSPITAL_MEDIA.operationTheatre,
    servicesEn: [PENDING_VERIFICATION_TEXT],
    servicesTe: [PENDING_VERIFICATION_TEXT],
    consultationTimings: PENDING_VERIFICATION_TEXT,
    active: true,
    displayOrder: 1,
  },
  {
    id: 'paediatrics-neonatology',
    nameEn: 'Paediatrics & Neonatology',
    nameTe: 'పీడియాట్రిక్స్ & నియోనాటాలజీ',
    descriptionEn: 'Medical consultation and care for infants, children, and adolescents. Detailed service list editable in Admin.',
    descriptionTe: 'శిశువులు, పిల్లలు మరియు కౌమారదశ ఆరోగ్య సంరక్షణ విభాగం.',
    iconKey: 'baby',
    servicesEn: [PENDING_VERIFICATION_TEXT],
    servicesTe: [PENDING_VERIFICATION_TEXT],
    consultationTimings: PENDING_VERIFICATION_TEXT,
    active: true,
    displayOrder: 2,
  },
  {
    id: 'general-medicine',
    nameEn: 'General Medicine',
    nameTe: 'జనరల్ మెడిసిన్',
    descriptionEn: 'Primary adult internal medicine consultations, evaluation, and follow-up care.',
    descriptionTe: 'పెద్దవారి సాధారణ వైద్య పరీక్షలు, నిర్ధారణ మరియు తదుపరి సంరక్షణ.',
    iconKey: 'stethoscope',
    imageUrl: HOSPITAL_MEDIA.consultationRoom,
    servicesEn: [PENDING_VERIFICATION_TEXT],
    servicesTe: [PENDING_VERIFICATION_TEXT],
    consultationTimings: PENDING_VERIFICATION_TEXT,
    active: true,
    displayOrder: 3,
  },
  {
    id: 'general-laparoscopic-surgery',
    nameEn: 'General & Laparoscopic Surgery',
    nameTe: 'జనరల్ & లాపరోస్కోపిక్ సర్జరీ',
    descriptionEn: 'Outpatient surgical evaluation and general operative consultation.',
    descriptionTe: 'సాధారణ మరియు లాపరోస్కోపిక్ శస్త్రచికిత్స సంప్రదింపుల విభాగం.',
    iconKey: 'scissors',
    imageUrl: HOSPITAL_MEDIA.operationTheatre,
    servicesEn: [PENDING_VERIFICATION_TEXT],
    servicesTe: [PENDING_VERIFICATION_TEXT],
    consultationTimings: PENDING_VERIFICATION_TEXT,
    active: true,
    displayOrder: 4,
  },
  {
    id: 'cardiology',
    nameEn: 'Cardiology',
    nameTe: 'కార్డియాలజీ',
    descriptionEn: 'Heart and cardiovascular consultation services. Confirmed diagnostic offerings editable in Admin.',
    descriptionTe: 'గుండె మరియు రక్తనాళాల సంబంధిత వైద్య సంప్రదింపుల విభాగం.',
    iconKey: 'heart-pulse',
    servicesEn: [PENDING_VERIFICATION_TEXT],
    servicesTe: [PENDING_VERIFICATION_TEXT],
    consultationTimings: PENDING_VERIFICATION_TEXT,
    active: true,
    displayOrder: 5,
  },
  {
    id: 'urology',
    nameEn: 'Urology',
    nameTe: 'యూరాలజీ',
    descriptionEn: 'Consultation and evaluation for urinary tract and related conditions.',
    descriptionTe: 'మూత్రపిండాలు మరియు మూత్రనాళ సంబంధిత వైద్య సంప్రదింపుల విభాగం.',
    iconKey: 'droplets',
    servicesEn: [PENDING_VERIFICATION_TEXT],
    servicesTe: [PENDING_VERIFICATION_TEXT],
    consultationTimings: PENDING_VERIFICATION_TEXT,
    active: true,
    displayOrder: 6,
  },
  {
    id: 'neurosciences-neurosurgery',
    nameEn: 'Neurosciences & Neurosurgery',
    nameTe: 'న్యూరోసైన్సెస్ & న్యూరోసర్జరీ',
    descriptionEn: 'Neurological and neurosurgical evaluation and outpatient consultation.',
    descriptionTe: 'మెదడు మరియు నరాల సంబంధిత వైద్య సంప్రదింపుల విభాగం.',
    iconKey: 'brain',
    servicesEn: [PENDING_VERIFICATION_TEXT],
    servicesTe: [PENDING_VERIFICATION_TEXT],
    consultationTimings: PENDING_VERIFICATION_TEXT,
    active: true,
    displayOrder: 7,
  },
  {
    id: 'gynaecology-obstetrics',
    nameEn: 'Gynaecology & Obstetrics',
    nameTe: 'గైనకాలజీ & ప్రసూతి శాస్త్రం',
    descriptionEn: 'Women’s health, maternal consultation, and obstetric care.',
    descriptionTe: 'మహిళల ఆరోగ్యం మరియు ప్రసూతి సంబంధిత సంప్రదింపుల విభాగం.',
    iconKey: 'user-check',
    servicesEn: [PENDING_VERIFICATION_TEXT],
    servicesTe: [PENDING_VERIFICATION_TEXT],
    consultationTimings: PENDING_VERIFICATION_TEXT,
    active: true,
    displayOrder: 8,
  },
  {
    id: 'plastic-reconstructive-surgery',
    nameEn: 'Plastic & Reconstructive Surgery',
    nameTe: 'ప్లాస్టిక్ & పునర్నిర్మాణ శస్త్రచికిత్స',
    descriptionEn: 'Reconstructive and plastic surgical consultation services.',
    descriptionTe: 'ప్లాస్టిక్ మరియు పునర్నిర్మాణ శస్త్రచికిత్స సంప్రదింపుల విభాగం.',
    iconKey: 'sparkles',
    servicesEn: [PENDING_VERIFICATION_TEXT],
    servicesTe: [PENDING_VERIFICATION_TEXT],
    consultationTimings: PENDING_VERIFICATION_TEXT,
    active: true,
    displayOrder: 9,
  },
];

// Initial doctor records strictly preserve verified names & designations without fabricating department links, fees, or credentials.
export const SEED_DOCTORS: DoctorRecord[] = [
  {
    id: 'dr-s-sasi-bhushana-rao-sasapu',
    fullName: 'Dr. S. Sasi Bhushana Rao Sasapu',
    designation: 'Managing Director',
    qualification: PENDING_VERIFICATION_TEXT,
    specialization: PENDING_VERIFICATION_TEXT,
    medicalRegistration: PENDING_VERIFICATION_TEXT,
    experience: PENDING_VERIFICATION_TEXT,
    consultationFee: PENDING_VERIFICATION_TEXT,
    departmentId: '',
    departmentName: PENDING_VERIFICATION_TEXT,
    availableWeekdays: DEFAULT_WEEKDAYS,
    timeSlots: DEFAULT_TIME_SLOTS,
    consultationTimings: PENDING_VERIFICATION_TEXT,
    slotDurationMinutes: 30,
    active: true,
    displayOrder: 1,
  },
  {
    id: 'dr-n-v-sujatha',
    fullName: 'Dr. N. V. Sujatha',
    designation: 'Consultant',
    qualification: PENDING_VERIFICATION_TEXT,
    specialization: PENDING_VERIFICATION_TEXT,
    medicalRegistration: PENDING_VERIFICATION_TEXT,
    experience: PENDING_VERIFICATION_TEXT,
    consultationFee: PENDING_VERIFICATION_TEXT,
    departmentId: '',
    departmentName: PENDING_VERIFICATION_TEXT,
    availableWeekdays: DEFAULT_WEEKDAYS,
    timeSlots: DEFAULT_TIME_SLOTS,
    consultationTimings: PENDING_VERIFICATION_TEXT,
    slotDurationMinutes: 30,
    active: true,
    displayOrder: 2,
  },
  {
    id: 'dr-sasidhar',
    fullName: 'Dr. Sasidhar',
    designation: 'Consultant',
    qualification: PENDING_VERIFICATION_TEXT,
    specialization: PENDING_VERIFICATION_TEXT,
    medicalRegistration: PENDING_VERIFICATION_TEXT,
    experience: PENDING_VERIFICATION_TEXT,
    consultationFee: PENDING_VERIFICATION_TEXT,
    departmentId: '',
    departmentName: PENDING_VERIFICATION_TEXT,
    availableWeekdays: DEFAULT_WEEKDAYS,
    timeSlots: DEFAULT_TIME_SLOTS,
    consultationTimings: PENDING_VERIFICATION_TEXT,
    slotDurationMinutes: 30,
    active: true,
    displayOrder: 3,
  },
  {
    id: 'dr-meghana-subramanyam',
    fullName: 'Dr. Meghana Subramanyam',
    designation: 'Consultant',
    qualification: PENDING_VERIFICATION_TEXT,
    specialization: PENDING_VERIFICATION_TEXT,
    medicalRegistration: PENDING_VERIFICATION_TEXT,
    experience: PENDING_VERIFICATION_TEXT,
    consultationFee: PENDING_VERIFICATION_TEXT,
    departmentId: '',
    departmentName: PENDING_VERIFICATION_TEXT,
    availableWeekdays: DEFAULT_WEEKDAYS,
    timeSlots: DEFAULT_TIME_SLOTS,
    consultationTimings: PENDING_VERIFICATION_TEXT,
    slotDurationMinutes: 30,
    active: true,
    displayOrder: 4,
  },
];

export const SEED_FACILITIES: FacilityRecord[] = [
  {
    id: 'modular-operation-theatres',
    titleEn: 'Modular Operation Theatres',
    titleTe: 'మాడ్యులర్ ఆపరేషన్ థియేటర్లు',
    descriptionEn: 'Dedicated surgical suite infrastructure supporting planned and acute procedures. Technical specifications editable in Admin.',
    descriptionTe: 'శస్త్రచికిత్సల కోసం ఏర్పాటు చేసిన ప్రత్యేక మాడ్యులర్ ఆపరేషన్ థియేటర్ సౌకర్యాలు.',
    iconKey: 'activity',
    imageUrl: HOSPITAL_MEDIA.operationTheatre,
    active: true,
    displayOrder: 1,
  },
  {
    id: 'intensive-care-units',
    titleEn: 'Intensive Care Units',
    titleTe: 'ఇంటెన్సివ్ కేర్ యూనిట్లు (ICU)',
    descriptionEn: 'Critical care patient bays for close monitoring and post-operative recovery.',
    descriptionTe: 'నిరంతర పర్యవేక్షణ మరియు అత్యవసర సంరక్షణ కోసం ఐసియు విభాగం.',
    iconKey: 'heart-pulse',
    imageUrl: HOSPITAL_MEDIA.icuWard,
    active: true,
    displayOrder: 2,
  },
  {
    id: 'diagnostic-laboratory',
    titleEn: 'Diagnostic Laboratory',
    titleTe: 'డయాగ్నస్టిక్ ల్యాబొరేటరీ',
    descriptionEn: 'In-house clinical laboratory services assisting outpatient and inpatient evaluation.',
    descriptionTe: 'రోగనిర్ధారణ కోసం అంతర్గత క్లినికల్ ల్యాబొరేటరీ సేవలు.',
    iconKey: 'microscope',
    imageUrl: HOSPITAL_MEDIA.diagnosticLab,
    active: true,
    displayOrder: 3,
  },
  {
    id: 'emergency-services-24-7',
    titleEn: '24/7 Emergency Services',
    titleTe: '24/7 అత్యవసర సేవలు',
    descriptionEn: 'Round-the-clock emergency and trauma contact desk available at 08922 242455.',
    descriptionTe: 'రాత్రింబవళ్లు అత్యవసర మరియు ట్రామా సంప్రదింపు సేవలు: 08922 242455.',
    iconKey: 'ambulance',
    imageUrl: HOSPITAL_MEDIA.receptionAtrium,
    active: true,
    displayOrder: 4,
  },
  {
    id: 'in-house-pharmacy',
    titleEn: 'In-House Pharmacy',
    titleTe: 'ఇన్-హౌస్ ఫార్మసీ',
    descriptionEn: 'On-campus pharmacy supporting prescribed outpatient and inpatient medications.',
    descriptionTe: 'రోగులకు మందులు అందించే ఆసుపత్రి అంతర్గత ఫార్మసీ.',
    iconKey: 'pill',
    active: true,
    displayOrder: 5,
  },
  {
    id: 'dietary-nutritional-services',
    titleEn: 'Dietary & Nutritional Services',
    titleTe: 'ఆహార & పోషకాహార సేవలు',
    descriptionEn: 'Nutritional guidance supporting inpatient recovery and patient care.',
    descriptionTe: 'రోగుల కోలుకోవడానికి తోడ్పడే పోషకాహార మార్గదర్శకత్వం.',
    iconKey: 'utensils',
    active: true,
    displayOrder: 6,
  },
  {
    id: 'surgical-services',
    titleEn: 'Surgical Services',
    titleTe: 'శస్త్రచికిత్స సేవలు',
    descriptionEn: 'Coordinated pre-operative evaluation, operative care, and post-operative follow-up.',
    descriptionTe: 'శస్త్రచికిత్సకు ముందు మరియు తర్వాత సమన్వయ వైద్య సంరక్షణ.',
    iconKey: 'shield-plus',
    active: true,
    displayOrder: 7,
  },
  {
    id: 'diagnostic-services',
    titleEn: 'Diagnostic Services',
    titleTe: 'రోగనిర్ధారణ సేవలు',
    descriptionEn: 'Hospital diagnostic evaluation supporting timely clinical review. Specific equipment list editable in Admin.',
    descriptionTe: 'ఖచ్చితమైన వైద్య సమీక్ష కోసం ఆసుపత్రి రోగనిర్ధారణ సేవలు.',
    iconKey: 'clipboard-check',
    active: true,
    displayOrder: 8,
  },
];
