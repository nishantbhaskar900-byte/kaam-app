'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { MenuModal, PermissionsModal } from '@/components/MyOfizoModals';
import RegisterProviderForm from '@/components/RegisterProviderform';
import ProviderSuggestions from '@/components/ProviderSuggestions';
import WorkerJobRequestsPanel from '@/components/WorkerJobRequestsPanel';
import FirstTimeOnboarding, { type SeekerJobCard } from '@/components/FirstTimeOnboarding';

const SECURITY_QUESTIONS: string[] = [
  'What is the name of your first school or hometown?',
  'What is your favorite childhood nickname?',
  'What was the name of your first pet or favorite animal?',
  'What is your favorite dish or street food?',
  'Who is your favorite teacher, coach, or mentor?',
  'What is the make or model of your first cycle, bike, or car?',
  'In which city or town did your parents meet?',
  'What is a memorable festival or trip from your childhood?',
];

const GLOBAL_JOB_AND_HELP_TYPES: string[] = [
  // General & Daily Help
  'Helper',
  'Daily Wage Worker',
  'General Laborer',
  'Errand Runner',
  'Personal Assistant',
  'Queue / Line Stander',
  'Document Pickup & Drop',
  'Market Shopping Helper',
  'Hospital / Elder Companion',
  'Babysitter / Nanny',
  'House Sitter',
  'Pet Walker / Pet Sitter',
  'Groomer / Dog Walker',

  // Home Repairs, Maintenance & Trades
  'Electrician',
  'Plumber',
  'Carpenter',
  'Painter',
  'Mason / Mistri',
  'Welder / Fabricator',
  'Tile & Marble Layer',
  'False Ceiling Installer',
  'POP / Plaster Worker',
  'Glass & Mirror Fitter',
  'Locksmith',
  'Waterproofing Specialist',
  'Termite & Pest Control',
  'AC Technician',
  'Refrigerator & Fridge Technician',
  'Washing Machine Technician',
  'Microwave & Geyser Technician',
  'RO / Water Purifier Technician',
  'Inverter & Solar Technician',
  'CCTV & Security Camera Installer',
  'Smart Home & Doorbell Installer',
  'Curtain & Blind Installer',
  'Furniture Assembler',
  'Sofa & Mattress Cleaner',

  // Shifting, Packing, Loading & Transport
  'Loader / Packer',
  'House Shifting Helper',
  'Tempo / Pickup Driver',
  'Car Driver',
  'Cab / Taxi Driver',
  'Auto / E-Rickshaw Driver',
  'Truck / Heavy Vehicle Driver',
  'Crane / Forklift Operator',
  'JCB / Excavator Operator',
  'Delivery Partner',
  'Parcel & Courier Rider',
  'Grocery & Food Delivery',
  'Medicine Delivery Helper',

  // Cleaning & Housekeeping
  'Cleaner',
  'Deep House Cleaner',
  'Maid / Domestic Help',
  'Cook / Kitchen Helper',
  'Home Chef / Meal Prep',
  'Dishwasher / Utensil Cleaner',
  'Bathroom & Toilet Cleaner',
  'Office Cleaner / Janitor',
  'Window & Facade Cleaner',
  'Car Washer & Detailer',
  'Laundry & Ironing Helper',

  // Construction & Industrial
  'Construction Helper',
  'Bar Bender / Steel Fixer',
  'Scaffolding Worker',
  'Road & Paving Worker',
  'Warehouse Picker & Packer',
  'Factory Machine Operator',
  'Quality Check / Packaging Helper',
  'Boilerman / Plant Helper',
  'Generator Operator',
  'Watchman / Security Guard',
  'Bouncer / Event Security',

  // Events, Hospitality, Retail & Shops
  'Event Staff',
  'Wedding & Party Helper',
  'Catering Server / Waiter',
  'Bartender / Barista',
  'Stage / Tent / Lighting Setup',
  'Sound & DJ Helper',
  'Photographer / Videographer',
  'Photo / Video Editor',
  'Shop Assistant / Salesperson',
  'Store Stocking & Merchandiser',
  'Cashier / Billing Helper',
  'Promoter / Flyer Distributor',
  'Receptionist / Front Desk',
  'Office Boy / Peon',
  'Data Entry / Computer Operator',

  // Agriculture, Gardening & Outdoor
  'Gardener / Mali',
  'Lawn & Hedge Trimmer',
  'Tree Cutter / Pruner',
  'Farm Worker / Krishi Sahayak',
  'Irrigation & Pump Helper',
  'Dairy / Cattle Caretaker',
  'Poultry Farm Helper',

  // Tutoring, Care, Fitness & Creative
  'Home Tutor',
  'Math / Science / English Tutor',
  'Computer / Coding Tutor',
  'Music / Dance / Art Instructor',
  'Yoga / Fitness Trainer',
  'Physiotherapy / Rehab Helper',
  'Tailor / Alteration Specialist',
  'Beautician / Makeup Artist',
  'Hair Stylist / Barber',
  'Mehndi Artist',
  'Graphic Designer',
  'Social Media / Content Helper',
  'Translation / Typing Helper',
  'Other / Custom Help',
];

const JOB_TYPES = GLOBAL_JOB_AND_HELP_TYPES;

const MODE_STORAGE_KEY = 'myofizo_app_mode_v2';
const SEEN_NOTIFS_STORAGE_KEY = 'myofizo_seen_notification_ids_v1';
const LANG_STORAGE_KEY = 'myofizo_app_language_v1';
const RECENT_SEARCH_STORAGE_KEY = 'myofizo_recent_role_searches_v1';
const SEEN_MESSAGES_STORAGE_KEY = 'myofizo_seen_message_ids_v1';
const ONBOARDING_DONE_KEY = 'myofizo_onboarding_done_v1';
const SEEKER_CARD_KEY = 'myofizo_seeker_job_card_v1';
const PERMISSIONS_GRANTED_KEY = 'myofizo_permissions_granted';
const THEME_STORAGE_KEY = 'myofizo_selected_theme_v1';

export type AppLanguage = 'en' | 'hi' | 'gu' | 'mr' | 'ta' | 'te' | 'bn' | 'pa';
export type AppThemeId = 'default' | 'theme1_workflow' | 'theme2_emerald' | 'theme3_amber';

const THEME_OPTIONS: {
  id: AppThemeId;
  name: string;
  badge: string;
  description: string;
  accentSwatch: string;
}[] = [
  {
    id: 'default',
    name: 'Default Theme',
    badge: 'Current',
    description: 'Standard MyOfizo clean slate & blue/sky interface.',
    accentSwatch: 'from-blue-600 to-sky-500',
  },
  {
    id: 'theme1_workflow',
    name: 'Theme 1 • Work Flow Watermark',
    badge: 'Premium',
    description: 'Animated hiring, working & earning line-art watermark across cards.',
    accentSwatch: 'from-blue-600 via-teal-500 to-emerald-500',
  },
  {
    id: 'theme2_emerald',
    name: 'Theme 2 • Emerald Field',
    badge: 'Premium',
    description: 'Crisp emerald & mint surface accents for daily local work.',
    accentSwatch: 'from-emerald-600 to-teal-500',
  },
  {
    id: 'theme3_amber',
    name: 'Theme 3 • Amber Dusk',
    badge: 'Premium',
    description: 'Warm amber & deep slate twilight accents for evening shifts.',
    accentSwatch: 'from-amber-500 to-orange-600',
  },
];

export const SUPPORTED_LANGUAGES: { code: AppLanguage; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা' },
  { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
];

function normalizeLanguageCode(raw: unknown): AppLanguage {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'en' || val.startsWith('en-') || val === 'english') return 'en';
  if (val === 'hi' || val.startsWith('hi-') || val === 'hindi') return 'hi';
  if (val === 'gu' || val.startsWith('gu-') || val === 'gujarati') return 'gu';
  if (val === 'mr' || val.startsWith('mr-') || val === 'marathi') return 'mr';
  if (val === 'ta' || val.startsWith('ta-') || val === 'tamil') return 'ta';
  if (val === 'te' || val.startsWith('te-') || val === 'telugu') return 'te';
  if (val === 'bn' || val.startsWith('bn-') || val === 'bengali') return 'bn';
  if (val === 'pa' || val.startsWith('pa-') || val === 'punjabi') return 'pa';
  return 'en';
}

function formatDisplayPhone(rawPhone?: string | null): string {
  if (!rawPhone) return '';
  const trimmed = String(rawPhone).trim();
  const match = trimmed.match(/^(\+\d{1,4})[\s-]?(\d+)$/);
  if (match) {
    return `${match[1]} ${match[2]}`;
  }
  return trimmed;
}

function maskPasswordValue(raw?: string | null): string {
  const val = String(raw || '');
  if (!val) return '••••••••';
  if (val.length <= 4) {
    return `${val.slice(0, 1)}${'*'.repeat(Math.max(1, val.length - 1))}`;
  }
  const firstTwo = val.slice(0, 2);
  const lastTwo = val.slice(-2);
  const stars = '*'.repeat(Math.min(8, Math.max(3, val.length - 4)));
  return `${firstTwo}${stars}${lastTwo}`;
}

async function hashSecurityAnswer(answer: string): Promise<string> {
  const normalized = answer.trim().toLowerCase().replace(/\s+/g, ' ');
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(`myofizo_sec_v1:${normalized}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `plain:${normalized}`;
}

export function buildGoogleMapsDirectionsUrl(job: any): string | null {
  const lat = job?.lat ?? job?.latitude ?? job?.location_lat;
  const lng = job?.lng ?? job?.longitude ?? job?.location_lng;

  if (
    lat !== undefined &&
    lat !== null &&
    lng !== undefined &&
    lng !== null &&
    `${lat}` !== '' &&
    `${lng}` !== ''
  ) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
  }

  const place = (job?.location_name || job?.location || job?.address || '').trim();
  if (place) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`;
  }

  return null;
}

function WorkFlowWatermarkLayer() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      <style>{`
        @keyframes wfFlowBeam {
          0% { stroke-dashoffset: 900; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes wfFlowBeamReverse {
          0% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: 900; }
        }
        @keyframes wfRadarPing {
          0% { transform: scale(0.85); opacity: 0.75; }
          70% { transform: scale(1.45); opacity: 0; }
          100% { transform: scale(1.45); opacity: 0; }
        }
        @keyframes wfSlowSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes wfFloatNode {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-9px); }
        }
        @keyframes wfRiseRupee {
          0% { transform: translateY(8px); opacity: 0; }
          30% { opacity: 0.85; }
          80% { opacity: 0.85; }
          100% { transform: translateY(-24px); opacity: 0; }
        }
        .wf-beam-1 {
          stroke-dasharray: 180 720;
          animation: wfFlowBeam 7s linear infinite;
        }
        .wf-beam-2 {
          stroke-dasharray: 140 760;
          animation: wfFlowBeamReverse 9.5s linear infinite;
        }
        .wf-radar {
          transform-origin: center;
          transform-box: fill-box;
          animation: wfRadarPing 3.2s cubic-bezier(0.16, 1, 0.3, 1) infinite;
        }
        .wf-gear {
          transform-origin: center;
          transform-box: fill-box;
          animation: wfSlowSpin 14s linear infinite;
        }
        .wf-float-1 { animation: wfFloatNode 5s ease-in-out infinite; }
        .wf-float-2 { animation: wfFloatNode 6s ease-in-out infinite 1.2s; }
        .wf-float-3 { animation: wfFloatNode 5.5s ease-in-out infinite 2.4s; }
        .wf-rupee-1 { animation: wfRiseRupee 3.5s ease-in-out infinite; }
        .wf-rupee-2 { animation: wfRiseRupee 3.5s ease-in-out infinite 1.75s; }
      `}</style>

      <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-blue-500/[0.06] blur-2xl" />
      <div className="absolute top-[42%] -left-12 w-48 h-48 rounded-full bg-emerald-500/[0.07] blur-2xl" />
      <div className="absolute -bottom-10 right-2 w-48 h-48 rounded-full bg-emerald-500/[0.06] blur-2xl" />

      <svg
        className="w-full h-full opacity-[0.26]"
        viewBox="0 0 360 660"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="myofizoHireGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#2563EB" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="myofizoEarnGrad" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#059669" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        <path
          d="M -15 78 C 85 78, 110 175, 235 175 C 330 175, 325 300, 175 318 C 35 335, 35 465, 195 480 C 310 490, 325 585, 375 595"
          stroke="#94A3B8"
          strokeWidth="1.15"
          strokeDasharray="3 5"
          opacity="0.55"
        />
        <path
          d="M 375 115 C 265 115, 250 235, 115 245 C 10 253, 25 395, 175 408 C 305 420, 290 540, -15 550"
          stroke="#94A3B8"
          strokeWidth="1.15"
          strokeDasharray="3 6"
          opacity="0.45"
        />

        <path
          d="M -15 78 C 85 78, 110 175, 235 175 C 330 175, 325 300, 175 318 C 35 335, 35 465, 195 480 C 310 490, 325 585, 375 595"
          stroke="url(#myofizoHireGrad)"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="wf-beam-1"
        />
        <path
          d="M 375 115 C 265 115, 250 235, 115 245 C 10 253, 25 395, 175 408 C 305 420, 290 540, -15 550"
          stroke="url(#myofizoEarnGrad)"
          strokeWidth="2.2"
          strokeLinecap="round"
          className="wf-beam-2"
        />

        {/* 1. Hiring Illustration */}
        <g transform="translate(238, 42)" className="wf-float-1">
          <circle cx="48" cy="48" r="36" stroke="#2563EB" strokeWidth="1.2" className="wf-radar" />
          <circle cx="48" cy="48" r="34" stroke="#2563EB" strokeWidth="1.2" strokeDasharray="4 4" />
          <path
            d="M26 48 L36 39 C39 36.5, 43 37, 46 39.5 L51 44 C53.5 46, 57 45.5, 59 43 L68 35"
            stroke="#2563EB"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M31 53 L41 61 C44 63.5, 48 63, 51 60.5 L64 49"
            stroke="#059669"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="34" r="4.5" stroke="#2563EB" strokeWidth="1.6" fill="#FFFFFF" />
          <circle cx="72" cy="34" r="4.5" stroke="#059669" strokeWidth="1.6" fill="#FFFFFF" />
        </g>

        {/* 2. Working Illustration */}
        <g transform="translate(22, 238)" className="wf-float-2">
          <g className="wf-gear">
            <circle cx="46" cy="46" r="34" stroke="#059669" strokeWidth="1.3" strokeDasharray="6 4" />
          </g>
          <circle cx="44" cy="30" r="5.5" stroke="#059669" strokeWidth="1.8" fill="#FFFFFF" />
          <path d="M37 28 H52" stroke="#2563EB" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M34 55 L41 40 L52 43 L59 55"
            stroke="#059669"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="49"
            y="32"
            width="14"
            height="11"
            rx="2"
            stroke="#2563EB"
            strokeWidth="1.7"
            fill="#FFFFFF"
          />
        </g>

        {/* 3. Earning Illustration */}
        <g transform="translate(225, 445)" className="wf-float-3">
          <path
            d="M14 74 L34 58 L48 64 L78 36"
            stroke="#2563EB"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M68 36 H78 V46"
            stroke="#2563EB"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="48" cy="46" r="24" fill="#FFFFFF" stroke="#059669" strokeWidth="1.8" />
          <circle cx="48" cy="46" r="19" stroke="#059669" strokeWidth="1.1" strokeDasharray="3 3" />
          <text
            x="48"
            y="53"
            textAnchor="middle"
            fill="#059669"
            fontSize="20"
            fontWeight="700"
            fontFamily="Inter, sans-serif"
          >
            ₹
          </text>
          <g className="wf-rupee-1">
            <circle cx="74" cy="24" r="2.8" fill="#059669" />
          </g>
          <g className="wf-rupee-2">
            <circle cx="22" cy="28" r="2.5" fill="#2563EB" />
          </g>
        </g>
      </svg>
    </div>
  );
}

const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  en: {
    appName: 'MyOfizo',
    tagline: 'Daily Work • Instant Orders • Trusted Network',
    login: 'Log In',
    signup: 'Sign Up',
    phoneNumber: 'Phone Number',
    jobPost: 'Job Post',
    jobFind: 'Job Find',
    tapToSwitch: 'Tap to Switch',
    postNewJob: '+ Post Your Gig',
    closePostForm: 'Close Post Your Gig Form',
    search: 'Search',
    searchRoleAreaPlaceholder: 'Search worker, role, or area...',
    recentSearches: 'Recent Searches',
    clear: 'Clear',
    useCurrentLocation: 'Use Current Location',
    gettingLocation: 'Detecting location...',
    refreshLocation: 'Refresh Location',
    refreshingLocation: 'Refreshing...',
    openInMaps: 'Open in Maps (Directions)',
    suggestions: 'Suggestions',
    suggestionsEmpty: 'People who complete your jobs will appear here as suggestions to connect.',
    activeJobsSchedule: 'Active Jobs & Schedule',
    noScheduledJobs: 'No active scheduled jobs.',
    openPanel: 'Open',
    closePanel: 'Close',
    availableJobs: 'Available Jobs',
    noAvailableJobs: 'No available jobs nearby right now.',
    sort: 'Sort:',
    sortDistance: 'Distance from you',
    sortDate: 'Date',
    sortPayHigh: 'Pay: High to Low',
    sortPayLow: 'Pay: Low to High',
    searchJobsLabel: 'Search Jobs (Date, Time, Place, Name)',
    searchJobsPlaceholder: 'Search by date, time, place, or job/person name...',
    sortDateWise: 'Date Wise',
    sortCompleted: 'Completed',
    sortCancelledByYou: 'Cancelled by You',
    sortAutoCancelled: 'Auto-Cancelled',
    noMatchingActiveJobs: 'No matching active jobs.',
    noHistoryJobs: 'No completed or cancelled jobs in history yet.',
    sortCancelled: 'Cancelled',
    yourUsernameName: 'Your Username / Name',
    searchPeopleLabel: 'Search People (Name, Username, Mobile Number)',
    searchPeoplePlaceholder: 'Search by name, username, or phone...',
    messageCentre: 'Message Centre',
    openFullScreen: 'Open Full Screen',
    noMessagesYet: 'No messages yet.',
    activeJobs: 'Active Jobs',
    history: 'History',
    messages: 'Messages',
    home: 'Home',
    yourJobs: 'Your Jobs',
    connect: 'Connect',
    you: 'You',
    notifications: 'Notifications',
    close: 'Close',
    changeLanguage: 'Change Language',
    settings: 'Settings',
    privacySecurity: 'Privacy & Security',
    refer: 'Refer',
    aboutUs: 'About Us',
    logout: 'Log Out',
    registerWorkCard: 'Register Work Card',
    joinMyOfizo: 'Join MyOfizo',
    joinMyOfizoSub: 'Register to work & get daily jobs',
    myRating: 'My Rating',
    theme: 'Theme',
  },
  hi: {
    appName: 'MyOfizo',
    tagline: 'दैनिक काम • तुरंत ऑर्डर • भरोसेमंद नेटवर्क',
    login: 'लॉग इन',
    signup: 'साइन अप',
    phoneNumber: 'फ़ोन नंबर',
    jobPost: 'जॉब पोस्ट',
    jobFind: 'जॉब खोजें',
    tapToSwitch: 'बदलने के लिए टैप करें',
    postNewJob: '+ अपनी गिग पोस्ट करें',
    closePostForm: 'गिग फॉर्म बंद करें',
    search: 'खोजें',
    searchRoleAreaPlaceholder: 'वर्कर, काम का प्रकार या क्षेत्र खोजें...',
    recentSearches: 'पिछली खोज',
    clear: 'साफ़ करें',
    useCurrentLocation: 'वर्तमान लोकेशन लें',
    gettingLocation: 'लोकेशन ली जा रही है...',
    refreshLocation: 'लोकेशन रिफ्रेश करें',
    refreshingLocation: 'रिफ्रेश हो रहा है...',
    openInMaps: 'मैप्स में दिशा देखें (Directions)',
    suggestions: 'सुझाव',
    suggestionsEmpty: 'जो लोग आपका काम पूरा करेंगे, वे यहाँ कनेक्ट करने के सुझाव के रूप में दिखेंगे।',
    activeJobsSchedule: 'सक्रिय काम और शेड्यूल',
    noScheduledJobs: 'कोई सक्रिय शेड्यूल्ड जॉब नहीं है।',
    openPanel: 'खोलें',
    closePanel: 'बंद करें',
    availableJobs: 'उपलब्ध जॉब्स',
    noAvailableJobs: 'अभी आस-पास कोई उपलब्ध जॉब नहीं है।',
    sort: 'क्रम:',
    sortDistance: 'आपसे दूरी के अनुसार',
    sortDate: 'तारीख',
    sortPayHigh: 'वेतन: ज़्यादा से कम',
    sortPayLow: 'वेतन: कम से ज़्यादा',
    searchJobsLabel: 'जॉब खोजें (तारीख, समय, जगह, नाम)',
    searchJobsPlaceholder: 'तारीख, समय, जगह या जॉब/व्यक्ति के नाम से खोजें...',
    sortDateWise: 'तारीख के अनुसार',
    sortCompleted: 'पूर्ण',
    sortCancelledByYou: 'आपके द्वारा रद्द',
    sortAutoCancelled: 'स्वतः रद्द',
    noMatchingActiveJobs: 'कोई मेल खाती सक्रिय जॉब नहीं मिली।',
    noHistoryJobs: 'इतिहास में अभी कोई पूर्ण या रद्द जॉब नहीं है।',
    sortCancelled: 'रद्द',
    yourUsernameName: 'आपका यूज़रनेम / नाम',
    searchPeopleLabel: 'लोग खोजें (नाम, यूज़रनेम, मोबाइल नंबर)',
    searchPeoplePlaceholder: 'नाम, यूज़रनेम या फ़ोन से खोजें...',
    messageCentre: 'मैसेज सेंटर',
    openFullScreen: 'पूरी स्क्रीन खोलें',
    noMessagesYet: 'अभी कोई संदेश नहीं है।',
    activeJobs: 'सक्रिय जॉब्स',
    history: 'इतिहास',
    messages: 'संदेश',
    home: 'होम',
    yourJobs: 'आपकी जॉब्स',
    connect: 'कनेक्ट',
    you: 'आप',
    notifications: 'सूचनाएं',
    close: 'बंद करें',
    changeLanguage: 'भाषा बदलें',
    settings: 'सेटिंग्स',
    privacySecurity: 'गोपनीयता और सुरक्षा',
    refer: 'रेफ़र करें',
    aboutUs: 'हमारे बारे में',
    logout: 'लॉग आउट',
    registerWorkCard: 'वर्क कार्ड रजिस्टर करें',
    joinMyOfizo: 'MyOfizo से जुड़ें',
    joinMyOfizoSub: 'काम करने और रोज़ाना जॉब पाने के लिए रजिस्टर करें',
    myRating: 'मेरी रेटिंग',
    theme: 'थीम',
  },
  gu: {
    appName: 'MyOfizo',
    tagline: 'દૈનિક કામ • ત્વરિત ઓર્ડર • વિશ્વસનીય નેટવર્ક',
    login: 'લોગ ઇન',
    signup: 'સાઇન અપ',
    phoneNumber: 'ફોન નંબર',
    jobPost: 'જોબ પોસ્ટ',
    jobFind: 'જોબ શોધો',
    tapToSwitch: 'બદલવા માટે ટેપ કરો',
    postNewJob: '+ તમારી ગિગ પોસ્ટ કરો',
    closePostForm: 'ફોર્મ બંધ કરો',
    search: 'શોધો',
    searchRoleAreaPlaceholder: 'વર્કર, રોલ અથવા વિસ્તાર શોધો...',
    recentSearches: 'તાજેતરની શોધ',
    clear: 'સાફ કરો',
    useCurrentLocation: 'વર્તમાન લોકેશન લો',
    gettingLocation: 'લોકેશન શોધી રહ્યા છીએ...',
    refreshLocation: 'લોકેશન રિફ્રેશ કરો',
    refreshingLocation: 'રિફ્રેશ થઈ રહ્યું છે...',
    openInMaps: 'મેપ્સમાં દિશા જુઓ (Directions)',
    suggestions: 'સૂચનો',
    suggestionsEmpty: 'જે લોકો તમારું કામ પૂર્ણ કરશે તેઓ કનેક્ટ કરવા માટે અહીં સૂચન તરીકે દેખાશે.',
    activeJobsSchedule: 'સક્રિય કામ અને શેડ્યૂલ',
    noScheduledJobs: 'કોઈ સક્રિય શેડ્યૂલ્ડ જોબ નથી.',
    openPanel: 'ખોલો',
    closePanel: 'બંધ કરો',
    availableJobs: 'ઉપલબ્ધ જોબ્સ',
    noAvailableJobs: 'અત્યારે નજીકમાં કોઈ ઉપલબ્ધ જોબ નથી.',
    sort: 'ક્રમ:',
    sortDistance: 'તમારાથી અંતર મુજબ',
    sortDate: 'તારીખ',
    sortPayHigh: 'પગાર: વધુથી ઓછો',
    sortPayLow: 'પગાર: ઓછાથી વધુ',
    searchJobsLabel: 'જોબ શોધો (તારીખ, સમય, સ્થળ, નામ)',
    searchJobsPlaceholder: 'તારીખ, સમય, સ્થળ અથવા જોબ/વ્યક્તિના નામથી શોધો...',
    sortDateWise: 'તારીખ મુજબ',
    sortCompleted: 'પૂર્ણ',
    sortCancelledByYou: 'તમારા દ્વારા રદ કરેલ',
    sortAutoCancelled: 'ઓટો-રદ',
    noMatchingActiveJobs: 'કોઈ મેળ ખાતી સક્રિય જોબ નથી.',
    noHistoryJobs: 'હિસ્ટ્રીમાં હજુ કોઈ પૂર્ણ અથવા રદ કરેલ જોબ નથી.',
    sortCancelled: 'રદ કરેલ',
    yourUsernameName: 'તમારું યુઝરનેમ / નામ',
    searchPeopleLabel: 'લોકો શોધો (નામ, યુઝરનેમ, મોબાઈલ નંબર)',
    searchPeoplePlaceholder: 'નામ, યુઝરનેમ અથવા ફોનથી શોધો...',
    messageCentre: 'મેસેજ સેન્ટર',
    openFullScreen: 'ફુલ સ્ક્રીન ખોલો',
    noMessagesYet: 'હજુ સુધી કોઈ સંદેશ નથી.',
    activeJobs: 'સક્રિય જોબ્સ',
    history: 'ઇતિહાસ',
    messages: 'સંદેશા',
    home: 'હોમ',
    yourJobs: 'તમારી જોબ્સ',
    connect: 'કનેક્ટ',
    you: 'તમે',
    notifications: 'સૂચનાઓ',
    close: 'બંધ કરો',
    changeLanguage: 'ભાષા બદલો',
    settings: 'સેટિંગ્સ',
    privacySecurity: 'ગોપનીયતા અને સુરક્ષા',
    refer: 'રેફર કરો',
    aboutUs: 'અમારા વિશે',
    logout: 'લોગ આઉટ',
    registerWorkCard: 'વર્ક કાર્ડ નોંધાવો',
    joinMyOfizo: 'MyOfizo માં જોડાઓ',
    joinMyOfizoSub: 'કામ કરવા અને દૈનિક નોકરી મેળવવા માટે રજિસ્ટર કરો',
    myRating: 'મારું રેટિંગ',
    theme: 'થીમ',
  },
  mr: {
    appName: 'MyOfizo',
    tagline: 'दैनंदिन काम • त्वरित ऑर्डर • विश्वासार्ह नेटवर्क',
    login: 'लॉग इन',
    signup: 'साइन अप',
    phoneNumber: 'फोन नंबर',
    jobPost: 'जॉब पोस्ट',
    jobFind: 'जॉब शोधा',
    tapToSwitch: 'बदलण्यासाठी टॅप करा',
    postNewJob: '+ तुमची गिग पोस्ट करा',
    closePostForm: 'फॉर्म बंद करा',
    search: 'शोधा',
    searchRoleAreaPlaceholder: 'कामगार, भूमिका किंवा परिसर शोधा...',
    recentSearches: 'मागील शोध',
    clear: 'साफ करा',
    useCurrentLocation: 'सध्याचे लोकेशन घ्या',
    gettingLocation: 'लोकेशन घेत आहे...',
    refreshLocation: 'लोकेशन रिफ्रेश करा',
    refreshingLocation: 'रिफ्रेश होत आहे...',
    openInMaps: 'मॅप्समध्ये दिशा पहा (Directions)',
    suggestions: 'सुचना / सुचवलेले',
    suggestionsEmpty: 'तुमचे काम पूर्ण करणारे लोक कनेक्ट करण्यासाठी येथे सुचवलेले दिसतील.',
    activeJobsSchedule: 'सक्रिय कामे आणि वेळापत्रक',
    noScheduledJobs: 'कोणतेही सक्रिय शेड्यूल्ड जॉब्स नाहीत.',
    openPanel: 'उघडा',
    closePanel: 'बंद करा',
    availableJobs: 'उपलब्ध जॉब्स',
    noAvailableJobs: 'सध्या जवळपास कोणतेही उपलब्ध जॉब्स नाहीत.',
    sort: 'क्रम:',
    sortDistance: 'तुमच्यापासूनच्या अंतरानुसार',
    sortDate: 'तारीख',
    sortPayHigh: 'मानधन: जास्त ते कमी',
    sortPayLow: 'मानधन: कमी ते जास्त',
    searchJobsLabel: 'जॉब शोधा (तारीख, वेळ, ठिकाण, नाव)',
    searchJobsPlaceholder: 'तारीख, वेळ, ठिकाण किंवा जॉब/व्यक्तीच्या नावाने शोधा...',
    sortDateWise: 'तारीखानुसार',
    sortCompleted: 'पूर्ण',
    sortCancelledByYou: 'तुम्ही रद्द केलेले',
    sortAutoCancelled: 'स्वयंचलित रद्द',
    noMatchingActiveJobs: 'कोणतेही जुळणारे सक्रिय जॉब्स नाहीत.',
    noHistoryJobs: 'इतिहासात अद्याप पूर्ण किंवा रद्द केलेले जॉब्स नाहीत.',
    sortCancelled: 'रद्द केलेले',
    yourUsernameName: 'तुमचे युझरनेम / नाव',
    searchPeopleLabel: 'लोक शोधा (नाव, युझरनेम, मोबाईल नंबर)',
    searchPeoplePlaceholder: 'नाव, युझरनेम किंवा फोनने शोधा...',
    messageCentre: 'मेसेज सेंटर',
    openFullScreen: 'पूर्ण स्क्रीन उघडा',
    noMessagesYet: 'अद्याप कोणतेही संदेश नाहीत.',
    activeJobs: 'सक्रिय जॉब्स',
    history: 'इतिहास',
    messages: 'संदेश',
    home: 'होम',
    yourJobs: 'तुमचे जॉब्स',
    connect: 'कनेक्ट',
    you: 'तुम्ही',
    notifications: 'सूचना',
    close: 'बंद करा',
    changeLanguage: 'भाषा बदला',
    settings: 'सेटिंग्ज',
    privacySecurity: 'गोपनीयता आणि सुरक्षा',
    refer: 'रेफर करा',
    aboutUs: 'आमच्याबद्दल',
    logout: 'लॉग आउट',
    registerWorkCard: 'वर्क कार्ड नोंदणी',
    joinMyOfizo: 'MyOfizo मध्ये सामील व्हा',
    joinMyOfizoSub: 'काम करण्यासाठी आणि रोजची कामे मिळवण्यासाठी नोंदणी करा',
    myRating: 'माझे रेटिंग',
    theme: 'थीम',
  },
  ta: {
    appName: 'MyOfizo',
    tagline: 'தினசரி வேலை • உடனடி ஆர்டர் • நம்பகமான வலைப்பின்னல்',
    login: 'உள்நுழைக',
    signup: 'பதிவு செய்க',
    phoneNumber: 'தொலைபேசி எண்',
    jobPost: 'வேலை பதிவு',
    jobFind: 'வேலை தேடு',
    tapToSwitch: 'மாற்ற தட்டவும்',
    postNewJob: '+ உங்கள் கிக் பதிவு செய்க',
    closePostForm: 'படிவத்தை மூடு',
    search: 'தேடு',
    searchRoleAreaPlaceholder: 'பணியாளர், பணி அல்லது பகுதியைத் தேடுங்கள்...',
    recentSearches: 'சமீபத்திய தேடல்கள்',
    clear: 'அழி',
    useCurrentLocation: 'தற்போதைய இருப்பிடத்தை எடு',
    gettingLocation: 'இருப்பிடம் எடுக்கப்படுகிறது...',
    refreshLocation: 'இருப்பிடத்தை புதுப்பி',
    refreshingLocation: 'புதுப்பிக்கிறது...',
    openInMaps: 'மேப்ஸில் வழி காண்க (Directions)',
    suggestions: 'பரிந்துரைகள்',
    suggestionsEmpty: 'உங்கள் வேலையை முடிப்பவர்கள் இணைக்க பரிந்துரைகளாக இங்கே தோன்றுவார்கள்.',
    activeJobsSchedule: 'செயலில் உள்ள வேலைகள் & அட்டவணை',
    noScheduledJobs: 'செயலில் உள்ள திட்டமிடப்பட்ட வேலைகள் இல்லை.',
    openPanel: 'திற',
    closePanel: 'மூடு',
    availableJobs: 'கிடைக்கும் வேலைகள்',
    noAvailableJobs: 'அருகில் இப்போது வேலைகள் எதுவும் இல்லை.',
    sort: 'வரிசை:',
    sortDistance: 'உங்களிடமிருந்து தூரம்',
    sortDate: 'தேதி',
    sortPayHigh: 'ஊதியம்: அதிகம் முதல் குறைவு',
    sortPayLow: 'ஊதியம்: குறைவு முதல் அதிகம்',
    searchJobsLabel: 'வேலைகளைத் தேடுங்கள் (தேதி, நேரம், இடம், பெயர்)',
    searchJobsPlaceholder: 'தேதி, நேரம், இடம் அல்லது பெயரால் தேடுங்கள்...',
    sortDateWise: 'தேதி வாரியாக',
    sortCompleted: 'முடிந்தது',
    sortCancelledByYou: 'நீங்கள் ரத்து செய்தவை',
    sortAutoCancelled: 'தானாக ரத்து',
    noMatchingActiveJobs: 'பொருந்தும் செயலில் உள்ள வேலைகள் இல்லை.',
    noHistoryJobs: 'வரலாற்றில் இன்னும் முடிந்த அல்லது ரத்து செய்யப்பட்ட வேலைகள் இல்லை.',
    sortCancelled: 'ரத்து செய்யப்பட்டது',
    yourUsernameName: 'உங்கள் பயனர்பெயர் / பெயர்',
    searchPeopleLabel: 'நபர்களைத் தேடுங்கள் (பெயர், பயனர்பெயர், எண்)',
    searchPeoplePlaceholder: 'பெயர், பயனர்பெயர் அல்லது எண்ணால் தேடுங்கள்...',
    messageCentre: 'செய்தி மையம்',
    openFullScreen: 'முழு திரையில் திற',
    noMessagesYet: 'இதுவரை செய்திகள் இல்லை.',
    activeJobs: 'செயலில் உள்ள வேலைகள்',
    history: 'வரலாறு',
    messages: 'செய்திகள்',
    home: 'முகப்பு',
    yourJobs: 'உங்கள் வேலைகள்',
    connect: 'இணைக்கவும்',
    you: 'நீங்கள்',
    notifications: 'அறிவிப்புகள்',
    close: 'மூடு',
    changeLanguage: 'மொழியை மாற்று',
    settings: 'அமைப்புகள்',
    privacySecurity: 'தனியுரிமை & பாதுகாப்பு',
    refer: 'பரிந்துரை',
    aboutUs: 'எங்களைப் பற்றி',
    logout: 'வெளியேறு',
    registerWorkCard: 'பணி அட்டை பதிவு',
    joinMyOfizo: 'MyOfizo இல் இணையுங்கள்',
    joinMyOfizoSub: 'வேலை செய்யவும் தினசரி வேலை பெறவும் பதிவு செய்யுங்கள்',
    myRating: 'எனது மதிப்பீடு',
    theme: 'தீம்',
  },
  te: {
    appName: 'MyOfizo',
    tagline: 'రోజువారీ పని • తక్షణ ఆర్డర్ • నమ్మకమైన నెట్‌వర్క్',
    login: 'లాగిన్',
    signup: 'సైన్ అప్',
    phoneNumber: 'ఫోన్ నంబర్',
    jobPost: 'జాబ్ పోస్ట్',
    jobFind: 'జాబ్ వెతకండి',
    tapToSwitch: 'మార్చడానికి నొక్కండి',
    postNewJob: '+ మీ గిగ్ పోస్ట్ చేయండి',
    closePostForm: 'ఫారమ్ మూసివేయండి',
    search: 'వెతకండి',
    searchRoleAreaPlaceholder: 'వర్కర్, పని లేదా ప్రాంతం వెతకండి...',
    recentSearches: 'ఇటీవలి సెర్చ్‌లు',
    clear: 'క్లియర్',
    useCurrentLocation: 'ప్రస్తుత లొకేషన్ తీసుకోండి',
    gettingLocation: 'లొకేషన్ తీసుకుంటోంది...',
    refreshLocation: 'లొకేషన్ రిఫ్రెష్ చేయండి',
    refreshingLocation: 'రిఫ్రెష్ అవుతోంది...',
    openInMaps: 'మ్యాప్స్‌లో దిశ చూడండి (Directions)',
    suggestions: 'సూచనలు',
    suggestionsEmpty: 'మీ పనిని పూర్తి చేసిన వారు కనెక్ట్ అవ్వడానికి ఇక్కడ కనిపిస్తారు.',
    activeJobsSchedule: 'యాక్టివ్ జాబ్స్ & షెడ్యూల్',
    noScheduledJobs: 'యాక్టివ్ షెడ్యూల్డ్ జాబ్స్ లేవు.',
    openPanel: 'తెరవండి',
    closePanel: 'మూసివేయండి',
    availableJobs: 'అందుబాటులో ఉన్న జాబ్స్',
    noAvailableJobs: 'ప్రస్తుతం దగ్గరలో జాబ్స్ ఏవీ అందుబాటులో లేవు.',
    sort: 'క్రమం:',
    sortDistance: 'మీ నుండి దూరం',
    sortDate: 'తేదీ',
    sortPayHigh: 'చెల్లింపు: ఎక్కువ నుండి తక్కువ',
    sortPayLow: 'చెల్లింపు: తక్కువ నుండి ఎక్కువ',
    searchJobsLabel: 'జాబ్స్ వెతకండి (తేదీ, సమయం, స్థలం, పేరు)',
    searchJobsPlaceholder: 'తేదీ, సమయం, స్థలం లేదా పేరుతో వెతకండి...',
    sortDateWise: 'తేదీ వారీగా',
    sortCompleted: 'పూర్తయింది',
    sortCancelledByYou: 'మీరు రద్దు చేసినవి',
    sortAutoCancelled: 'ఆటో-రద్దు',
    noMatchingActiveJobs: 'సరిపోయే యాక్టివ్ జాబ్స్ లేవు.',
    noHistoryJobs: 'హిస్టరీలో ఇంకా పూర్తయిన లేదా రద్దు చేసిన జాబ్స్ లేవు.',
    sortCancelled: 'రద్దు చేసినవి',
    yourUsernameName: 'మీ యూజర్‌నేమ్ / పేరు',
    searchPeopleLabel: 'వ్యక్తులను వెతకండి (పేరు, యూజర్‌నేమ్, ఫోన్)',
    searchPeoplePlaceholder: 'పేరు, యూజర్‌నేమ్ లేదా ఫోన్‌తో వెతకండి...',
    messageCentre: 'మెసేజ్ సెంటర్',
    openFullScreen: 'పూర్తి స్క్రీన్ తెరవండి',
    noMessagesYet: 'ఇంకా మెసేజ్‌లు లేవు.',
    activeJobs: 'యాక్టివ్ జాబ్స్',
    history: 'చరిత్ర',
    messages: 'సందేశాలు',
    home: 'హోమ్',
    yourJobs: 'మీ జాబ్స్',
    connect: 'కనెక్ట్',
    you: 'మీరు',
    notifications: 'నోటిఫికేషన్లు',
    close: 'మూసివేయండి',
    changeLanguage: 'భాష మార్చండి',
    settings: 'సెట్టింగ్స్',
    privacySecurity: 'గోప్యత & భద్రత',
    refer: 'రెఫర్ చేయండి',
    aboutUs: 'మా గురించి',
    logout: 'లాగ్ అవుట్',
    registerWorkCard: 'వర్క్ కార్డ్ నమోదు',
    joinMyOfizo: 'MyOfizo లో చేరండి',
    joinMyOfizoSub: 'పని చేయడానికి మరియు రోజువారీ ఉద్యోగాల కోసం నమోదు చేసుకోండి',
    myRating: 'నా రేటింగ్',
    theme: 'థీమ్',
  },
  bn: {
    appName: 'MyOfizo',
    tagline: 'দৈনিক কাজ • দ্রুত অর্ডার • বিশ্বস্ত নেটওয়ার্ক',
    login: 'লগ ইন',
    signup: 'সাইন আপ',
    phoneNumber: 'ফোন নম্বর',
    jobPost: 'জব পোস্ট',
    jobFind: 'জব খুঁজুন',
    tapToSwitch: 'বদল করতে ট্যাপ করুন',
    postNewJob: '+ আপনার গিগ পোস্ট করুন',
    closePostForm: 'ফর্ম বন্ধ করুন',
    search: 'খুঁজুন',
    searchRoleAreaPlaceholder: 'কর্মী, কাজের ধরন বা এলাকা খুঁজুন...',
    recentSearches: 'সাম্প্রতিক খোঁজ',
    clear: 'মুছুন',
    useCurrentLocation: 'বর্তমান লোকেশন নিন',
    gettingLocation: 'লোকেশন নেওয়া হচ্ছে...',
    refreshLocation: 'লোকেশন রিফ্রেশ করুন',
    refreshingLocation: 'রিফ্রেশ হচ্ছে...',
    openInMaps: 'ম্যাপে দিকনির্দেশ দেখুন (Directions)',
    suggestions: 'পরামর্শ',
    suggestionsEmpty: 'যারা আপনার কাজ শেষ করবেন তারা কানেক্ট করার পরামর্শ হিসেবে এখানে দেখাবে।',
    activeJobsSchedule: 'সক্রিয় কাজ ও সময়সূচী',
    noScheduledJobs: 'কোনো সক্রিয় নির্ধারিত কাজ নেই।',
    openPanel: 'খুলুন',
    closePanel: 'বন্ধ করুন',
    availableJobs: 'উপলব্ধ জব',
    noAvailableJobs: 'কাছাকাছি এখন কোনো উপলব্ধ জব নেই।',
    sort: 'সাজান:',
    sortDistance: 'আপনার থেকে দূরত্ব',
    sortDate: 'তারিখ',
    sortPayHigh: 'বেতন: বেশি থেকে কম',
    sortPayLow: 'বেতন: কম থেকে বেশি',
    searchJobsLabel: 'জব খুঁজুন (তারিখ, সময়, স্থান, নাম)',
    searchJobsPlaceholder: 'তারিখ, সময়, স্থান বা নাম দিয়ে খুঁজুন...',
    sortDateWise: 'তারিখ অনুযায়ী',
    sortCompleted: 'সম্পন্ন',
    sortCancelledByYou: 'আপনার বাতিল করা',
    sortAutoCancelled: 'স্বয়ংক্রিয় বাতিল',
    noMatchingActiveJobs: 'কোনো মিলে যাওয়া সক্রিয় কাজ নেই।',
    noHistoryJobs: 'হিস্ট্রিতে এখনো কোনো সম্পন্ন বা বাতিল কাজ নেই।',
    sortCancelled: 'বাতিল',
    yourUsernameName: 'আপনার ইউজারনেম / নাম',
    searchPeopleLabel: 'মানুষ খুঁজুন (নাম, ইউজারনেম, মোবাইল নম্বর)',
    searchPeoplePlaceholder: 'নাম, ইউজারনেম বা ফোন দিয়ে খুঁজুন...',
    messageCentre: 'মেসেজ সেন্টার',
    openFullScreen: 'ফুল স্ক্রিন খুলুন',
    noMessagesYet: 'এখনো কোনো বার্তা নেই।',
    activeJobs: 'সক্রিয় জব',
    history: 'ইতিহাস',
    messages: 'বার্তা',
    home: 'হোম',
    yourJobs: 'আপনার জব',
    connect: 'কানেক্ট',
    you: 'আপনি',
    notifications: 'বিজ্ঞপ্তি',
    close: 'বন্ধ করুন',
    changeLanguage: 'ভাষা পরিবর্তন করুন',
    settings: 'সেটিংস',
    privacySecurity: 'গোপনীয়তা ও নিরাপত্তা',
    refer: 'রেফার করুন',
    aboutUs: 'আমাদের সম্পর্কে',
    logout: 'লগ আউট',
    registerWorkCard: 'ওয়ার্ক কার্ড নিবন্ধন',
    joinMyOfizo: 'MyOfizo-এ যোগ দিন',
    joinMyOfizoSub: 'কাজ করতে ও দৈনিক কাজ পেতে রেজিস্টার করুন',
    myRating: 'আমার রেটিং',
    theme: 'থিম',
  },
  pa: {
    appName: 'MyOfizo',
    tagline: 'ਰੋਜ਼ਾਨਾ ਕੰਮ • ਤੁਰੰਤ ਆਰਡਰ • ਭਰੋਸੇਮੰਦ ਨੈੱਟਵਰਕ',
    login: 'ਲੌਗ ਇਨ',
    signup: 'ਸਾਈਨ ਅੱਪ',
    phoneNumber: 'ਫ਼ੋਨ ਨੰਬਰ',
    jobPost: 'ਜੌਬ ਪੋਸਟ',
    jobFind: 'ਜੌਬ ਲੱਭੋ',
    tapToSwitch: 'ਬਦਲਣ ਲਈ ਟੈਪ ਕਰੋ',
    postNewJob: '+ ਆਪਣੀ ਗਿਗ ਪੋਸਟ ਕਰੋ',
    closePostForm: 'ਫਾਰਮ ਬੰਦ ਕਰੋ',
    search: 'ਖੋਜੋ',
    searchRoleAreaPlaceholder: 'ਵਰਕਰ, ਕੰਮ ਜਾਂ ਇਲਾਕਾ ਲੱਭੋ...',
    recentSearches: 'ਪਿਛਲੀਆਂ ਖੋਜਾਂ',
    clear: 'ਸਾਫ਼ ਕਰੋ',
    useCurrentLocation: 'ਮੌਜੂਦਾ ਲੋਕੇਸ਼ਨ ਲਓ',
    gettingLocation: 'ਲੋਕੇਸ਼ਨ ਲਈ ਜਾ ਰਹੀ ਹੈ...',
    refreshLocation: 'ਲੋਕੇਸ਼ਨ ਰਿਫਰੈਸ਼ ਕਰੋ',
    refreshingLocation: 'ਰਿਫਰੈਸ਼ ਹੋ ਰਿਹਾ ਹੈ...',
    openInMaps: 'ਮੈਪਸ ਵਿੱਚ ਦਿਸ਼ਾ ਦੇਖੋ (Directions)',
    suggestions: 'ਸੁਝਾਅ',
    suggestionsEmpty: 'ਜੋ ਲੋਕ ਤੁਹਾਡਾ ਕੰਮ ਪੂਰਾ ਕਰਨਗੇ, ਉਹ ਕਨੈਕਟ ਕਰਨ ਲਈ ਇੱਥੇ ਸੁਝਾਅ ਵਜੋਂ ਦਿਖਣਗੇ।',
    activeJobsSchedule: 'ਸਰਗਰਮ ਕੰਮ ਅਤੇ ਸਮਾਂ-ਸਾਰਣੀ',
    noScheduledJobs: 'ਕੋਈ ਸਰਗਰਮ ਸ਼ੈਡਿਊਲਡ ਜੌਬ ਨਹੀਂ ਹੈ।',
    openPanel: 'ਖੋਲ੍ਹੋ',
    closePanel: 'ਬੰਦ ਕਰੋ',
    availableJobs: 'ਉਪਲਬਧ ਜੌਬਜ਼',
    noAvailableJobs: 'ਨੇੜੇ ਹੁਣ ਕੋਈ ਉਪਲਬਧ ਜੌਬ ਨਹੀਂ ਹੈ।',
    sort: 'ਕ੍ਰਮ:',
    sortDistance: 'ਤੁਹਾਡੇ ਤੋਂ ਦੂਰੀ',
    sortDate: 'ਤਾਰੀਖ',
    sortPayHigh: 'ਤਨਖ਼ਾਹ: ਵੱਧ ਤੋਂ ਘੱਟ',
    sortPayLow: 'ਤਨਖ਼ਾਹ: ਘੱਟ ਤੋਂ ਵੱਧ',
    searchJobsLabel: 'ਜੌਬ ਲੱਭੋ (ਤਾਰੀਖ, ਸਮਾਂ, ਥਾਂ, ਨਾਮ)',
    searchJobsPlaceholder: 'ਤਾਰੀਖ, ਸਮਾਂ, ਥਾਂ ਜਾਂ ਨਾਮ ਨਾਲ ਲੱਭੋ...',
    sortDateWise: 'ਤਾਰੀਖ ਮੁਤਾਬਕ',
    sortCompleted: 'ਮੁਕੰਮਲ',
    sortCancelledByYou: 'ਤੁਹਾਡੇ ਵੱਲੋਂ ਰੱਦ',
    sortAutoCancelled: 'ਆਟੋ-ਰੱਦ',
    noMatchingActiveJobs: 'ਕੋਈ ਮੇਲ ਖਾਂਦੀ ਸਰਗਰਮ ਜੌਬ ਨਹੀਂ ਹੈ।',
    noHistoryJobs: 'ਹਿਸਟਰੀ ਵਿੱਚ ਅਜੇ ਕੋਈ ਮੁਕੰਮਲ ਜਾਂ ਰੱਦ ਜੌਬ ਨਹੀਂ ਹੈ।',
    sortCancelled: 'ਰੱਦ',
    yourUsernameName: 'ਤੁਹਾਡਾ ਯੂਜ਼ਰਨੇਮ / ਨਾਮ',
    searchPeopleLabel: 'ਲੋਕ ਲੱਭੋ (ਨਾਮ, ਯੂਜ਼ਰਨੇਮ, ਮੋਬਾਈਲ ਨੰਬਰ)',
    searchPeoplePlaceholder: 'ਨਾਮ, ਯੂਜ਼ਰਨੇਮ ਜਾਂ ਫ਼ੋਨ ਨਾਲ ਲੱਭੋ...',
    messageCentre: 'ਮੈਸੇਜ ਸੈਂਟਰ',
    openFullScreen: 'ਪੂਰੀ ਸਕਰੀਨ ਖੋਲ੍ਹੋ',
    noMessagesYet: 'ਅਜੇ ਕੋਈ ਸੁਨੇਹਾ ਨਹੀਂ ਹੈ।',
    activeJobs: 'ਸਰਗਰਮ ਜੌਬਜ਼',
    history: 'ਇਤਿਹਾਸ',
    messages: 'ਸੁਨੇਹੇ',
    home: 'ਹੋਮ',
    yourJobs: 'ਤੁਹਾਡੀਆਂ ਜੌਬਜ਼',
    connect: 'ਕਨੈਕਟ',
    you: 'ਤੁਸੀਂ',
    notifications: 'ਸੂਚਨਾਵਾਂ',
    close: 'ਬੰਦ ਕਰੋ',
    changeLanguage: 'ਭਾਸ਼ਾ ਬਦਲੋ',
    settings: 'ਸੈਟਿੰਗਜ਼',
    privacySecurity: 'ਗੋਪਨੀਯਤਾ ਅਤੇ ਸੁਰੱਖਿਆ',
    refer: 'ਰੈਫ਼ਰ ਕਰੋ',
    aboutUs: 'ਸਾਡੇ ਬਾਰੇ',
    logout: 'ਲੌਗ ਆਊਟ',
    registerWorkCard: 'ਵਰਕ ਕਾਰਡ ਰਜਿਸਟਰ ਕਰੋ',
    joinMyOfizo: 'MyOfizo ਨਾਲ ਜੁੜੋ',
    joinMyOfizoSub: 'ਕੰਮ ਕਰਨ ਅਤੇ ਰੋਜ਼ਾਨਾ ਨੌਕਰੀਆਂ ਲਈ ਰਜਿਸਟਰ ਕਰੋ',
    myRating: 'ਮੇਰੀ ਰੇਟਿੰਗ',
    theme: 'ਥੀమ్',
  },
};

type CountryDialOption = {
  code: string;
  dial: string;
  name: string;
};

const RAW_CALLING_CODES: [string, string][] = [
  ['IN', '+91'],
  ['US', '+1'],
  ['CA', '+1'],
  ['GB', '+44'],
  ['AE', '+971'],
  ['SA', '+966'],
  ['QA', '+974'],
  ['KW', '+965'],
  ['OM', '+968'],
  ['BH', '+973'],
  ['SG', '+65'],
  ['MY', '+60'],
  ['AU', '+61'],
  ['NZ', '+64'],
  ['DE', '+49'],
  ['FR', '+33'],
  ['IT', '+39'],
  ['ES', '+34'],
  ['PT', '+351'],
  ['NL', '+31'],
  ['BE', '+32'],
  ['CH', '+41'],
  ['AT', '+43'],
  ['SE', '+46'],
  ['NO', '+47'],
  ['DK', '+45'],
  ['FI', '+358'],
  ['IE', '+353'],
  ['PL', '+48'],
  ['RU', '+7'],
  ['UA', '+380'],
  ['TR', '+90'],
  ['JP', '+81'],
  ['KR', '+82'],
  ['CN', '+86'],
  ['HK', '+852'],
  ['TW', '+886'],
  ['TH', '+66'],
  ['VN', '+84'],
  ['ID', '+62'],
  ['PH', '+63'],
  ['BD', '+880'],
  ['PK', '+92'],
  ['LK', '+94'],
  ['NP', '+977'],
];

const COUNTRY_CODES: CountryDialOption[] = (() => {
  const displayNames =
    typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
      ? new Intl.DisplayNames(['en'], { type: 'region' })
      : null;

  const seenCodes = new Set<string>();
  const list: CountryDialOption[] = [];

  for (const [iso, dial] of RAW_CALLING_CODES) {
    const cleanIso = iso.split('_')[0];
    if (seenCodes.has(cleanIso)) continue;
    seenCodes.add(cleanIso);
    const regionName = displayNames?.of(cleanIso) || cleanIso;
    list.push({
      code: cleanIso,
      dial,
      name: `${regionName} (${dial})`,
    });
  }

  return list;
})();

function detectDefaultDialCode(): string {
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language || '';
    const parts = lang.split(/[-_]/);
    const region = (parts[1] || '').toUpperCase();
    if (region) {
      const matched = COUNTRY_CODES.find((c) => c.code === region);
      if (matched) return matched.dial;
    }
    if (lang.toLowerCase().includes('hi')) return '+91';
  }
  return '+91';
}

function normalizePhoneWithCode(dialCode: string, rawLocalNumber: string): string {
  const primaryDial = (dialCode.split('-')[0] || '+91').trim();
  const cleanDial = primaryDial.startsWith('+') ? primaryDial : `+${primaryDial}`;
  let digits = rawLocalNumber.replace(/\D/g, '');
  if (cleanDial === '+91' && digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (!digits) return '';
  return `${cleanDial}${digits}`;
}

type AppMode = 'post' | 'find';
type BottomTab = 'home' | 'your-jobs' | 'connect' | 'you';

type AppNotification = {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  action?: () => void;
};

type NavOverlayKind =
  | 'profile'
  | 'postForm'
  | 'notifications'
  | 'messages'
  | 'menuModal'
  | 'languagePicker'
  | 'registerWorkCard'
  | 'forgotPassword'
  | 'securitySetupModal'
  | 'privacySecurityModal'
  | 'themePickerModal'
  | 'postedJob'
  | 'historyItem'
  | 'availableJob'
  | 'appliedApp';

type NavEntry = {
  kind: NavOverlayKind;
  id?: string;
};

function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export default function MyOfizoApp() {
  const [appLanguage, setAppLanguage] = useState<AppLanguage>('en');
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);

  const [selectedTheme, setSelectedTheme] = useState<AppThemeId>('default');
  const [showThemePickerModal, setShowThemePickerModal] = useState(false);

  const t = useCallback(
    (key: string): string => {
      return TRANSLATIONS[appLanguage]?.[key] || TRANSLATIONS.en[key] || key;
    },
    [appLanguage]
  );

  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [signupStep, setSignupStep] = useState<'credentials' | 'security'>('credentials');
  const [countryCode, setCountryCode] = useState<string>(() => detectDefaultDialCode());
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [knownCurrentPassword, setKnownCurrentPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Security questions during second step of signup & reset flow
  const [signupQuestion1, setSignupQuestion1] = useState(SECURITY_QUESTIONS[0]);
  const [signupAnswer1, setSignupAnswer1] = useState('');
  const [signupQuestion2, setSignupQuestion2] = useState(SECURITY_QUESTIONS[1]);
  const [signupAnswer2, setSignupAnswer2] = useState('');
  const [isSubmittingSignup, setIsSubmittingSignup] = useState(false);

  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<'lookup' | 'reset'>('lookup');
  const [forgotPhone, setForgotPhone] = useState('');
  const [forgotQ1, setForgotQ1] = useState('');
  const [forgotQ2, setForgotQ2] = useState('');
  const [forgotA1, setForgotA1] = useState('');
  const [forgotA2, setForgotA2] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');
  const [forgotStatusMsg, setForgotStatusMsg] = useState('');
  const [forgotErrorMsg, setForgotErrorMsg] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  // Privacy & Security modal + Password view + Reset Password + Set Questions
  const [showPrivacySecurityModal, setShowPrivacySecurityModal] = useState(false);
  const [privacyView, setPrivacyView] = useState<'menu' | 'password'>('menu');
  const [showResetPasswordForm, setShowResetPasswordForm] = useState(false);
  const [oldPasswordInput, setOldPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [passwordChangeMsg, setPasswordChangeMsg] = useState('');
  const [passwordChangeErr, setPasswordChangeErr] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Set Questions to Reset Password modal state
  const [showSecuritySetupModal, setShowSecuritySetupModal] = useState(false);
  const [secQ1, setSecQ1] = useState(SECURITY_QUESTIONS[0]);
  const [secA1, setSecA1] = useState('');
  const [secQ2, setSecQ2] = useState(SECURITY_QUESTIONS[1]);
  const [secA2, setSecA2] = useState('');
  const [secSaveMsg, setSecSaveMsg] = useState('');

  const [providerRefreshKey, setProviderRefreshKey] = useState(0);
  const [showRegisterWorkCard, setShowRegisterWorkCard] = useState(false);
  const [postSearchQuery, setPostSearchQuery] = useState('');
  const [recentRoleSearches, setRecentRoleSearches] = useState<string[]>([]);

  const [profile, setProfile] = useState<any>(null);
  const [showPermissions, setShowPermissions] = useState(false);
  const [showProfileScreen, setShowProfileScreen] = useState(false);
  const [profileSubView, setProfileSubView] = useState<'hub' | 'details' | 'rating'>('hub');
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [hasProfileChanges, setHasProfileChanges] = useState(false);
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<AppNotification | null>(null);
  const [dismissedNotificationIds, setDismissedNotificationIds] = useState<string[]>([]);
  const [seenNotificationIds, setSeenNotificationIds] = useState<string[]>([]);
  const [activeMenuModal, setActiveMenuModal] = useState<
    'settings' | 'privacy' | 'about' | 'refer' | null
  >(null);
  const [showMessagesModal, setShowMessagesModal] = useState(false);
  const [seenMessageIds, setSeenMessageIds] = useState<string[]>([]);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [upiQrUrl, setUpiQrUrl] = useState('');

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [seekerJobCard, setSeekerJobCard] = useState<SeekerJobCard | null>(null);

  const navStackRef = useRef<NavEntry[]>([]);

  const pushNavOverlay = useCallback((kind: NavOverlayKind, id?: string) => {
    if (typeof window === 'undefined') return;
    const top = navStackRef.current[navStackRef.current.length - 1];
    if (top && top.kind === kind && top.id === id) return;
    navStackRef.current.push({ kind, id });
    try {
      window.history.pushState(
        { myofizoNavDepth: navStackRef.current.length, kind, id },
        '',
        window.location.href
      );
    } catch {
      // ignore history errors
    }
  }, []);

  const closeOverlayByKind = useCallback(
    (kind: NavOverlayKind) => {
      switch (kind) {
        case 'languagePicker':
          setShowLanguagePicker(false);
          break;
        case 'themePickerModal':
          setShowThemePickerModal(false);
          break;
        case 'forgotPassword':
          setShowForgotPasswordModal(false);
          break;
        case 'securitySetupModal':
          setShowSecuritySetupModal(false);
          break;
        case 'privacySecurityModal':
          setShowPrivacySecurityModal(false);
          setPrivacyView('menu');
          setShowResetPasswordForm(false);
          break;
        case 'registerWorkCard':
          setShowRegisterWorkCard(false);
          break;
        case 'menuModal':
          setActiveMenuModal(null);
          break;
        case 'notifications':
          setSelectedNotification(null);
          setShowNotificationsModal(false);
          break;
        case 'messages':
          setShowMessagesModal(false);
          setSelectedChatUser(null);
          break;
        case 'postForm':
          setShowPostForm(false);
          break;
        case 'postedJob':
          setSelectedPostedJob(null);
          break;
        case 'historyItem':
          setSelectedHistoryItem(null);
          break;
        case 'availableJob':
          setSelectedAvailableJob(null);
          break;
        case 'appliedApp':
          setSelectedAppliedApp(null);
          break;
        case 'profile':
          if (profileSubView !== 'hub') {
            setProfileSubView('hub');
          } else {
            setShowProfileScreen(false);
          }
          break;
      }
    },
    [profileSubView]
  );

  const dismissTopNav = useCallback(
    (kind: NavOverlayKind) => {
      closeOverlayByKind(kind);
      navStackRef.current = navStackRef.current.filter((item) => item.kind !== kind);
    },
    [closeOverlayByKind]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const popped = navStackRef.current.pop();
      if (popped) {
        closeOverlayByKind(popped.kind);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [closeOverlayByKind]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedCard = window.localStorage.getItem(SEEKER_CARD_KEY);
      if (savedCard) setSeekerJobCard(JSON.parse(savedCard));
    } catch {
      // ignore storage error
    }
  }, []);

  const [activeMode, setActiveMode] = useState<AppMode>('post');
  const [activeBottomTab, setActiveBottomTab] = useState<BottomTab>('home');
  const [modeBannerText, setModeBannerText] = useState('');

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [currentAreaLabel, setCurrentAreaLabel] = useState('');
  const [isRefreshingLocation, setIsRefreshingLocation] = useState(false);
  const [isDetectingPostLocation, setIsDetectingPostLocation] = useState(false);

  const [people, setPeople] = useState<any[]>([]);
  const [connections, setConnections] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [selectedChatUser, setSelectedChatUser] = useState<any>(null);
  const [chatText, setChatText] = useState('');
  const [connectSearchQuery, setConnectSearchQuery] = useState('');

  // Unified Job Type combobox state
  const [showPostForm, setShowPostForm] = useState(false);
  const [jobTypeInput, setJobTypeInput] = useState('Helper');
  const [showJobTypeSuggestions, setShowJobTypeSuggestions] = useState(false);
  const [peopleNeeded, setPeopleNeeded] = useState(1);
  const [payPerPerson, setPayPerPerson] = useState('500');
  const [workDate, setWorkDate] = useState('');
  const [workTime, setWorkTime] = useState('09:00');
  const [durationHours, setDurationHours] = useState('4');
  const [locationName, setLocationName] = useState('');
  const [jobLat, setJobLat] = useState<number | null>(null);
  const [jobLng, setJobLng] = useState<number | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [myPostedJobs, setMyPostedJobs] = useState<any[]>([]);
  const [allPlatformJobs, setAllPlatformJobs] = useState<any[]>([]);
  const [allPlatformApps, setAllPlatformApps] = useState<any[]>([]);
  const [selectedPostedJob, setSelectedPostedJob] = useState<any>(null);
  const [editJobDate, setEditJobDate] = useState('');
  const [editJobTime, setEditJobTime] = useState('');
  const [editJobPay, setEditJobPay] = useState('');
  const [editJobPeople, setEditJobPeople] = useState('1');
  const [editJobDesc, setEditJobDesc] = useState('');

  const [yourJobsSearch, setYourJobsSearch] = useState('');
  const [yourJobsSort, setYourJobsSort] = useState<
    'date_wise' | 'completed_only' | 'cancelled_by_you' | 'auto_cancelled'
  >('date_wise');
  const [historySort, setHistorySort] = useState<'date' | 'completed' | 'cancelled'>('date');
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<any | null>(null);

  const [allJobs, setAllJobs] = useState<any[]>([]);
  const [findSortBy, setFindSortBy] = useState<
    'distance' | 'date' | 'pay_high' | 'pay_low'
  >('distance');
  const [showWorkerScheduled, setShowWorkerScheduled] = useState(true);
  const [myApplications, setMyApplications] = useState<any[]>([]);
  const [selectedAppliedApp, setSelectedAppliedApp] = useState<any>(null);
  const [selectedAvailableJob, setSelectedAvailableJob] = useState<any | null>(null);

  const [completingApp, setCompletingApp] = useState<any>(null);
  const [paymentChoice, setPaymentChoice] = useState<'cash' | 'online' | null>(null);
  const [hirerPendingPaymentApp, setHirerPendingPaymentApp] = useState<any>(null);
  const [ratingValue, setRatingValue] = useState(5);

  const [notifTimestamp, setNotifTimestamp] = useState('');

  const filteredJobTypeSuggestions = useMemo(() => {
    const q = jobTypeInput.trim().toLowerCase();
    if (!q) return JOB_TYPES.slice(0, 20);
    const startsWith = JOB_TYPES.filter((item) => item.toLowerCase().startsWith(q));
    const includes = JOB_TYPES.filter(
      (item) => !item.toLowerCase().startsWith(q) && item.toLowerCase().includes(q)
    );
    return [...startsWith, ...includes].slice(0, 25);
  }, [jobTypeInput]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (savedMode === 'post' || savedMode === 'find') {
      setActiveMode(savedMode);
    }
    const savedLang = normalizeLanguageCode(window.localStorage.getItem(LANG_STORAGE_KEY));
    setAppLanguage(savedLang);
    window.localStorage.setItem(LANG_STORAGE_KEY, savedLang);

    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY) as AppThemeId | null;
    if (
      savedTheme === 'default' ||
      savedTheme === 'theme1_workflow' ||
      savedTheme === 'theme2_emerald' ||
      savedTheme === 'theme3_amber'
    ) {
      setSelectedTheme(savedTheme);
    }

    try {
      const rawSeen = window.localStorage.getItem(SEEN_NOTIFS_STORAGE_KEY);
      if (rawSeen) {
        const parsed = JSON.parse(rawSeen);
        if (Array.isArray(parsed)) setSeenNotificationIds(parsed);
      }
      const rawRecentSearches = window.localStorage.getItem(RECENT_SEARCH_STORAGE_KEY);
      if (rawRecentSearches) {
        const parsedSearches = JSON.parse(rawRecentSearches);
        if (Array.isArray(parsedSearches)) setRecentRoleSearches(parsedSearches.slice(0, 8));
      }
      const rawSeenMsgs = window.localStorage.getItem(SEEN_MESSAGES_STORAGE_KEY);
      if (rawSeenMsgs) {
        const parsedMsgs = JSON.parse(rawSeenMsgs);
        if (Array.isArray(parsedMsgs)) setSeenMessageIds(parsedMsgs.map(String));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSelectTheme = (themeId: AppThemeId) => {
    setSelectedTheme(themeId);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
    }
    dismissTopNav('themePickerModal');
  };

  const activeThemeAccentBtnClass = useMemo(() => {
    if (selectedTheme === 'theme2_emerald') {
      return 'bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-700 text-white dark:text-slate-950';
    }
    if (selectedTheme === 'theme3_amber') {
      return 'bg-amber-600 dark:bg-amber-500 hover:bg-amber-700 text-white dark:text-slate-950';
    }
    return 'bg-blue-600 dark:bg-sky-500 hover:bg-blue-700 dark:hover:bg-sky-400 text-white dark:text-slate-950';
  }, [selectedTheme]);

  const activeThemeShellBgClass = useMemo(() => {
    if (selectedTheme === 'theme2_emerald') {
      return 'bg-[#F2F9F6] dark:bg-slate-950';
    }
    if (selectedTheme === 'theme3_amber') {
      return 'bg-[#FDF8F2] dark:bg-slate-950';
    }
    return 'bg-[#F6F8FB] dark:bg-slate-950';
  }, [selectedTheme]);

  const recordRecentRoleSearch = useCallback((rawTerm: string) => {
    const clean = rawTerm.trim();
    if (clean.length < 2) return;
    setRecentRoleSearches((prev) => {
      const next = [
        clean,
        ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, 8);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(RECENT_SEARCH_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (activeMode !== 'post' || !postSearchQuery.trim()) return;
    const timer = window.setTimeout(() => {
      recordRecentRoleSearch(postSearchQuery);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [postSearchQuery, activeMode, recordRecentRoleSearch]);

  const clearRecentRoleSearches = () => {
    setRecentRoleSearches([]);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(RECENT_SEARCH_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  };

  const markMessagesAsSeen = useCallback(
    (specificUserId?: string) => {
      if (!session?.user?.id || messages.length === 0) return;
      const incoming = messages
        .filter((m: any) => {
          if (String(m.receiver_id) !== String(session.user.id)) return false;
          if (specificUserId) return String(m.sender_id) === String(specificUserId);
          return true;
        })
        .map((m: any) => String(m.id))
        .filter(Boolean);

      if (incoming.length === 0) return;
      setSeenMessageIds((prev) => {
        const merged = Array.from(new Set([...prev, ...incoming]));
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(SEEN_MESSAGES_STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // ignore
          }
        }
        return merged;
      });
    },
    [session, messages]
  );

  useEffect(() => {
    if ((activeBottomTab as BottomTab) === 'connect' && session?.user?.id) {
      markMessagesAsSeen();
    }
  }, [activeBottomTab, session, markMessagesAsSeen]);

  const unreadMessagesCount = useMemo(() => {
    if (!session?.user?.id) return 0;
    const seenSet = new Set(seenMessageIds);
    return messages.filter(
      (m: any) =>
        String(m.receiver_id) === String(session.user.id) && !seenSet.has(String(m.id))
    ).length;
  }, [session, messages, seenMessageIds]);

  const reverseGeocodeCoords = async (lat: number, lng: number): Promise<string> => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data?.address || {};
        const compact = [
          addr.neighbourhood || addr.suburb || addr.hamlet || addr.road,
          addr.city || addr.town || addr.village || addr.county,
          addr.state,
        ]
          .filter(Boolean)
          .join(', ');
        if (compact) return compact;
      }
    } catch {
      // fallback to coordinates
    }
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  };

  const syncProfileFormState = useCallback((profData: any, fallbackUser?: any) => {
    setFullName(profData?.full_name || '');
    const rawPhone = profData?.phone || fallbackUser?.phone || '';
    if (rawPhone.startsWith('+')) {
      const matched = COUNTRY_CODES.find((c) => rawPhone.startsWith(c.dial));
      if (matched) {
        setCountryCode(matched.dial);
        setProfilePhone(rawPhone.slice(matched.dial.length));
      } else {
        setProfilePhone(rawPhone);
      }
    } else {
      setProfilePhone(rawPhone);
    }
    setProfileEmail(profData?.email || fallbackUser?.email || '');
    setGender(profData?.gender || '');
    setDateOfBirth(profData?.date_of_birth || '');
    setEmergencyContact(profData?.emergency_contact || '');
    setAvatarUrl(profData?.avatar_url || '');
    setUpiQrUrl(profData?.upi_qr_url || '');
    if (profData?.security_q1) setSecQ1(profData.security_q1);
    if (profData?.security_q2) setSecQ2(profData.security_q2);
    setHasProfileChanges(false);
    setShowPhotoMenu(false);
  }, []);

  const loadEverything = useCallback(
    async (userId: string, authUser?: any) => {
      const activeUser = authUser ?? session?.user;

      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      const isProfileComplete = Boolean(prof?.full_name && String(prof.full_name).trim().length > 0);
      const localOnboardingDone =
        typeof window !== 'undefined' &&
        window.localStorage.getItem(`${ONBOARDING_DONE_KEY}_${userId}`) === '1';
      const isOnboardingDone = Boolean(prof?.onboarding_completed) || localOnboardingDone;

      setProfile(prof || null);
      syncProfileFormState(prof, activeUser);

      if (prof?.preferred_language) {
        const normalizedProfLang = normalizeLanguageCode(prof.preferred_language);
        setAppLanguage(normalizedProfLang);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(LANG_STORAGE_KEY, normalizedProfLang);
        }
      }

      if (prof?.role === 'hirer' && !isOnboardingDone) {
        setActiveMode('post');
      }

      if (!isProfileComplete || !isOnboardingDone) {
        setShowProfileScreen(false);
        setShowOnboarding(false);
      } else {
        setShowOnboarding(false);
        setShowProfileScreen(false);
        setProfileSubView('hub');
        setIsEditingDetails(false);
        if (typeof window !== 'undefined' && !window.localStorage.getItem(PERMISSIONS_GRANTED_KEY)) {
          setShowPermissions(true);
        }
      }

      const [
        { data: allProfiles },
        { data: allConns },
        { data: jobsList },
        { data: appsList },
        { data: msgsList },
      ] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('connections').select('*').or(`requester_id.eq.${userId},receiver_id.eq.${userId}`),
        supabase
          .from('jobs')
          .select('*, profiles(full_name, phone, rating_avg)')
          .order('created_at', { ascending: false }),
        supabase
          .from('applications')
          .select(
            '*, jobs(*, profiles(full_name, phone, email)), profiles(full_name, phone, upi_qr_url)'
          ),
        supabase
          .from('messages')
          .select('*')
          .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
          .order('created_at', { ascending: true }),
      ]);

      const fullJobs = jobsList || [];
      const fullApps = appsList || [];

      setPeople((allProfiles || []).filter((p) => String(p.id) !== String(userId)));
      setConnections(allConns || []);
      setAllPlatformJobs(fullJobs);
      setAllPlatformApps(fullApps);
      setAllJobs(fullJobs.filter((j) => j.status === 'open' || j.status === 'active'));
      setMyPostedJobs(fullJobs.filter((j) => j.hirer_id === userId));
      setMyApplications(fullApps.filter((a) => a.worker_id === userId));
      setMessages(msgsList || []);

      const pendingHirerApp = fullApps.find(
        (a) => a.jobs?.hirer_id === userId && a.status === 'completed_pending_payment'
      );
      if (pendingHirerApp) {
        setHirerPendingPaymentApp(pendingHirerApp);
      }
    },
    [session?.user, syncProfileFormState]
  );

  const triggerLocationLookup = async (target: 'find' | 'post') => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      alert('Location service is not supported on this device.');
      return;
    }

    if (target === 'find') setIsRefreshingLocation(true);
    else setIsDetectingPostLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setUserCoords({ lat, lng });

        const label = await reverseGeocodeCoords(lat, lng);
        if (target === 'find') {
          setCurrentAreaLabel(label);
          setIsRefreshingLocation(false);
          if (session?.user?.id) loadEverything(session.user.id, session.user);
        } else {
          setJobLat(lat);
          setJobLng(lng);
          setLocationName(label);
          setIsDetectingPostLocation(false);
        }
      },
      (err) => {
        if (target === 'find') setIsRefreshingLocation(false);
        else setIsDetectingPostLocation(false);
        alert(err.message || 'Unable to fetch GPS location.');
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleSelectLanguage = (nextLangRaw: unknown) => {
    const nextLang = normalizeLanguageCode(nextLangRaw);
    setAppLanguage(nextLang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    }
    dismissTopNav('languagePicker');
    if (session?.user?.id) {
      supabase
        .from('profiles')
        .update({ preferred_language: nextLang })
        .eq('id', session.user.id)
        .then(() => {});
    }
  };

  const markNotificationsSeen = (ids: string[]) => {
    if (ids.length === 0) return;
    setSeenNotificationIds((prev) => {
      const merged = Array.from(new Set([...prev, ...ids]));
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SEEN_NOTIFS_STORAGE_KEY, JSON.stringify(merged));
      }
      return merged;
    });
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserCoords({ lat, lng });
        const label = await reverseGeocodeCoords(lat, lng);
        setCurrentAreaLabel(label);
      },
      () => {},
      { enableHighAccuracy: false, timeout: 7000 }
    );
  }, []);

  const handleToggleAppMode = () => {
    const nextMode: AppMode = activeMode === 'post' ? 'find' : 'post';
    setActiveMode(nextMode);
    setActiveBottomTab('home');
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    }
    setModeBannerText(
      nextMode === 'post' ? `Switched to ${t('jobPost')}` : `Switched to ${t('jobFind')}`
    );
    window.setTimeout(() => setModeBannerText(''), 1800);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setLoading(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const hasSecurityQuestionsSet = useMemo(() => {
    return Boolean(
      profile?.security_q1 &&
        profile?.security_q2 &&
        (profile?.security_a1_hash || profile?.security_a1) &&
        (profile?.security_a2_hash || profile?.security_a2)
    );
  }, [profile]);

  const openPrivacySecurityModal = useCallback(() => {
    setPrivacyView('menu');
    setShowResetPasswordForm(false);
    setOldPasswordInput('');
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    setPasswordChangeMsg('');
    setPasswordChangeErr('');
    setShowPrivacySecurityModal(true);
    pushNavOverlay('privacySecurityModal');
  }, [pushNavOverlay]);

  const openSecuritySetupModal = useCallback(() => {
    if (profile?.security_q1) setSecQ1(profile.security_q1);
    if (profile?.security_q2) setSecQ2(profile.security_q2);
    setSecA1('');
    setSecA2('');
    setSecSaveMsg('');
    setShowSecuritySetupModal(true);
    pushNavOverlay('securitySetupModal');
  }, [profile, pushNavOverlay]);

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordChangeErr('');
    setPasswordChangeMsg('');

    if (!oldPasswordInput.trim()) {
      return setPasswordChangeErr('Please enter your old password.');
    }
    if (newPasswordInput.trim().length < 6) {
      return setPasswordChangeErr('New password must be at least 6 characters.');
    }
    if (newPasswordInput.trim() !== confirmPasswordInput.trim()) {
      return setPasswordChangeErr('New password and confirm new password do not match.');
    }

    setIsChangingPassword(true);
    try {
      const cleanUserPhone =
        profile?.phone ||
        session?.user?.phone ||
        normalizePhoneWithCode(countryCode, profilePhone);

      if (cleanUserPhone) {
        const { error: verifyErr } = await supabase.auth.signInWithPassword({
          phone: cleanUserPhone,
          password: oldPasswordInput.trim(),
        });
        if (verifyErr) {
          setPasswordChangeErr('Old password is incorrect.');
          setIsChangingPassword(false);
          return;
        }
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPasswordInput.trim(),
      });

      if (updateErr) {
        setPasswordChangeErr(updateErr.message || 'Unable to change password.');
        setIsChangingPassword(false);
        return;
      }

      setKnownCurrentPassword(newPasswordInput.trim());
      setPassword(newPasswordInput.trim());
      setOldPasswordInput('');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setShowResetPasswordForm(false);
      setPasswordChangeMsg('Password changed successfully.');
    } catch {
      setPasswordChangeErr('Failed to change password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSaveSecurityQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user?.id) return;
    setSecSaveMsg('');

    if (!secQ1 || !secQ2 || secQ1 === secQ2) {
      return setSecSaveMsg('Please choose two different security questions.');
    }
    if (!secA1.trim() || !secA2.trim()) {
      return setSecSaveMsg('Please enter answers for both selected questions.');
    }

    const [h1, h2] = await Promise.all([
      hashSecurityAnswer(secA1),
      hashSecurityAnswer(secA2),
    ]);

    const { data, error } = await supabase
      .from('profiles')
      .update({
        security_q1: secQ1,
        security_a1_hash: h1,
        security_q2: secQ2,
        security_a2_hash: h2,
      })
      .eq('id', session.user.id)
      .select()
      .single();

    if (error) {
      return setSecSaveMsg(error.message || 'Unable to save security questions.');
    }

    if (data) setProfile(data);
    setSecA1('');
    setSecA2('');
    setSecSaveMsg('Security questions saved! You can now reset your password anytime.');
  };

  const handleLookupForgotQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotErrorMsg('');
    setForgotStatusMsg('');

    const cleanLookupPhone = normalizePhoneWithCode(countryCode, forgotPhone);
    if (!cleanLookupPhone) {
      return setForgotErrorMsg('Please enter a valid mobile number.');
    }

    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc(
        'get_security_questions_by_phone',
        { target_phone: cleanLookupPhone }
      );

      if (!rpcErr && rpcData) {
        const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
        if (row?.security_q1 && row?.security_q2) {
          setForgotQ1(row.security_q1);
          setForgotQ2(row.security_q2);
          setForgotStep('reset');
          return;
        }
      }

      const { data: profRow } = await supabase
        .from('profiles')
        .select('security_q1, security_q2')
        .eq('phone', cleanLookupPhone)
        .maybeSingle();

      if (profRow?.security_q1 && profRow?.security_q2) {
        setForgotQ1(profRow.security_q1);
        setForgotQ2(profRow.security_q2);
        setForgotStep('reset');
      } else {
        setForgotErrorMsg(
          'No security questions are set for this number. Please set them in Privacy & Security after logging in.'
        );
      }
    } catch {
      setForgotErrorMsg('Unable to look up security questions right now.');
    }
  };

  const handleResetPasswordWithQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotErrorMsg('');
    setForgotStatusMsg('');

    if (!forgotA1.trim() || !forgotA2.trim()) {
      return setForgotErrorMsg('Please answer both security questions.');
    }
    if (newResetPassword.trim().length < 6) {
      return setForgotErrorMsg('New password must be at least 6 characters.');
    }
    if (newResetPassword.trim() !== confirmResetPassword.trim()) {
      return setForgotErrorMsg('New password and confirm password do not match.');
    }

    const cleanLookupPhone = normalizePhoneWithCode(countryCode, forgotPhone);
    setIsResettingPassword(true);
    try {
      const [h1, h2] = await Promise.all([
        hashSecurityAnswer(forgotA1),
        hashSecurityAnswer(forgotA2),
      ]);

      const { data, error } = await supabase.rpc('reset_password_with_security_questions', {
        target_phone: cleanLookupPhone,
        answer1_hash: h1,
        answer2_hash: h2,
        new_password: newResetPassword.trim(),
      });

      if (error || data === false) {
        setForgotErrorMsg(
          error?.message || 'Answers did not match or password reset is not configured on backend.'
        );
        setIsResettingPassword(false);
        return;
      }

      setForgotStatusMsg('Password reset successful! You can now log in with your new password.');
      setPhone(forgotPhone);
      setPassword('');
      setForgotA1('');
      setForgotA2('');
      setNewResetPassword('');
      setConfirmResetPassword('');
    } catch {
      setForgotErrorMsg('Failed to reset password.');
    } finally {
      setIsResettingPassword(false);
    }
  };

  useEffect(() => {
    if (!session?.user?.id) return;
    loadEverything(session.user.id, session.user);
  }, [session?.user?.id, session?.user, loadEverything]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', Boolean(profile?.dark_mode));
    }
  }, [profile?.dark_mode]);

  useEffect(() => {
    setNotifTimestamp(new Date().toLocaleString());
  }, [session, profile, myApplications, messages, allPlatformJobs]);

  const notificationsList = useMemo<AppNotification[]>(() => {
    const items: AppNotification[] = [];
    const nowLabel = notifTimestamp;
    const userId = session?.user?.id;

    if (userId && !hasSecurityQuestionsSet) {
      items.push({
        id: 'notif-set-security-questions',
        title: 'Set Questions to Reset Your Password',
        detail:
          'You have not set security questions yet. Open Privacy & Security > Password to set two questions so you can reset your password without OTP.',
        timestamp: nowLabel,
        action: () => {
          openPrivacySecurityModal();
          setPrivacyView('password');
          openSecuritySetupModal();
        },
      });
    }

    const missingFields: string[] = [];
    if (!profile?.email && !profileEmail) missingFields.push('Email');
    if (!profile?.gender && !gender) missingFields.push('Gender');
    if (!profile?.date_of_birth && !dateOfBirth) missingFields.push('Date of Birth');
    if (!profile?.emergency_contact && !emergencyContact) missingFields.push('Emergency Contact');
    if (!profile?.upi_qr_url && !upiQrUrl) missingFields.push('Payment UPI QR');

    if (missingFields.length > 0) {
      items.push({
        id: 'notif-profile-remaining',
        title: 'Profile Information Remaining',
        detail: `To be saved in profile: ${missingFields.join(', ')}.`,
        timestamp: nowLabel,
      });
    }

    if (userId) {
      messages
        .filter((m: any) => String(m.receiver_id) === String(userId))
        .slice(-15)
        .reverse()
        .forEach((m: any) => {
          const sender = people.find((p: any) => String(p.id) === String(m.sender_id));
          items.push({
            id: `notif-msg-${m.id}`,
            title: `New Message from ${sender?.full_name || 'User'}`,
            detail: m.body || 'Sent you a message',
            timestamp: m.created_at ? new Date(m.created_at).toLocaleString() : nowLabel,
          });
        });
    }

    allPlatformJobs.forEach((job: any) => {
      if (!userId) return;
      const isRelated =
        String(job.hirer_id) === String(userId) ||
        String(job.target_provider_id) === String(userId) ||
        myApplications.some((a: any) => String(a.job_id) === String(job.id));
      if (!isRelated) return;

      const hasNegotiation =
        Boolean(job.provider_note) ||
        Boolean(job.proposed_pay) ||
        Boolean(job.proposed_date) ||
        Boolean(job.proposed_time);

      if (hasNegotiation) {
        items.push({
          id: `notif-neg-${job.id}-${job.provider_note || job.proposed_pay || 'upd'}`,
          title: `Negotiation Update: ${job.job_type || 'Job'}`,
          detail:
            job.provider_note ||
            `Proposed Pay: ₹${job.proposed_pay || job.pay_per_person || 0} • Date: ${job.proposed_date || job.work_date || 'N/A'}`,
          timestamp:
            job.updated_at || job.created_at
              ? new Date(job.updated_at || job.created_at).toLocaleString()
              : nowLabel,
        });
      }

      if (['accepted', 'scheduled', 'rejected', 'cancelled', 'auto_cancelled'].includes(job.status)) {
        items.push({
          id: `notif-job-${job.id}-${job.status}`,
          title: `Job ${job.status.replace('_', ' ').toUpperCase()}: ${job.job_type || 'Job'}`,
          detail: `${job.location_name || 'Nearby'} • Pay: ₹${job.pay_per_person || 0} • Date: ${job.work_date || 'N/A'}`,
          timestamp: job.created_at ? new Date(job.created_at).toLocaleString() : nowLabel,
        });
      }
    });

    allPlatformApps.forEach((app: any) => {
      if (!userId) return;
      const isHirerOfJob = String(app.jobs?.hirer_id) === String(userId);
      const isWorkerOfApp = String(app.worker_id) === String(userId);
      if (!isHirerOfJob && !isWorkerOfApp) return;

      if (
        ['scheduled', 'accepted', 'rejected', 'cancelled', 'completed_pending_payment', 'paid'].includes(
          app.status
        )
      ) {
        const actorName = app.profiles?.full_name || 'Worker';
        items.push({
          id: `notif-app-${app.id}-${app.status}`,
          title: `${actorName} • ${app.status.replace(/_/g, ' ')}: ${app.jobs?.job_type || 'Job'}`,
          detail: `Pay: ₹${app.jobs?.pay_per_person || 0} • ${app.jobs?.location_name || ''}`,
          timestamp: app.created_at ? new Date(app.created_at).toLocaleString() : nowLabel,
        });
      }
    });

    items.push({
      id: 'notif-offer-priority',
      title: 'Special Work Offer',
      detail: 'Register your Work Card to appear higher in local area & category searches.',
      timestamp: nowLabel,
    });

    items.push({
      id: 'notif-offer-referral',
      title: 'Referral & Daily Work Update',
      detail: 'Invite fellow workers or hirers from Refer and grow your local work network.',
      timestamp: nowLabel,
    });

    return items.filter((n) => !dismissedNotificationIds.includes(n.id));
  }, [
    notifTimestamp,
    session,
    hasSecurityQuestionsSet,
    profile,
    profileEmail,
    gender,
    dateOfBirth,
    emergencyContact,
    upiQrUrl,
    messages,
    people,
    allPlatformJobs,
    allPlatformApps,
    myApplications,
    dismissedNotificationIds,
    openPrivacySecurityModal,
    openSecuritySetupModal,
  ]);

  const unseenNotificationsCount = useMemo(() => {
    return notificationsList.filter((n) => !seenNotificationIds.includes(n.id)).length;
  }, [notificationsList, seenNotificationIds]);

  const completedMyJobsPeople = useMemo(() => {
    if (!session?.user?.id) return [];
    const userId = session.user.id;
    const workerIds = new Set<string>();

    allPlatformApps.forEach((app: any) => {
      const isMyJob =
        app.jobs?.hirer_id === userId ||
        myPostedJobs.some((pj: any) => String(pj.id) === String(app.job_id));
      const isCompleted =
        app.status === 'paid' ||
        app.status === 'completed' ||
        app.status === 'completed_pending_payment';
      if (isMyJob && isCompleted && app.worker_id && String(app.worker_id) !== String(userId)) {
        workerIds.add(String(app.worker_id));
      }
    });

    return people.filter((p) => String(p.id) !== String(userId) && workerIds.has(String(p.id)));
  }, [allPlatformApps, myPostedJobs, people, session]);

  const checkExistingAccountByPhoneOrEmail = async (
    cleanPhone: string,
    cleanEmail: string
  ): Promise<boolean> => {
    try {
      if (cleanPhone) {
        const { data: byPhone } = await supabase
          .from('profiles')
          .select('id')
          .eq('phone', cleanPhone)
          .limit(1);
        if (byPhone && byPhone.length > 0) return true;
      }
      if (cleanEmail) {
        const { data: byEmail } = await supabase
          .from('profiles')
          .select('id')
          .ilike('email', cleanEmail)
          .limit(1);
        if (byEmail && byEmail.length > 0) return true;
      }
    } catch {
      // ignore lookup errors and fall back to auth error handling
    }
    return false;
  };

  const executeAccountCreation = async (includeSecurityQuestions: boolean) => {
    setAuthError('');
    const cleanAuthPhone = normalizePhoneWithCode(countryCode, phone);
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanAuthPhone) {
      setSignupStep('credentials');
      return setAuthError('Please enter a valid mobile number.');
    }
    if (!cleanEmail) {
      setSignupStep('credentials');
      return setAuthError('Please enter your email address.');
    }
    if (!password.trim() || password.trim().length < 6) {
      setSignupStep('credentials');
      return setAuthError('Please enter a password (minimum 6 characters).');
    }

    if (includeSecurityQuestions) {
      if (!signupQuestion1 || !signupQuestion2 || signupQuestion1 === signupQuestion2) {
        return setAuthError('Please choose two different security questions or click Skip.');
      }
      if (!signupAnswer1.trim() || !signupAnswer2.trim()) {
        return setAuthError('Please answer both security questions or click Skip.');
      }
    }

    setIsSubmittingSignup(true);
    try {
      const alreadyExists = await checkExistingAccountByPhoneOrEmail(cleanAuthPhone, cleanEmail);
      if (alreadyExists) {
        setSignupStep('credentials');
        setAuthError('This mobile number or email is already registered. Please use Log In instead.');
        setIsSubmittingSignup(false);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        phone: cleanAuthPhone,
        password: password.trim(),
        options: {
          data: { email: cleanEmail, phone: cleanAuthPhone },
        },
      });

      if (error) {
        if (error.message.toLowerCase().includes('already')) {
          setSignupStep('credentials');
          setAuthError('This account is already registered. Please use Log In instead.');
        } else {
          setAuthError(error.message);
        }
        setIsSubmittingSignup(false);
        return;
      }

      setKnownCurrentPassword(password.trim());

      if (data.user) {
        const profileInitPayload: Record<string, any> = {
          id: data.user.id,
          phone: cleanAuthPhone,
          email: cleanEmail || null,
          preferred_language: appLanguage,
          onboarding_completed: false,
        };

        if (includeSecurityQuestions) {
          const [h1, h2] = await Promise.all([
            hashSecurityAnswer(signupAnswer1),
            hashSecurityAnswer(signupAnswer2),
          ]);
          profileInitPayload.security_q1 = signupQuestion1;
          profileInitPayload.security_a1_hash = h1;
          profileInitPayload.security_q2 = signupQuestion2;
          profileInitPayload.security_a2_hash = h2;
        }

        const { error: profErr } = await supabase
          .from('profiles')
          .upsert(profileInitPayload, { onConflict: 'id' });
        if (profErr?.code === '23505') {
          setAuthError('This mobile number is already linked to another account.');
        }
      }
    } finally {
      setIsSubmittingSignup(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const cleanAuthPhone = normalizePhoneWithCode(countryCode, phone);
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanAuthPhone) {
      return setAuthError('Please enter a valid mobile number.');
    }
    if (!password.trim() || password.trim().length < 6) {
      return setAuthError('Please enter a password (minimum 6 characters).');
    }

    if (authMode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        phone: cleanAuthPhone,
        password: password.trim(),
      });

      if (error) {
        if (error.message.toLowerCase().includes('invalid login credentials')) {
          return setAuthError('Invalid mobile number or password.');
        }
        return setAuthError(error.message);
      }
      setKnownCurrentPassword(password.trim());
      return;
    }

    if (!cleanEmail) {
      return setAuthError('Please enter your email address.');
    }

    const alreadyExists = await checkExistingAccountByPhoneOrEmail(cleanAuthPhone, cleanEmail);
    if (alreadyExists) {
      return setAuthError('This mobile number or email is already registered. Please use Log In instead.');
    }

    setSignupStep('security');
  };

  const handleFileUpload = async (file: File, folder: 'avatars' | 'scanners') => {
    if (!session?.user) return '';
    const ext = file.name.split('.').pop();
    const path = `${folder}/${session.user.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('myofizo-media').upload(path, file, { upsert: true });
    if (error) {
      alert('Upload failed: ' + error.message);
      return '';
    }
    const { data } = supabase.storage.from('myofizo-media').getPublicUrl(path);
    return data.publicUrl;
  };

  const persistProfilePayload = async (overrideAvatar?: string) => {
    if (!session?.user) return;
    const cleanProfilePhone = normalizePhoneWithCode(countryCode, profilePhone);
    if (!cleanProfilePhone) {
      alert('Please enter a valid mobile number.');
      return;
    }

    const finalAvatar = overrideAvatar !== undefined ? overrideAvatar : avatarUrl;
    const payload: Record<string, any> = {
      id: session.user.id,
      full_name: fullName.trim(),
      phone: cleanProfilePhone,
      email: profileEmail.trim() || null,
      avatar_url: finalAvatar || null,
      upi_qr_url: upiQrUrl || null,
      preferred_language: appLanguage,
      onboarding_completed: true,
    };
    if (gender) payload.gender = gender;
    if (dateOfBirth) payload.date_of_birth = dateOfBirth;
    if (emergencyContact) payload.emergency_contact = emergencyContact;

    const { data, error } = await supabase.from('profiles').upsert(payload).select().single();
    if (error) {
      if (error.code === '23505') {
        alert(
          'This mobile number is already linked to another account. Only one account is allowed per phone number.'
        );
        return;
      }

      const basePayload = {
        id: session.user.id,
        full_name: fullName.trim(),
        phone: cleanProfilePhone,
        email: profileEmail.trim() || null,
        avatar_url: finalAvatar || null,
        upi_qr_url: upiQrUrl || null,
      };
      const fallbackRes = await supabase.from('profiles').upsert(basePayload).select().single();
      if (fallbackRes.error) {
        if (fallbackRes.error.code === '23505') {
          alert(
            'This mobile number is already linked to another account. Only one account is allowed per phone number.'
          );
          return;
        }
        alert(fallbackRes.error.message);
        return;
      }
      setProfile({
        ...fallbackRes.data,
        gender: gender || fallbackRes.data?.gender || '',
        date_of_birth: dateOfBirth || fallbackRes.data?.date_of_birth || '',
        emergency_contact: emergencyContact || fallbackRes.data?.emergency_contact || '',
        onboarding_completed: true,
      });
    } else {
      setProfile(data);
    }

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(`${ONBOARDING_DONE_KEY}_${session.user.id}`, '1');
    }

    setHasProfileChanges(false);
    setIsEditingDetails(false);
    if (!fullName.trim()) return;
    setShowProfileScreen(false);
    loadEverything(session.user.id, session.user);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user || !hasProfileChanges) return;
    await persistProfilePayload();
  };

  const handleUpdateProfileField = async (updates: Record<string, any>) => {
    if (!session?.user) return;
    const normalizedUpdates = { ...updates };
    if (normalizedUpdates.preferred_language) {
      normalizedUpdates.preferred_language = normalizeLanguageCode(normalizedUpdates.preferred_language);
      setAppLanguage(normalizedUpdates.preferred_language);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LANG_STORAGE_KEY, normalizedUpdates.preferred_language);
      }
    }
    const { data } = await supabase
      .from('profiles')
      .update(normalizedUpdates)
      .eq('id', session.user.id)
      .select()
      .single();
    if (data) setProfile(data);
  };

  const connectedIds = useMemo(() => {
    const ids = new Set<string>();
    if (session?.user?.id) ids.add(String(session.user.id));
    connections.forEach((c) => {
      if (c.status === 'accepted') {
        ids.add(String(c.requester_id));
        ids.add(String(c.receiver_id));
      }
    });
    return ids;
  }, [connections, session]);

  const handleConnect = async (targetUserId: string) => {
    if (!session?.user || String(targetUserId) === String(session.user.id)) return;
    await supabase.from('connections').insert({
      requester_id: session.user.id,
      receiver_id: targetUserId,
      status: 'accepted',
    });
    loadEverything(session.user.id, session.user);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim() || !selectedChatUser || !session?.user) return;
    await supabase.from('messages').insert({
      sender_id: session.user.id,
      receiver_id: String(selectedChatUser.id),
      body: chatText.trim(),
    });
    setChatText('');
    loadEverything(session.user.id, session.user);
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;
    const finalType = jobTypeInput.trim() || 'Helper';
    recordRecentRoleSearch(finalType);

    const payload: Record<string, any> = {
      hirer_id: session.user.id,
      job_type: finalType,
      people_needed: Number(peopleNeeded) || 1,
      pay_per_person: Number(payPerPerson) || 0,
      work_date: workDate,
      work_time: workTime,
      duration_hours: Number(durationHours) || 4,
      location_name: locationName.trim() || currentAreaLabel || 'Nearby Area',
      distance_km: Number((Math.random() * 6 + 0.5).toFixed(1)),
      description: jobDescription.trim(),
      status: 'open',
    };

    if (jobLat !== null && jobLng !== null) {
      payload.lat = jobLat;
      payload.lng = jobLng;
    }

    const { error } = await supabase.from('jobs').insert(payload);
    if (error) return alert(error.message);
    dismissTopNav('postForm');
    setShowJobTypeSuggestions(false);
    setJobDescription('');
    setJobLat(null);
    setJobLng(null);
    loadEverything(session.user.id, session.user);
  };

  const handleUpdateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPostedJob) return;
    await supabase
      .from('jobs')
      .update({
        work_date: editJobDate,
        work_time: editJobTime,
        pay_per_person: Number(editJobPay) || selectedPostedJob.pay_per_person,
        people_needed: Number(editJobPeople) || selectedPostedJob.people_needed,
        description: editJobDesc,
      })
      .eq('id', selectedPostedJob.id);
    dismissTopNav('postedJob');
    if (session?.user?.id) loadEverything(session.user.id, session.user);
  };

  const handleCancelPostedJob = async (jobId: string) => {
    await supabase.from('jobs').update({ status: 'cancelled' }).eq('id', jobId);
    dismissTopNav('postedJob');
    if (session?.user?.id) loadEverything(session.user.id, session.user);
  };

  const handleDeleteJob = async (jobId: string) => {
    await supabase.from('jobs').delete().eq('id', jobId);
    dismissTopNav('postedJob');
    if (session?.user?.id) loadEverything(session.user.id, session.user);
  };

  const yourJobsSplit = useMemo(() => {
    const userId = session?.user?.id;
    const q = yourJobsSearch.trim().toLowerCase();

    const matchesSearch = (item: any) => {
      if (!q) return true;
      const haystack = [
        item.job_type,
        item.location_name,
        item.work_date,
        item.work_time,
        item.description,
        item.worker_name,
        item.hirer_name,
        item.profiles?.full_name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    };

    const userJobs = allPlatformJobs.filter((j: any) => {
      if (!userId) return false;
      const isHirer = String(j.hirer_id) === String(userId);
      const isTargetWorker = String(j.target_provider_id) === String(userId);
      const isAppliedWorker = myApplications.some((a: any) => String(a.job_id) === String(j.id));
      return isHirer || isTargetWorker || isAppliedWorker;
    });

    const activeList: any[] = [];
    const historyList: any[] = [];

    userJobs.forEach((job: any) => {
      const relatedApp = allPlatformApps.find((a: any) => String(a.job_id) === String(job.id));
      const rawStatus = relatedApp?.status || job.status || 'active';

      const normalizedStatus =
        rawStatus === 'paid' ||
        rawStatus === 'completed' ||
        rawStatus === 'completed_pending_payment'
          ? 'Completed'
          : rawStatus === 'auto_cancelled' || rawStatus === 'expired'
          ? 'Auto-Cancelled'
          : rawStatus === 'cancelled' || rawStatus === 'rejected'
          ? 'Cancelled'
          : rawStatus === 'pending_provider'
          ? 'Pending'
          : 'Active';

      const hirerName =
        job.profiles?.full_name ||
        people.find((p: any) => String(p.id) === String(job.hirer_id))?.full_name ||
        'Hirer';
      const workerName = relatedApp?.profiles?.full_name || 'Assigned / Pending';
      const counterpartyName =
        String(job.hirer_id) === String(userId) ? workerName : hirerName;

      const enriched = {
        ...job,
        display_status: normalizedStatus,
        hirer_name: hirerName,
        worker_name: workerName,
        counterparty_name: counterpartyName,
        payment_method: relatedApp?.payment_method || 'Not recorded',
        paid_amount: relatedApp?.jobs?.pay_per_person ?? job.pay_per_person ?? 0,
      };

      if (normalizedStatus === 'Active' || normalizedStatus === 'Pending') {
        activeList.push(enriched);
      } else {
        historyList.push(enriched);
      }
    });

    myApplications.forEach((app: any) => {
      if (app.status === 'cancelled' || app.status === 'auto_cancelled') {
        const alreadyIncluded = historyList.some((h) => String(h.id) === String(app.job_id));
        if (!alreadyIncluded && app.jobs) {
          historyList.push({
            ...app.jobs,
            display_status: app.status === 'auto_cancelled' ? 'Auto-Cancelled' : 'Cancelled',
            hirer_name: app.jobs?.profiles?.full_name || 'Hirer',
            worker_name: app.profiles?.full_name || 'You',
            counterparty_name: app.jobs?.profiles?.full_name || 'Hirer',
            payment_method: app.payment_method || 'N/A',
            paid_amount: app.jobs?.pay_per_person || 0,
          });
        }
      }
    });

    let filteredActive = activeList.filter(matchesSearch);
    if (yourJobsSort === 'completed_only') {
      filteredActive = historyList.filter(
        (h) => h.display_status === 'Completed' && matchesSearch(h)
      );
    } else if (yourJobsSort === 'cancelled_by_you') {
      filteredActive = historyList.filter(
        (h) => h.display_status === 'Cancelled' && matchesSearch(h)
      );
    } else if (yourJobsSort === 'auto_cancelled') {
      filteredActive = historyList.filter(
        (h) => h.display_status === 'Auto-Cancelled' && matchesSearch(h)
      );
    } else {
      filteredActive = filteredActive.sort((a, b) =>
        String(a.work_date || '').localeCompare(String(b.work_date || ''))
      );
    }

    let filteredHistory = historyList.filter(matchesSearch);
    if (historySort === 'completed') {
      filteredHistory = filteredHistory.filter((h) => h.display_status === 'Completed');
    } else if (historySort === 'cancelled') {
      filteredHistory = filteredHistory.filter(
        (h) => h.display_status === 'Cancelled' || h.display_status === 'Auto-Cancelled'
      );
    } else {
      filteredHistory = filteredHistory.sort((a, b) =>
        String(b.work_date || b.created_at || '').localeCompare(
          String(a.work_date || a.created_at || '')
        )
      );
    }

    return {
      activeJobs: filteredActive,
      historyJobs: filteredHistory,
    };
  }, [
    allPlatformJobs,
    allPlatformApps,
    myApplications,
    session,
    yourJobsSearch,
    yourJobsSort,
    historySort,
    people,
  ]);

  const scheduledWorkerApps = useMemo(() => {
    return myApplications
      .filter((a) => a.status === 'scheduled')
      .sort((a, b) => {
        const dtA = `${a.jobs?.work_date || ''} ${a.jobs?.work_time || ''}`.trim();
        const dtB = `${b.jobs?.work_date || ''} ${b.jobs?.work_time || ''}`.trim();
        return dtA.localeCompare(dtB);
      });
  }, [myApplications]);

  const sortedAvailableJobs = useMemo(() => {
    const userId = session?.user?.id;
    const excludedJobIds = new Set<string>();
    const excludedStatuses = new Set([
      'scheduled',
      'accepted',
      'completed',
      'completed_pending_payment',
      'paid',
      'cancelled',
      'auto_cancelled',
      'expired',
    ]);

    myApplications.forEach((app: any) => {
      if (app?.job_id && excludedStatuses.has(String(app.status || '').toLowerCase())) {
        excludedJobIds.add(String(app.job_id));
      }
    });

    allPlatformApps.forEach((app: any) => {
      const status = String(app?.status || '').toLowerCase();
      if (app?.job_id && excludedStatuses.has(status)) {
        const isMyApp = userId && String(app.worker_id) === String(userId);
        const isFilled = [
          'scheduled',
          'accepted',
          'completed',
          'completed_pending_payment',
          'paid',
        ].includes(status);
        if (isMyApp || isFilled) {
          excludedJobIds.add(String(app.job_id));
        }
      }
    });

    const filteredJobs = allJobs.filter((job: any) => {
      const jobStatus = String(job?.status || '').toLowerCase();
      if (excludedStatuses.has(jobStatus)) return false;
      if (excludedJobIds.has(String(job.id))) return false;
      return true;
    });

    const withDistance = filteredJobs.map((job: any) => {
      let computedDist = Number(job.distance_km || 2.5);
      const jLat = job.lat ?? job.latitude;
      const jLng = job.lng ?? job.longitude;
      if (userCoords && typeof jLat === 'number' && typeof jLng === 'number') {
        computedDist = haversineDistanceKm(userCoords.lat, userCoords.lng, jLat, jLng);
      }
      return {
        ...job,
        computed_distance_km: computedDist,
      };
    });

    if (findSortBy === 'distance') {
      return withDistance.sort((a, b) => a.computed_distance_km - b.computed_distance_km);
    }
    if (findSortBy === 'date') {
      return withDistance.sort((a, b) =>
        String(a.work_date || '').localeCompare(String(b.work_date || ''))
      );
    }
    if (findSortBy === 'pay_high') {
      return withDistance.sort(
        (a, b) => Number(b.pay_per_person || 0) - Number(a.pay_per_person || 0)
      );
    }
    if (findSortBy === 'pay_low') {
      return withDistance.sort(
        (a, b) => Number(a.pay_per_person || 0) - Number(b.pay_per_person || 0)
      );
    }
    return withDistance;
  }, [allJobs, allPlatformApps, myApplications, findSortBy, userCoords, session]);

  const handleApplyJob = async (jobId: string) => {
    if (!session?.user) return;
    const targetJob =
      allJobs.find((j: any) => String(j.id) === String(jobId)) || selectedAvailableJob;
    const { error } = await supabase.from('applications').insert({
      job_id: jobId,
      worker_id: session.user.id,
      status: 'scheduled',
    });
    if (error) return alert('Already applied or unable to apply.');

    const optimisticApp = {
      id: `temp-${Date.now()}`,
      job_id: jobId,
      worker_id: session.user.id,
      status: 'scheduled',
      jobs: targetJob || null,
    };
    setMyApplications((prev) => [...prev, optimisticApp]);
    setAllPlatformApps((prev) => [...prev, optimisticApp]);
    dismissTopNav('availableJob');
    alert('Job accepted and moved to Active Jobs & Schedule.');
    loadEverything(session.user.id, session.user);
  };

  const handleCancelApplication = async (appId: string) => {
    await supabase.from('applications').update({ status: 'cancelled' }).eq('id', appId);
    dismissTopNav('appliedApp');
    if (session?.user?.id) loadEverything(session.user.id, session.user);
  };

  const handleFinalizeCompletion = async () => {
    if (!completingApp || !paymentChoice) return;
    await supabase
      .from('applications')
      .update({
        status: 'completed_pending_payment',
        payment_method: paymentChoice,
      })
      .eq('id', completingApp.id);

    setMyApplications((prev) =>
      prev.map((a: any) =>
        String(a.id) === String(completingApp.id)
          ? { ...a, status: 'completed_pending_payment', payment_method: paymentChoice }
          : a
      )
    );
    setAllPlatformApps((prev) =>
      prev.map((a: any) =>
        String(a.id) === String(completingApp.id)
          ? { ...a, status: 'completed_pending_payment', payment_method: paymentChoice }
          : a
      )
    );

    setCompletingApp(null);
    setPaymentChoice(null);
    dismissTopNav('appliedApp');
    if (session?.user?.id) loadEverything(session.user.id, session.user);
  };

  const handleHirerConfirmAndRate = async () => {
    if (!hirerPendingPaymentApp) return;
    await supabase
      .from('applications')
      .update({ status: 'paid', rating_given: ratingValue })
      .eq('id', hirerPendingPaymentApp.id);
    setHirerPendingPaymentApp(null);
    if (session?.user?.id) loadEverything(session.user.id, session.user);
  };

  const openProfileHub = () => {
    syncProfileFormState(profile, session?.user);
    setProfileSubView('hub');
    setIsEditingDetails(false);
    setHasProfileChanges(false);
    setShowProfileScreen(true);
    pushNavOverlay('profile', 'hub');
  };

  const renderLanguageModal = () => {
    if (!showLanguagePicker) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-black text-base">{t('changeLanguage')}</h3>
            <button
              type="button"
              onClick={() => dismissTopNav('languagePicker')}
              className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              {t('close')}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const active = appLanguage === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleSelectLanguage(lang.code)}
                  className={`p-3 rounded-2xl text-left border transition ${
                    active
                      ? `${activeThemeAccentBtnClass} border-transparent font-extrabold`
                      : 'bg-[#F4F6F9] dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                  }`}
                >
                  <p className="text-sm font-extrabold">{lang.native}</p>
                  <p
                    className={`text-[11px] ${
                      active ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {lang.label}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderThemePickerModal = () => {
    if (!showThemePickerModal) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3.5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-black text-base">{t('theme')}</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Default theme & 3 premium themes
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissTopNav('themePickerModal')}
              className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              {t('close')}
            </button>
          </div>

          <div className="space-y-2.5">
            {THEME_OPTIONS.map((item) => {
              const isActive = selectedTheme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTheme(item.id)}
                  className={`w-full p-3.5 rounded-2xl border text-left transition flex items-start justify-between gap-3 ${
                    isActive
                      ? 'border-blue-600 dark:border-sky-400 bg-blue-50/60 dark:bg-slate-800/90'
                      : 'border-slate-200 dark:border-slate-800 bg-[#F6F8FB] dark:bg-slate-950 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${item.accentSwatch} shrink-0 mt-0.5 shadow-2xs`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-xs font-black text-slate-900 dark:text-white">
                          {item.name}
                        </p>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-blue-600 dark:text-sky-400 shrink-0">
                    {isActive ? 'Selected' : 'Apply'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderSecuritySetupModal = () => {
    if (!showSecuritySetupModal) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
        <form
          onSubmit={handleSaveSecurityQuestions}
          className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3.5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-black text-base">Set Questions to Reset Password</h3>
            <button
              type="button"
              onClick={() => dismissTopNav('securitySetupModal')}
              className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              {t('close')}
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose two security questions and save their answers so you can reset your password anytime without OTP.
          </p>

          <div>
            <label className="block text-xs font-bold mb-1">Question 1</label>
            <select
              value={secQ1}
              onChange={(e) => setSecQ1(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
            >
              {SECURITY_QUESTIONS.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={secA1}
              onChange={(e) => setSecA1(e.target.value)}
              placeholder="Your answer for Question 1"
              className="w-full mt-2 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Question 2</label>
            <select
              value={secQ2}
              onChange={(e) => setSecQ2(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
            >
              {SECURITY_QUESTIONS.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={secA2}
              onChange={(e) => setSecA2(e.target.value)}
              placeholder="Your answer for Question 2"
              className="w-full mt-2 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
            />
          </div>

          {secSaveMsg && (
            <p
              className={`text-xs font-bold ${
                secSaveMsg.toLowerCase().includes('saved') ? 'text-emerald-600' : 'text-rose-500'
              }`}
            >
              {secSaveMsg}
            </p>
          )}

          <button
            type="submit"
            className={`w-full py-3 rounded-2xl font-extrabold text-xs ${activeThemeAccentBtnClass}`}
          >
            Save Security Questions
          </button>
        </form>
      </div>
    );
  };

  const renderPrivacySecurityModal = () => {
    if (!showPrivacySecurityModal) return null;
    const maskedPwd = maskPasswordValue(knownCurrentPassword || password);

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              {privacyView === 'password' && (
                <button
                  type="button"
                  onClick={() => {
                    setPrivacyView('menu');
                    setShowResetPasswordForm(false);
                    setPasswordChangeErr('');
                    setPasswordChangeMsg('');
                  }}
                  className="text-xs font-extrabold text-blue-600 dark:text-sky-400"
                >
                  ← Back
                </button>
              )}
              <h3 className="font-black text-base">
                {privacyView === 'password' ? 'Password' : t('privacySecurity')}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => dismissTopNav('privacySecurityModal')}
              className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              {t('close')}
            </button>
          </div>

          {privacyView === 'menu' ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setPrivacyView('password');
                  setShowResetPasswordForm(false);
                  setPasswordChangeErr('');
                  setPasswordChangeMsg('');
                }}
                className="w-full flex items-center justify-between px-4 py-4 rounded-2xl bg-[#F6F8FB] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-left hover:border-blue-500 transition"
              >
                <div>
                  <p className="text-sm font-extrabold">Password</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{maskedPwd}</p>
                </div>
                <span className="text-slate-400 font-bold">&gt;</span>
              </button>

              <div className="p-3.5 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950/70 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                <p className="font-bold">Account Protection</p>
                <p>
                  Your account and job records are protected. Manage your password and recovery questions inside Password.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#F6F8FB] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white">Password</p>
                <p className="text-sm font-black tracking-wider text-slate-700 dark:text-slate-200">
                  {maskedPwd}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowResetPasswordForm((prev) => !prev);
                  setPasswordChangeErr('');
                  setPasswordChangeMsg('');
                }}
                className={`w-full py-3 rounded-2xl font-extrabold text-xs ${activeThemeAccentBtnClass}`}
              >
                Reset Password
              </button>

              {showResetPasswordForm && (
                <form
                  onSubmit={handleChangePasswordSubmit}
                  className="p-4 rounded-2xl bg-[#F6F8FB] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3"
                >
                  <div>
                    <label className="block text-xs font-bold mb-1">Old Password</label>
                    <input
                      type="password"
                      value={oldPasswordInput}
                      onChange={(e) => setOldPasswordInput(e.target.value)}
                      placeholder="Enter old password"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">New Password</label>
                    <input
                      type="password"
                      value={newPasswordInput}
                      onChange={(e) => setNewPasswordInput(e.target.value)}
                      placeholder="Enter new password (min 6 chars)"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      placeholder="Confirm new password"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>

                  {passwordChangeErr && (
                    <p className="text-xs font-bold text-rose-500">{passwordChangeErr}</p>
                  )}

                  <button
                    type="submit"
                    disabled={isChangingPassword}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs"
                  >
                    {isChangingPassword ? 'Changing...' : 'Change'}
                  </button>
                </form>
              )}

              {passwordChangeMsg && (
                <p className="text-xs font-extrabold text-emerald-600">{passwordChangeMsg}</p>
              )}

              <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={openSecuritySetupModal}
                  className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#F6F8FB] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-left hover:border-blue-500 transition"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold">Set Questions to Reset Password</span>
                    {!hasSecurityQuestionsSet && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                        Pending
                      </span>
                    )}
                  </div>
                  <span className="text-slate-400 font-bold">&gt;</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-blue-600 dark:bg-slate-950 dark:text-sky-400 font-extrabold text-2xl">
        Loading...
      </div>
    );
  }

  if (!session) {
    return (
      <main className="relative min-h-dvh w-full overflow-hidden bg-[#0c141d] text-slate-100 flex flex-col justify-center items-center px-5 py-10">
        {/* Background video / charcoal canvas with fine line-art glow */}
        <div className="pointer-events-none absolute inset-0">
          <video
            src="/MyOfizo-bg.mp4"
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover opacity-35 motion-reduce:hidden"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(12,20,29,0.50) 0%, rgba(9,15,23,0.88) 72%, rgba(7,12,18,0.96) 100%)',
            }}
          />
        </div>

        {/* Top-right language selector */}
        <div className="fixed top-4 right-4 z-20">
          <button
            type="button"
            onClick={() => {
              setShowLanguagePicker(true);
              pushNavOverlay('languagePicker');
            }}
            className="rounded-xl border border-white/15 bg-slate-900/75 px-3 py-1.5 text-xs font-extrabold text-slate-100 backdrop-blur-md hover:border-sky-400 transition"
          >
            {SUPPORTED_LANGUAGES.find((l) => l.code === appLanguage)?.native || 'English'}
          </button>
        </div>

        {/* Center lockup + frameless glass form */}
        <section className="relative z-10 w-full max-w-[430px] flex flex-col items-center">
          {/* Glowing emblem + brand title */}
          <div className="mb-5 flex flex-col items-center">
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full">
              <div className="absolute inset-0 rounded-full bg-cyan-400/20 blur-xl animate-pulse motion-reduce:animate-none" />
              <img
                src="/MyOfizo-logo.png"
                alt="MyOfizo Logo"
                className="relative h-16 w-16 rounded-2xl object-cover drop-shadow-[0_0_18px_rgba(34,211,238,0.45)]"
              />
            </div>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-100">
              {t('appName')}
            </h1>
            <p className="mt-0.5 text-xs text-slate-300/80">{t('tagline')}</p>
          </div>

          {/* Log In / Sign Up pill toggle */}
          <div className="mb-6 grid w-full grid-cols-2 overflow-hidden rounded-2xl border border-white/15 bg-slate-900/65 p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setSignupStep('credentials');
                setAuthError('');
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                authMode === 'login'
                  ? 'bg-[#1d6ef2] text-white shadow-[0_0_20px_rgba(29,110,242,0.45)]'
                  : 'text-slate-200 hover:bg-white/5'
              }`}
            >
              {t('login')}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setSignupStep('credentials');
                setAuthError('');
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                authMode === 'signup'
                  ? 'bg-[#1d6ef2] text-white shadow-[0_0_20px_rgba(29,110,242,0.45)]'
                  : 'text-slate-200 hover:bg-white/5'
              }`}
            >
              {t('signup')}
            </button>
          </div>

          {/* Subtle animated handshake stroke behind inputs */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 120"
            className="pointer-events-none absolute top-[235px] h-28 w-[360px] opacity-30 motion-reduce:hidden"
          >
            <path
              d="M45 78 L108 42 L152 64 L196 44 L252 72 L315 48 M128 84 L178 104 L236 82"
              fill="none"
              stroke="url(#myofizoStroke)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="12 10"
            />
            <defs>
              <linearGradient id="myofizoStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="50%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor="#34d399" />
              </linearGradient>
            </defs>
          </svg>

          {authMode === 'login' || signupStep === 'credentials' ? (
            <form onSubmit={handleAuthSubmit} className="w-full space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  {t('phoneNumber')}
                </label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    aria-label="Country Code"
                    className="max-w-[148px] px-2.5 py-3 rounded-xl bg-slate-900/60 border border-white/20 text-xs font-extrabold text-slate-100 backdrop-blur-md outline-none focus:border-sky-400"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.dial} className="bg-slate-900 text-slate-100">
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    className="flex-1 min-w-0 px-4 py-3 rounded-xl bg-slate-900/55 border border-white/20 text-sm text-white placeholder:text-slate-400 backdrop-blur-md outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              {authMode === 'signup' && (
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    Email ID
                  </label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-slate-900/55 border border-white/20 text-sm text-white placeholder:text-slate-400 backdrop-blur-md outline-none focus:border-sky-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  placeholder={
                    authMode === 'signup'
                      ? 'Create a strong password (min 6 chars)'
                      : 'Enter your password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-900/55 border border-white/20 text-sm text-white placeholder:text-slate-400 backdrop-blur-md outline-none focus:border-sky-400"
                />
                {authMode === 'login' && (
                  <div className="mt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotPhone(phone);
                        setForgotStep('lookup');
                        setForgotQ1('');
                        setForgotQ2('');
                        setForgotA1('');
                        setForgotA2('');
                        setNewResetPassword('');
                        setConfirmResetPassword('');
                        setForgotErrorMsg('');
                        setForgotStatusMsg('');
                        setShowForgotPasswordModal(true);
                        pushNavOverlay('forgotPassword');
                      }}
                      className="text-xs font-bold text-sky-400 hover:text-sky-300 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}
              </div>

              {authError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-400/30 bg-rose-950/60 px-3 py-2 text-xs text-rose-200 font-semibold"
                >
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-[#1d6ef2] hover:bg-[#2578ff] text-white font-extrabold text-sm shadow-[0_8px_24px_rgba(29,110,242,0.4)] transition"
              >
                {authMode === 'login' ? t('login') : 'Next'}
              </button>
            </form>
          ) : (
            <div className="w-full space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setSignupStep('credentials');
                    setAuthError('');
                  }}
                  className="text-xs font-extrabold text-sky-400 hover:underline"
                >
                  ← Back
                </button>
                <span className="text-[11px] font-bold text-slate-300">Step 2 of 2</span>
              </div>
              <div>
                <h2 className="text-base font-black text-white">
                  Set Questions to Reset Password
                </h2>
                <p className="text-xs text-slate-300/80 mt-0.5">
                  Answer two security questions to recover your password without OTP, or skip for now.
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    Question 1
                  </label>
                  <select
                    value={signupQuestion1}
                    onChange={(e) => setSignupQuestion1(e.target.value)}
                    aria-label="Security Question 1"
                    className="w-full px-3 py-2.5 rounded-xl border border-white/20 bg-slate-900/65 text-slate-100 text-xs font-bold backdrop-blur-md outline-none focus:border-sky-400"
                  >
                    {SECURITY_QUESTIONS.map((q) => (
                      <option key={q} value={q} className="bg-slate-900 text-slate-100">
                        {q}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Your answer for Question 1"
                    value={signupAnswer1}
                    onChange={(e) => setSignupAnswer1(e.target.value)}
                    className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-white/20 bg-slate-900/55 text-white placeholder:text-slate-400 text-xs backdrop-blur-md outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1">
                    Question 2
                  </label>
                  <select
                    value={signupQuestion2}
                    onChange={(e) => setSignupQuestion2(e.target.value)}
                    aria-label="Security Question 2"
                    className="w-full px-3 py-2.5 rounded-xl border border-white/20 bg-slate-900/65 text-slate-100 text-xs font-bold backdrop-blur-md outline-none focus:border-sky-400"
                  >
                    {SECURITY_QUESTIONS.map((q) => (
                      <option key={q} value={q} className="bg-slate-900 text-slate-100">
                        {q}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Your answer for Question 2"
                    value={signupAnswer2}
                    onChange={(e) => setSignupAnswer2(e.target.value)}
                    className="w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-white/20 bg-slate-900/55 text-white placeholder:text-slate-400 text-xs backdrop-blur-md outline-none focus:border-sky-400"
                  />
                </div>
              </div>
              {authError && (
                <p
                  role="alert"
                  className="rounded-xl border border-rose-400/30 bg-rose-950/60 px-3 py-2 text-xs text-rose-200 font-semibold"
                >
                  {authError}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isSubmittingSignup}
                  onClick={() => executeAccountCreation(false)}
                  className="py-3 rounded-xl border border-white/20 bg-slate-900/65 text-slate-100 font-extrabold text-xs hover:bg-slate-800/80 transition"
                >
                  {isSubmittingSignup ? 'Creating...' : 'Skip'}
                </button>
                <button
                  type="button"
                  disabled={isSubmittingSignup}
                  onClick={() => executeAccountCreation(true)}
                  className="py-3 rounded-xl bg-[#1d6ef2] hover:bg-[#2578ff] text-white font-extrabold text-xs shadow-[0_6px_18px_rgba(29,110,242,0.4)] transition"
                >
                  {isSubmittingSignup ? 'Saving...' : 'Save & Sign Up'}
                </button>
              </div>
            </div>
          )}
        </section>

        {showForgotPasswordModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto backdrop-blur-sm">
            <div className="w-full max-w-md bg-slate-900 rounded-3xl p-6 shadow-2xl border border-white/15 space-y-4 text-slate-100">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="font-black text-base">Reset Password</h3>
                <button
                  type="button"
                  onClick={() => dismissTopNav('forgotPassword')}
                  className="px-3 py-1 rounded-full bg-slate-800 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  {t('close')}
                </button>
              </div>
              {forgotStep === 'lookup' ? (
                <form onSubmit={handleLookupForgotQuestions} className="space-y-3">
                  <p className="text-xs text-slate-300/80">
                    Enter your registered mobile number to load your two saved security questions.
                  </p>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      aria-label="Country Code"
                      className="max-w-[135px] px-2.5 py-2.5 rounded-xl border border-white/20 bg-slate-800 text-xs font-extrabold text-slate-100"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.dial}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      value={forgotPhone}
                      onChange={(e) => setForgotPhone(e.target.value)}
                      placeholder="9876543210"
                      required
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-white/20 bg-slate-800/70 text-sm text-white placeholder:text-slate-400"
                    />
                  </div>
                  {forgotErrorMsg && (
                    <p className="text-xs text-rose-400 font-semibold">{forgotErrorMsg}</p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#1d6ef2] hover:bg-[#2578ff] text-white font-extrabold text-xs transition"
                  >
                    Continue
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPasswordWithQuestions} className="space-y-3">
                  <div>
                    <p className="text-xs font-extrabold text-slate-200">{forgotQ1}</p>
                    <input
                      type="text"
                      value={forgotA1}
                      onChange={(e) => setForgotA1(e.target.value)}
                      placeholder="Answer for Question 1"
                      required
                      className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-white/20 bg-slate-800/70 text-xs text-white placeholder:text-slate-400"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-200">{forgotQ2}</p>
                    <input
                      type="text"
                      value={forgotA2}
                      onChange={(e) => setForgotA2(e.target.value)}
                      placeholder="Answer for Question 2"
                      required
                      className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-white/20 bg-slate-800/70 text-xs text-white placeholder:text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1 text-slate-200">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newResetPassword}
                      onChange={(e) => setNewResetPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/20 bg-slate-800/70 text-xs text-white placeholder:text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1 text-slate-200">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      value={confirmResetPassword}
                      onChange={(e) => setConfirmResetPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/20 bg-slate-800/70 text-xs text-white placeholder:text-slate-400"
                    />
                  </div>
                  {forgotErrorMsg && (
                    <p className="text-xs text-rose-400 font-semibold">{forgotErrorMsg}</p>
                  )}
                  {forgotStatusMsg && (
                    <p className="text-xs text-emerald-400 font-bold">{forgotStatusMsg}</p>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setForgotStep('lookup')}
                      className="px-3.5 py-3 rounded-xl bg-slate-800 text-xs font-bold text-slate-200"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={isResettingPassword}
                      className="flex-1 py-3 rounded-xl bg-[#1d6ef2] hover:bg-[#2578ff] text-white font-extrabold text-xs transition"
                    >
                      {isResettingPassword ? 'Resetting...' : 'Reset Password'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
        {renderLanguageModal()}
      </main>
    );
  }

  const isFirstTimeSetup = !profile?.full_name;
  const currentRating = Number(profile?.rating_avg || 4.92).toFixed(2);
  const memberSinceText = profile?.created_at
    ? new Date(profile.created_at).toLocaleString('en-US', { month: 'long', year: 'numeric' })
    : 'November 2026';

  if (showProfileScreen) {
    return (
      <div className={`min-h-screen ${activeThemeShellBgClass} text-slate-900 dark:text-white p-5 relative`}>
        {selectedTheme === 'theme1_workflow' && <WorkFlowWatermarkLayer />}
        {showPermissions && <PermissionsModal onComplete={() => setShowPermissions(false)} />}

        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) {
              const url = await handleFileUpload(file, 'avatars');
              if (url) {
                setAvatarUrl(url);
                setHasProfileChanges(true);
                if (!isFirstTimeSetup) {
                  await persistProfilePayload(url);
                }
              }
            }
            setShowPhotoMenu(false);
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) {
              const url = await handleFileUpload(file, 'avatars');
              if (url) {
                setAvatarUrl(url);
                setHasProfileChanges(true);
                if (!isFirstTimeSetup) {
                  await persistProfilePayload(url);
                }
              }
            }
            setShowPhotoMenu(false);
          }}
        />
        <input
          ref={qrInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) {
              const url = await handleFileUpload(file, 'scanners');
              if (url) {
                setUpiQrUrl(url);
                setHasProfileChanges(true);
              }
            }
          }}
        />

        {isFirstTimeSetup ? (
          <div className="relative z-10 max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-5">
            <div>
              <h2 className="text-xl font-black">Create Your Profile</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Enter your basic details to continue. You can update additional details later in You.
              </p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setHasProfileChanges(true);
                  }}
                  required
                  placeholder="Enter your full name"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Mobile Number</label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => {
                      setCountryCode(e.target.value);
                      setHasProfileChanges(true);
                    }}
                    aria-label="Country Code"
                    className="max-w-[140px] px-2.5 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-extrabold"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.dial}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    value={profilePhone}
                    onChange={(e) => {
                      setProfilePhone(e.target.value);
                      setHasProfileChanges(true);
                    }}
                    required
                    placeholder="9876543210"
                    className="flex-1 min-w-0 px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Email ID</label>
                <input
                  type="email"
                  value={profileEmail}
                  onChange={(e) => {
                    setProfileEmail(e.target.value);
                    setHasProfileChanges(true);
                  }}
                  required
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>

              {hasProfileChanges && (
                <button
                  type="submit"
                  className={`w-full py-3.5 rounded-2xl font-extrabold text-sm ${activeThemeAccentBtnClass}`}
                >
                  Save Profile
                </button>
              )}
            </form>
          </div>
        ) : profileSubView === 'hub' ? (
          <div className="relative z-10 max-w-md mx-auto space-y-4">
            <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative">
              <button
                type="button"
                onClick={() => setShowPhotoMenu((prev) => !prev)}
                className="w-12 h-12 rounded-full border-2 border-blue-600 dark:border-sky-400 bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0"
                aria-label="Profile picture options"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-base font-black text-blue-600 dark:text-sky-400">
                    {fullName?.[0]?.toUpperCase() || 'P'}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowLanguagePicker(true);
                  pushNavOverlay('languagePicker');
                }}
                className="px-3.5 py-2 rounded-full bg-[#F2F5F9] dark:bg-slate-800 border border-amber-400/60 text-xs font-extrabold flex items-center gap-1.5"
              >
                <span>A/अ</span>
                <span>{t('changeLanguage')}</span>
              </button>

              {showPhotoMenu && (
                <div className="absolute left-4 top-16 w-60 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2 shadow-2xl space-y-1 z-30">
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    Choose Picture from Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    Take Photo with Camera
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={async () => {
                        setAvatarUrl('');
                        setShowPhotoMenu(false);
                        await persistProfilePayload('');
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      Delete Photo
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden text-sm font-bold">
              <button
                type="button"
                onClick={() => {
                  setShowRegisterWorkCard(true);
                  pushNavOverlay('registerWorkCard');
                }}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-blue-50/70 dark:hover:bg-slate-800/60"
              >
                <span className="text-blue-600 dark:text-sky-400 font-extrabold">
                  {t('joinMyOfizo')}
                </span>
                <span className="text-blue-600 dark:text-sky-400">&gt;</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMenuModal('settings');
                  pushNavOverlay('menuModal', 'settings');
                }}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <span>{t('settings')}</span>
                <span className="text-slate-400">&gt;</span>
              </button>

              <button
                type="button"
                onClick={openPrivacySecurityModal}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <span>{t('privacySecurity')}</span>
                <span className="text-slate-400">&gt;</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMenuModal('refer');
                  pushNavOverlay('menuModal', 'refer');
                }}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <span>{t('refer')}</span>
                <span className="text-slate-400">&gt;</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveMenuModal('about');
                  pushNavOverlay('menuModal', 'about');
                }}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <span>{t('aboutUs')}</span>
                <span className="text-slate-400">&gt;</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  setShowProfileScreen(false);
                  await supabase.auth.signOut();
                }}
                className="w-full flex items-center justify-between px-4 py-4 text-left text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <span>{t('logout')}</span>
                <span>&gt;</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => dismissTopNav('profile')}
              className="w-full py-3 rounded-2xl bg-[#EEF2F6] dark:bg-slate-800 text-xs font-extrabold"
            >
              ← Back to {t('home')}
            </button>
          </div>
        ) : profileSubView === 'rating' ? (
          <div className="relative z-10 max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setProfileSubView('hub')}
                className="text-xs font-extrabold text-blue-600 dark:text-sky-400"
              >
                ← Back
              </button>
              <h3 className="font-black text-base">{t('myRating')}</h3>
              <span className="w-10" />
            </div>

            <div className="p-5 rounded-2xl bg-[#F6F8FB] dark:bg-slate-800/70 text-center space-y-1">
              <p className="text-4xl font-black text-amber-500">★ {currentRating}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Average rating from completed work & hirers
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#F6F8FB] dark:bg-slate-800/60 space-y-1">
                <p className="font-black text-slate-900 dark:text-white">How Your Rating Is Calculated</p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Your rating reflects the average star feedback received after completed gigs and job orders, factoring in punctuality, quality of work/clarity of instructions, and smooth completion.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F6F8FB] dark:bg-slate-800/60 space-y-1">
                <p className="font-black text-slate-900 dark:text-white">Why It Matters</p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  A higher rating builds trust with nearby hirers and workers, boosts your visibility in local searches, and helps you get accepted or hired faster.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F6F8FB] dark:bg-slate-800/60 space-y-1">
                <p className="font-black text-slate-900 dark:text-white">How to Improve Your Rating</p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Arrive on time at the work location, confirm gig details and duration upfront, communicate clearly in chat, finish tasks reliably, and avoid last-minute cancellations.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-10 max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    syncProfileFormState(profile, session.user);
                    setIsEditingDetails(false);
                    setHasProfileChanges(false);
                    setProfileSubView('hub');
                  }}
                  className="text-lg font-black"
                  aria-label="Back to Profile"
                >
                  ←
                </button>
                <h2 className="text-lg font-black">Profile Details</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveMenuModal('about');
                  pushNavOverlay('menuModal', 'about');
                }}
                className="px-3 py-1.5 rounded-full border border-slate-300 dark:border-slate-700 text-xs font-bold"
              >
                Help
              </button>
            </div>

            {!isEditingDetails ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                <div className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Name</p>
                    <p className="font-bold">{profile?.full_name || fullName}</p>
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Phone Number</p>
                    <p className="font-bold">
                      {formatDisplayPhone(
                        profile?.phone || normalizePhoneWithCode(countryCode, profilePhone)
                      )}
                    </p>
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Email</p>
                    {profile?.email || profileEmail ? (
                      <p className="font-bold">{profile?.email || profileEmail}</p>
                    ) : (
                      <p className="text-xs font-bold text-rose-600">Required</p>
                    )}
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Gender</p>
                    <p className="font-bold">{profile?.gender || gender || 'Not set'}</p>
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Date of Birth</p>
                    {profile?.date_of_birth || dateOfBirth ? (
                      <p className="font-bold">{profile?.date_of_birth || dateOfBirth}</p>
                    ) : (
                      <p className="text-xs font-bold text-rose-600">Required</p>
                    )}
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Member Since</p>
                    <p className="font-bold">{memberSinceText}</p>
                  </div>
                </div>

                <div className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Emergency Contact</p>
                    {profile?.emergency_contact || emergencyContact ? (
                      <p className="font-bold">
                        {formatDisplayPhone(profile?.emergency_contact || emergencyContact)}
                      </p>
                    ) : (
                      <p className="text-xs font-bold text-rose-600">Required</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingDetails(true);
                      setHasProfileChanges(false);
                    }}
                    className="text-xs font-extrabold text-blue-600 dark:text-sky-400"
                  >
                    Add
                  </button>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingDetails(true);
                      setHasProfileChanges(false);
                    }}
                    className={`w-full py-3.5 rounded-2xl font-extrabold text-sm ${activeThemeAccentBtnClass}`}
                  >
                    Edit
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setHasProfileChanges(true);
                    }}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Phone Number</label>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => {
                        setCountryCode(e.target.value);
                        setHasProfileChanges(true);
                      }}
                      aria-label="Country Code"
                      className="max-w-[140px] px-2.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-extrabold"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.dial}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => {
                        setProfilePhone(e.target.value);
                        setHasProfileChanges(true);
                      }}
                      required
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Email</label>
                  <input
                    type="email"
                    value={profileEmail}
                    onChange={(e) => {
                      setProfileEmail(e.target.value);
                      setHasProfileChanges(true);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => {
                      setGender(e.target.value);
                      setHasProfileChanges(true);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => {
                      setDateOfBirth(e.target.value);
                      setHasProfileChanges(true);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Emergency Contact</label>
                  <input
                    type="tel"
                    value={emergencyContact}
                    onChange={(e) => {
                      setEmergencyContact(e.target.value);
                      setHasProfileChanges(true);
                    }}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Payment UPI QR</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => qrInputRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                    >
                      Upload QR Image
                    </button>
                    {upiQrUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setUpiQrUrl('');
                          setHasProfileChanges(true);
                        }}
                        className="text-xs font-bold text-rose-600"
                      >
                        Remove QR
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  {hasProfileChanges && (
                    <button
                      type="submit"
                      className={`flex-1 py-3 rounded-xl font-extrabold text-xs ${activeThemeAccentBtnClass}`}
                    >
                      Save
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      syncProfileFormState(profile, session.user);
                      setIsEditingDetails(false);
                      setHasProfileChanges(false);
                    }}
                    className="px-4 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {showRegisterWorkCard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-black text-base">{t('registerWorkCard')}</h3>
                <button
                  type="button"
                  onClick={() => dismissTopNav('registerWorkCard')}
                  className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                >
                  {t('close')}
                </button>
              </div>
              <RegisterProviderForm
                onSuccess={() => {
                  setProviderRefreshKey((prev) => prev + 1);
                  dismissTopNav('registerWorkCard');
                }}
              />
            </div>
          </div>
        )}

        {renderPrivacySecurityModal()}
        {renderSecuritySetupModal()}
        {renderThemePickerModal()}

        <MenuModal
          activeModal={activeMenuModal}
          onClose={() => dismissTopNav('menuModal')}
          profile={profile}
          onUpdateProfile={handleUpdateProfileField}
          activeLanguage={appLanguage}
          onChangeLanguage={handleSelectLanguage}
        />
        {renderLanguageModal()}
      </div>
    );
  }

  // Dedicated "You" tab view with Profile, My Rating, and Theme
  if ((activeBottomTab as BottomTab) === 'you') {
    return (
      <div className={`min-h-screen ${activeThemeShellBgClass} text-slate-900 dark:text-white pb-24 p-5 relative`}>
        {selectedTheme === 'theme1_workflow' && <WorkFlowWatermarkLayer />}
        {showPermissions && <PermissionsModal onComplete={() => setShowPermissions(false)} />}

        <div className="relative z-10 max-w-md mx-auto space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                syncProfileFormState(profile, session.user);
                setIsEditingDetails(false);
                setHasProfileChanges(false);
                setProfileSubView('details');
                setShowProfileScreen(true);
                pushNavOverlay('profile', 'details');
              }}
              className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-[#F2F5F9] dark:bg-slate-800 border border-blue-500/30 flex items-center justify-center text-slate-700 dark:text-slate-200 font-black text-base overflow-hidden shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={fullName || 'Profile'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{(fullName || profile?.full_name || 'U')[0]?.toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <p className="font-extrabold text-sm">{profile?.full_name || fullName || 'Profile'}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDisplayPhone(
                      profile?.phone || normalizePhoneWithCode(countryCode, profilePhone)
                    )}
                  </p>
                </div>
              </div>
              <span className="text-slate-400 font-bold text-base">&gt;</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setProfileSubView('rating');
                setShowProfileScreen(true);
                pushNavOverlay('profile', 'rating');
              }}
              className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
            >
              <div className="flex items-center gap-3.5">
                <span className="text-amber-400 text-lg leading-none">★</span>
                <span className="font-extrabold text-sm">
                  {currentRating} {t('myRating')}
                </span>
              </div>
              <span className="text-slate-400 font-bold text-base">&gt;</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowThemePickerModal(true);
                pushNavOverlay('themePickerModal');
              }}
              className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
            >
              <div className="flex items-center gap-3.5">
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-600 via-emerald-500 to-amber-500 inline-block shrink-0" />
                <div>
                  <p className="font-extrabold text-sm">{t('theme')}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {THEME_OPTIONS.find((th) => th.id === selectedTheme)?.name || 'Default Theme'}
                  </p>
                </div>
              </div>
              <span className="text-slate-400 font-bold text-base">&gt;</span>
            </button>
          </div>
        </div>

              <nav
        aria-label="Bottom Navigation"
        className="fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 px-2 py-1.5 shadow-lg"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-5 gap-1 items-end">
          <button
            type="button"
            onClick={() => setActiveBottomTab('home')}
            className={`py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              (activeBottomTab as BottomTab) === 'home'
                ? `${activeThemeAccentBtnClass}`
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
            }`}
          >
            <span>{t('home')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveBottomTab('your-jobs')}
            className={`py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              (activeBottomTab as BottomTab) === 'your-jobs'
                ? `${activeThemeAccentBtnClass}`
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
            }`}
          >
            <span>{t('yourJobs')}</span>
          </button>

          {/* Raised Center Mode Switch */}
          <div className="flex flex-col items-center justify-center -mt-6">
            <button
              type="button"
              onClick={handleToggleAppMode}
              title="Tap to switch between Job Post and Job Find"
              className={`w-12 h-12 rounded-2xl overflow-hidden shadow-lg ring-4 ring-[#F6F8FB] dark:ring-slate-950 hover:scale-105 active:scale-95 transition ${activeThemeAccentBtnClass}`}
            >
              <img
                src="/MyOfizo-logo.png"
                alt="Switch Mode"
                className="w-full h-full object-cover"
              />
            </button>
            <span className="mt-0.5 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              {activeMode === 'post' ? t('jobPost') : t('jobFind')}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              markMessagesAsSeen();
              setActiveBottomTab('connect');
            }}
            className={`relative py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              (activeBottomTab as BottomTab) === 'connect'
                ? `${activeThemeAccentBtnClass}`
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
            }`}
          >
            <span className="relative">
              {t('connect')}
              {unreadMessagesCount > 0 && (
                <span className="ml-1 inline-flex min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-black items-center justify-center tabular-nums">
                  {unreadMessagesCount}
                </span>
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveBottomTab('you')}
            className={`py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              (activeBottomTab as BottomTab) === 'you'
                ? `${activeThemeAccentBtnClass}`
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
            }`}
          >
            <span>{t('you')}</span>
          </button>
        </div>
      </nav>

        {showRegisterWorkCard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-black text-base">{t('joinMyOfizo')}</h3>
                <button
                  type="button"
                  onClick={() => dismissTopNav('registerWorkCard')}
                  className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                >
                  {t('close')}
                </button>
              </div>
              <RegisterProviderForm
                onSuccess={() => {
                  setProviderRefreshKey((prev) => prev + 1);
                  dismissTopNav('registerWorkCard');
                }}
              />
            </div>
          </div>
        )}
        {renderPrivacySecurityModal()}
        {renderSecuritySetupModal()}
        {renderThemePickerModal()}
        <MenuModal
          activeModal={activeMenuModal}
          onClose={() => dismissTopNav('menuModal')}
          profile={profile}
          onUpdateProfile={handleUpdateProfileField}
          activeLanguage={appLanguage}
          onChangeLanguage={handleSelectLanguage}
        />
        {renderLanguageModal()}
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${activeThemeShellBgClass} text-slate-900 dark:text-white pb-24 relative`}>
      {selectedTheme === 'theme1_workflow' && <WorkFlowWatermarkLayer />}
      {showPermissions && <PermissionsModal onComplete={() => setShowPermissions(false)} />}

      <header className="sticky top-0 z-30 bg-[#F6F8FB]/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200/70 dark:border-slate-800 px-4 pt-3 pb-2.5 shadow-2xs">
        <div className="max-w-2xl mx-auto space-y-2">
          <div className="flex justify-center">
            <h1 className="text-xl font-black tracking-tight bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500 bg-clip-text text-transparent">
              {t('appName')}
            </h1>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              onClick={openProfileHub}
              aria-label="Open Profile Menu"
              className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center text-base font-black transition"
            >
              ☰
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedNotification(null);
                setShowNotificationsModal(true);
                pushNavOverlay('notifications');
                markNotificationsSeen(notificationsList.map((n) => n.id));
              }}
              aria-label="Notifications"
              className="relative w-10 h-10 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center text-base transition"
            >
              <span>🔔</span>
              {unseenNotificationsCount > 0 && (
                <span
                  className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black flex items-center justify-center ${activeThemeAccentBtnClass}`}
                >
                  {unseenNotificationsCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {modeBannerText && (
          <div className="max-w-2xl mx-auto mt-2 text-center text-xs font-extrabold text-blue-700 dark:text-sky-300 bg-blue-50 dark:bg-sky-950/50 border border-blue-200 dark:border-sky-500/30 rounded-xl py-1">
            {modeBannerText}
          </div>
        )}
      </header>

      <main className="relative z-10 max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {(activeBottomTab as BottomTab) === 'home' && activeMode === 'post' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setShowPostForm((prev) => {
                  const next = !prev;
                  if (next) pushNavOverlay('postForm');
                  return next;
                });
              }}
              className={`w-full py-4 rounded-2xl font-black text-sm shadow-sm ${activeThemeAccentBtnClass}`}
            >
              {showPostForm ? t('closePostForm') : t('postNewJob')}
            </button>

            <div className="bg-white/95 dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="post-search-input" className="text-xs font-extrabold">
                  {t('search')}
                </label>
                {postSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setPostSearchQuery('')}
                    className="text-[11px] font-bold text-blue-600 dark:text-sky-400 hover:underline"
                  >
                    {t('clear')}
                  </button>
                )}
              </div>
              <input
                id="post-search-input"
                type="text"
                value={postSearchQuery}
                onChange={(e) => setPostSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') recordRecentRoleSearch(postSearchQuery);
                }}
                placeholder={t('searchRoleAreaPlaceholder')}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F6F8FB] dark:bg-slate-950 text-sm outline-none focus:border-blue-600 dark:focus:border-sky-400"
              />

              {recentRoleSearches.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {t('recentSearches')}
                    </span>
                    <button
                      type="button"
                      onClick={clearRecentRoleSearches}
                      className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      {t('clear')}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {recentRoleSearches.map((term) => {
                      const isSelected = postSearchQuery.toLowerCase() === term.toLowerCase();
                      return (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setPostSearchQuery(isSelected ? '' : term)}
                          className={`rounded-2xl p-2.5 text-left transition ${
                            isSelected
                              ? `${activeThemeAccentBtnClass}`
                              : 'bg-[#F2F5F9] dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 hover:bg-slate-200/70'
                          }`}
                        >
                          <div className="w-7 h-7 rounded-xl bg-white/85 dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-black flex items-center justify-center mb-1.5">
                            {term[0]?.toUpperCase()}
                          </div>
                          <p className="text-xs font-extrabold truncate">{term}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {postSearchQuery.trim() && (
                <div className="pt-2">
                  <ProviderSuggestions
                    refreshKey={providerRefreshKey}
                    initialQuery={postSearchQuery.trim()}
                    searchQuery={postSearchQuery.trim()}
                    currentUserId={session?.user?.id}
                    onJobRequestCreated={() => {
                      recordRecentRoleSearch(postSearchQuery);
                      setProviderRefreshKey((k) => k + 1);
                      if (session?.user?.id) loadEverything(session.user.id, session.user);
                    }}
                    onOpenChatWithProvider={(provider) => {
                      markMessagesAsSeen(String(provider.id));
                      setSelectedChatUser({
                        id: String(provider.id),
                        full_name: provider.full_name,
                        phone: provider.phone,
                      });
                      setShowMessagesModal(true);
                      pushNavOverlay('messages', String(provider.id));
                    }}
                  />
                </div>
              )}
            </div>

            {showPostForm && (
              <form
                onSubmit={handleCreateJob}
                className="relative overflow-hidden bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/70 dark:border-slate-800 space-y-3"
              >
                {selectedTheme === 'theme1_workflow' && <WorkFlowWatermarkLayer />}

                <div className="relative z-10 space-y-3">
                  <h3 className="font-extrabold text-base">Post Your Gig</h3>

                  <div className="relative">
                    <label htmlFor="gig-type-combobox" className="block text-xs font-bold mb-1">
                      Job / Help Type (Select from suggestions or type any role)
                    </label>
                    <input
                      id="gig-type-combobox"
                      type="text"
                      required
                      autoComplete="off"
                      placeholder="Type or tap to pick job/help type (e.g., Electrician, Helper, Driver...)"
                      value={jobTypeInput}
                      onFocus={() => setShowJobTypeSuggestions(true)}
                      onBlur={() => {
                        window.setTimeout(() => setShowJobTypeSuggestions(false), 180);
                      }}
                      onChange={(e) => {
                        setJobTypeInput(e.target.value);
                        setShowJobTypeSuggestions(true);
                      }}
                      className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-sm outline-none focus:border-blue-600 dark:focus:border-sky-400"
                    />

                    {showJobTypeSuggestions && filteredJobTypeSuggestions.length > 0 && (
                      <div className="mt-1.5 max-h-48 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-lg divide-y divide-slate-100 dark:divide-slate-700/70 z-20">
                        {filteredJobTypeSuggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setJobTypeInput(suggestion);
                              setShowJobTypeSuggestions(false);
                            }}
                            className="w-full px-3.5 py-2 text-left text-xs font-bold hover:bg-blue-50 dark:hover:bg-slate-700 transition flex items-center justify-between"
                          >
                            <span>{suggestion}</span>
                            <span className="text-[10px] text-slate-400">Select</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">Number of People</label>
                      <input
                        type="number"
                        min={1}
                        value={peopleNeeded}
                        onChange={(e) => setPeopleNeeded(Number(e.target.value))}
                        required
                        className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Pay Per Person (₹)</label>
                      <input
                        type="number"
                        min={50}
                        value={payPerPerson}
                        onChange={(e) => setPayPerPerson(e.target.value)}
                        required
                        className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-bold mb-1">Date of Work</label>
                      <input
                        type="date"
                        value={workDate}
                        onChange={(e) => setWorkDate(e.target.value)}
                        required
                        className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Time of Work</label>
                      <input
                        type="time"
                        value={workTime}
                        onChange={(e) => setWorkTime(e.target.value)}
                        required
                        className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Duration of Work (Hrs)</label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={durationHours}
                        onChange={(e) => setDurationHours(e.target.value)}
                        required
                        className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 text-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-bold">Location / Landmark</label>
                      <button
                        type="button"
                        onClick={() => triggerLocationLookup('post')}
                        disabled={isDetectingPostLocation}
                        className="px-3 py-1 rounded-xl bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300 text-xs font-extrabold"
                      >
                        {isDetectingPostLocation ? t('gettingLocation') : t('useCurrentLocation')}
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Area, road, landmark, or use current GPS..."
                      value={locationName}
                      onChange={(e) => setLocationName(e.target.value)}
                      required
                      className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">Job Description</label>
                    <textarea
                      rows={3}
                      placeholder="Describe tasks, tools needed, reporting instructions..."
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      required
                      className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    className={`w-full py-3.5 rounded-2xl font-extrabold text-sm ${activeThemeAccentBtnClass}`}
                  >
                    Publish Gig Now
                  </button>
                </div>
              </form>
            )}

            <section className="bg-white/95 dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-2.5">
              <h3 className="text-sm font-extrabold">{t('suggestions')}</h3>
              {completedMyJobsPeople.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('suggestionsEmpty')}
                </p>
              ) : (
                completedMyJobsPeople.map((person) => {
                  const isConnected = connectedIds.has(String(person.id));
                  return (
                    <div
                      key={person.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950"
                    >
                      <div>
                        <p className="text-xs font-extrabold">{person.full_name || 'Member'}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatDisplayPhone(person.phone)}
                        </p>
                      </div>
                      {isConnected ? (
                        <span className="text-xs font-bold text-emerald-600">Connected</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConnect(person.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${activeThemeAccentBtnClass}`}
                        >
                          + {t('connect')}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </section>
          </div>
        )}

        {(activeBottomTab as BottomTab) === 'home' && activeMode === 'find' && (
          <div className="space-y-4">
            <WorkerJobRequestsPanel
              currentUserId={session?.user?.id}
              refreshKey={providerRefreshKey}
              lang={appLanguage}
              onUpdated={() => {
                setProviderRefreshKey((k) => k + 1);
                if (session?.user?.id) loadEverything(session.user.id, session.user);
              }}
              onOpenChat={(targetUser, prefill) => {
                markMessagesAsSeen(String(targetUser.id));
                setSelectedChatUser(targetUser);
                if (prefill) setChatText(prefill);
                setShowMessagesModal(true);
                pushNavOverlay('messages', String(targetUser.id));
              }}
            />

            <section className="bg-white/95 dark:bg-slate-900 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs p-4 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowWorkerScheduled((prev) => !prev)}
                className="w-full py-2.5 px-3 rounded-2xl bg-[#F2F5F9] dark:bg-slate-800 text-xs font-black flex items-center justify-between"
              >
                <span>
                  {t('activeJobsSchedule')} ({scheduledWorkerApps.length})
                </span>
                <span>{showWorkerScheduled ? t('closePanel') : t('openPanel')}</span>
              </button>

              {showWorkerScheduled && (
                <div className="space-y-2 pt-1">
                  {scheduledWorkerApps.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">{t('noScheduledJobs')}</p>
                  ) : (
                    scheduledWorkerApps.map((app) => (
                      <div
                        key={app.id}
                        onClick={() => {
                          setSelectedAppliedApp(app);
                          pushNavOverlay('appliedApp', String(app.id));
                        }}
                        className="p-3.5 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 cursor-pointer hover:ring-1 hover:ring-blue-500 transition"
                      >
                        <div className="flex items-center justify-between">
                          <p className="font-extrabold text-sm">{app.jobs?.job_type || 'Job'}</p>
                          <p className="font-black text-xs text-emerald-600">
                            ₹{app.jobs?.pay_per_person || 0}
                          </p>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {app.jobs?.work_date || 'Date TBD'} • {app.jobs?.work_time || ''} •{' '}
                          {app.jobs?.location_name || 'Nearby'}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>

            <section className="bg-white/95 dark:bg-slate-900 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-black">{t('availableJobs')}</h2>
                  {currentAreaLabel && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {currentAreaLabel}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => triggerLocationLookup('find')}
                  disabled={isRefreshingLocation}
                  className="px-3 py-1.5 rounded-xl bg-[#F2F5F9] dark:bg-slate-800 hover:bg-slate-200/70 text-xs font-extrabold whitespace-nowrap shrink-0 transition"
                >
                  {isRefreshingLocation ? t('refreshingLocation') : t('refreshLocation')}
                </button>
              </div>

              <div className="flex justify-end">
                <label className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                  <span>{t('sort')}</span>
                  <select
                    value={findSortBy}
                    onChange={(e) => setFindSortBy(e.target.value as any)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F6F8FB] dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bold outline-none"
                  >
                    <option value="distance">{t('sortDistance')}</option>
                    <option value="date">{t('sortDate')}</option>
                    <option value="pay_high">{t('sortPayHigh')}</option>
                    <option value="pay_low">{t('sortPayLow')}</option>
                  </select>
                </label>
              </div>

              {sortedAvailableJobs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">{t('noAvailableJobs')}</p>
              ) : (
                <div className="space-y-2.5">
                  {sortedAvailableJobs.map((job: any) => (
                    <div
                      key={job.id}
                      onClick={() => {
                        setSelectedAvailableJob(job);
                        pushNavOverlay('availableJob', String(job.id));
                      }}
                      className="p-3.5 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 cursor-pointer hover:ring-1 hover:ring-blue-500 transition space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-extrabold text-sm">
                            {job.profiles?.full_name || 'Hirer'} • {job.job_type}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {job.computed_distance_km} km away • {job.work_date || 'Date TBD'}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 font-black text-xs shrink-0">
                          ₹{job.pay_per_person || 0}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {job.description || 'No description'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {(activeBottomTab as BottomTab) === 'your-jobs' && (
          <div className="space-y-4">
            <div className="bg-white/95 dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-2.5">
              <label htmlFor="your-jobs-search" className="block text-xs font-extrabold">
                {t('searchJobsLabel')}
              </label>
              <input
                id="your-jobs-search"
                type="text"
                value={yourJobsSearch}
                onChange={(e) => setYourJobsSearch(e.target.value)}
                placeholder={t('searchJobsPlaceholder')}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F6F8FB] dark:bg-slate-950 text-sm outline-none"
              />

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-extrabold">{t('sort')}</span>
                <select
                  value={yourJobsSort}
                  onChange={(e) => setYourJobsSort(e.target.value as any)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F6F8FB] dark:bg-slate-800 px-3 py-1.5 text-xs font-bold"
                >
                  <option value="date_wise">{t('sortDateWise')}</option>
                  <option value="completed_only">{t('sortCompleted')}</option>
                  <option value="cancelled_by_you">{t('sortCancelledByYou')}</option>
                  <option value="auto_cancelled">{t('sortAutoCancelled')}</option>
                </select>
              </div>
            </div>

            <section className="bg-white/95 dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-2.5">
              <h3 className="text-sm font-black">{t('activeJobs')}</h3>
              {yourJobsSplit.activeJobs.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">{t('noMatchingActiveJobs')}</p>
              ) : (
                yourJobsSplit.activeJobs.map((job: any) => (
                  <div
                    key={job.id}
                    onClick={() => {
                      setSelectedPostedJob(job);
                      setEditJobDate(job.work_date || '');
                      setEditJobTime(job.work_time || '09:00');
                      setEditJobPay(String(job.pay_per_person || 0));
                      setEditJobPeople(String(job.people_needed || 1));
                      setEditJobDesc(job.description || '');
                      pushNavOverlay('postedJob', String(job.id));
                    }}
                    className="p-3.5 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 cursor-pointer hover:ring-1 hover:ring-blue-500 transition space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-extrabold text-sm">{job.job_type}</p>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-100 text-blue-800">
                        {job.display_status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {job.work_date || 'Date TBD'} • {job.work_time || ''}
                      </span>
                      <span className="font-extrabold text-emerald-600">
                        ₹{job.pay_per_person || 0}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="bg-white/95 dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black">{t('history')}</h3>
                <select
                  value={historySort}
                  onChange={(e) => setHistorySort(e.target.value as any)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F6F8FB] dark:bg-slate-800 px-2.5 py-1 text-xs font-bold"
                >
                  <option value="date">
                    {t('sort')} {t('sortDate')}
                  </option>
                  <option value="completed">{t('sortCompleted')}</option>
                  <option value="cancelled">{t('sortCancelled')}</option>
                </select>
              </div>

              {yourJobsSplit.historyJobs.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">{t('noHistoryJobs')}</p>
              ) : (
                yourJobsSplit.historyJobs.map((item: any) => (
                  <div
                    key={`${item.id}-${item.display_status}`}
                    onClick={() => {
                      setSelectedHistoryItem(item);
                      pushNavOverlay('historyItem', `${item.id}-${item.display_status}`);
                    }}
                    className="p-3.5 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 cursor-pointer hover:ring-1 hover:ring-blue-500 transition flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="font-extrabold text-sm truncate">{item.job_type}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.work_date || 'Date TBD'}
                      </p>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                          item.display_status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {item.display_status}
                      </span>
                      <p className="text-sm font-black text-slate-900 dark:text-white">
                        ₹{item.paid_amount ?? item.pay_per_person ?? 0}{' '}
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          • {item.counterparty_name || 'Member'}
                        </span>
                      </p>
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        )}

        {(activeBottomTab as BottomTab) === 'connect' && (
          <div className="space-y-4">
            <div className="bg-white/95 dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-3">
              <div>
                <p className="text-base font-black">
                  @
                  {profile?.username ||
                    (profile?.full_name || 'user').toLowerCase().replace(/\s+/g, '_')}
                </p>
              </div>

              <div>
                <input
                  id="connect-search"
                  type="text"
                  aria-label={t('searchPeopleLabel')}
                  value={connectSearchQuery}
                  onChange={(e) => setConnectSearchQuery(e.target.value)}
                  placeholder={t('searchPeoplePlaceholder')}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F6F8FB] dark:bg-slate-950 text-sm outline-none"
                />
              </div>

              {connectSearchQuery.trim() && (
                <div className="space-y-2 pt-1">
                  {people
                    .filter((p) => {
                      if (!session?.user?.id || String(p.id) === String(session.user.id)) return false;
                      const q = connectSearchQuery.trim().toLowerCase();
                      const uname =
                        p.username || (p.full_name || '').toLowerCase().replace(/\s+/g, '_');
                      return (
                        (p.full_name || '').toLowerCase().includes(q) ||
                        uname.toLowerCase().includes(q) ||
                        (p.phone || '').toLowerCase().includes(q)
                      );
                    })
                    .map((person) => {
                      const isConnected = connectedIds.has(String(person.id));
                      return (
                        <div
                          key={person.id}
                          className="flex items-center justify-between p-3 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950"
                        >
                          <div>
                            <p className="text-xs font-extrabold">{person.full_name || 'User'}</p>
                            <p className="text-[11px] text-slate-500">
                              {formatDisplayPhone(person.phone)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                markMessagesAsSeen(String(person.id));
                                setSelectedChatUser(person);
                                setShowMessagesModal(true);
                                pushNavOverlay('messages', String(person.id));
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-[#EEF2F6] dark:bg-slate-800 text-xs font-bold"
                            >
                              {t('messages')}
                            </button>
                            {isConnected ? (
                              <span className="text-xs font-bold text-emerald-600">Connected</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleConnect(person.id)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${activeThemeAccentBtnClass}`}
                              >
                                + {t('connect')}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {(() => {
              const currentUserId = session?.user?.id ? String(session.user.id) : '';
              const partnersMap = new Map<
                string,
                { partner: any; lastTime: number; unread: number }
              >();
              const seenSet = new Set(seenMessageIds);

              messages.forEach((m: any) => {
                const otherId =
                  String(m.sender_id) === currentUserId
                    ? String(m.receiver_id)
                    : String(m.sender_id);
                if (!otherId || otherId === currentUserId) return;
                const found = people.find((p) => String(p.id) === otherId);
                const partnerObj = found || {
                  id: otherId,
                  full_name: `User (${otherId.slice(0, 6)})`,
                };
                const ts = m.created_at ? new Date(m.created_at).getTime() : 0;
                const isIncomingUnread =
                  String(m.receiver_id) === currentUserId && !seenSet.has(String(m.id));

                const existing = partnersMap.get(otherId);
                if (!existing) {
                  partnersMap.set(otherId, {
                    partner: partnerObj,
                    lastTime: ts,
                    unread: isIncomingUnread ? 1 : 0,
                  });
                } else {
                  if (ts > existing.lastTime) existing.lastTime = ts;
                  if (isIncomingUnread) existing.unread += 1;
                }
              });

              people
                .filter(
                  (p) =>
                    String(p.id) !== currentUserId &&
                    connectedIds.has(String(p.id)) &&
                    p.allow_messages !== false
                )
                .forEach((p) => {
                  const key = String(p.id);
                  if (!partnersMap.has(key)) {
                    partnersMap.set(key, { partner: p, lastTime: 0, unread: 0 });
                  }
                });

              const sortedEntries = Array.from(partnersMap.values()).sort(
                (a, b) => b.lastTime - a.lastTime
              );
              const topThree = sortedEntries.slice(0, 3);
              const extraCount = Math.max(0, sortedEntries.length - 3);

              return (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    markMessagesAsSeen();
                    setShowMessagesModal(true);
                    pushNavOverlay('messages', 'all');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      markMessagesAsSeen();
                      setShowMessagesModal(true);
                      pushNavOverlay('messages', 'all');
                    }
                  }}
                  className="bg-white/95 dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-3 cursor-pointer hover:border-blue-400 dark:hover:border-sky-500/60 transition"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-black">{t('messageCentre')}</h3>
                      {unreadMessagesCount > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-black tabular-nums ${activeThemeAccentBtnClass}`}
                        >
                          {unreadMessagesCount}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-blue-600 dark:text-sky-400">
                      {extraCount > 0 ? `+${extraCount} more` : 'View all >'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {topThree.length === 0 ? (
                      <p className="text-xs text-slate-500">{t('noMessagesYet')}</p>
                    ) : (
                      topThree.map(({ partner: p, unread: userUnread }) => (
                        <button
                          key={String(p.id)}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            markMessagesAsSeen(String(p.id));
                            setSelectedChatUser(p);
                            setShowMessagesModal(true);
                            pushNavOverlay('messages', String(p.id));
                          }}
                          className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 text-left hover:ring-1 hover:ring-blue-500 transition"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold">{p.full_name}</span>
                            {userUnread > 0 && (
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums ${activeThemeAccentBtnClass}`}
                              >
                                {userUnread}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-blue-600 dark:text-sky-400 font-bold">
                            Chat &gt;
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="bg-white/95 dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-2.5">
              <h3 className="text-sm font-black">{t('suggestions')}</h3>
              {completedMyJobsPeople.length === 0 ? (
                <p className="text-xs text-slate-500">{t('suggestionsEmpty')}</p>
              ) : (
                completedMyJobsPeople.map((person) => {
                  const isConnected = connectedIds.has(String(person.id));
                  return (
                    <div
                      key={person.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950"
                    >
                      <div>
                        <p className="text-xs font-extrabold">{person.full_name || 'Member'}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatDisplayPhone(person.phone)}
                        </p>
                      </div>
                      {isConnected ? (
                        <span className="text-xs font-bold text-emerald-600">Connected</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConnect(person.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${activeThemeAccentBtnClass}`}
                        >
                          + {t('connect')}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </main>

            <nav
        aria-label="Bottom Navigation"
        className="fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 px-2 py-1.5 shadow-lg"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-5 gap-1 items-end">
          <button
            type="button"
            onClick={() => setActiveBottomTab('home')}
            className={`py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              (activeBottomTab as BottomTab) === 'home'
                ? `${activeThemeAccentBtnClass}`
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
            }`}
          >
            <span>{t('home')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveBottomTab('your-jobs')}
            className={`py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              (activeBottomTab as BottomTab) === 'your-jobs'
                ? `${activeThemeAccentBtnClass}`
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
            }`}
          >
            <span>{t('yourJobs')}</span>
          </button>

          {/* Raised Center Mode Switch */}
          <div className="flex flex-col items-center justify-center -mt-6">
            <button
              type="button"
              onClick={handleToggleAppMode}
              title="Tap to switch between Job Post and Job Find"
              className={`w-12 h-12 rounded-2xl overflow-hidden shadow-lg ring-4 ring-[#F6F8FB] dark:ring-slate-950 hover:scale-105 active:scale-95 transition ${activeThemeAccentBtnClass}`}
            >
              <img
                src="/MyOfizo-logo.png"
                alt="Switch Mode"
                className="w-full h-full object-cover"
              />
            </button>
            <span className="mt-0.5 text-[10px] font-extrabold text-slate-600 dark:text-slate-300 whitespace-nowrap">
              {activeMode === 'post' ? t('jobPost') : t('jobFind')}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              markMessagesAsSeen();
              setActiveBottomTab('connect');
            }}
            className={`relative py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              (activeBottomTab as BottomTab) === 'connect'
                ? `${activeThemeAccentBtnClass}`
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
            }`}
          >
            <span className="relative">
              {t('connect')}
              {unreadMessagesCount > 0 && (
                <span className="ml-1 inline-flex min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-black items-center justify-center tabular-nums">
                  {unreadMessagesCount}
                </span>
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveBottomTab('you')}
            className={`py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              (activeBottomTab as BottomTab) === 'you'
                ? `${activeThemeAccentBtnClass}`
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
            }`}
          >
            <span>{t('you')}</span>
          </button>
        </div>
      </nav>

      {showNotificationsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md max-h-[85vh] flex flex-col bg-white dark:bg-slate-900 rounded-3xl p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-black text-base">{t('notifications')}</h3>
              <button
                type="button"
                onClick={() => {
                  markNotificationsSeen(notificationsList.map((n) => n.id));
                  setSelectedNotification(null);
                  dismissTopNav('notifications');
                }}
                className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 flex-1">
              {notificationsList.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No notifications right now.</p>
              ) : (
                notificationsList.map((notif) => {
                  const isPicked = selectedNotification?.id === notif.id;
                  return (
                    <div key={notif.id} className="py-3 space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          markNotificationsSeen([notif.id]);
                          setSelectedNotification(isPicked ? null : notif);
                        }}
                        className="w-full text-left flex items-start justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                            {notif.title}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {notif.detail}
                          </p>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {notif.timestamp}
                        </span>
                      </button>

                      {isPicked && (
                        <div className="flex justify-end gap-2">
                          {notif.action && (
                            <button
                              type="button"
                              onClick={() => {
                                dismissTopNav('notifications');
                                notif.action?.();
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${activeThemeAccentBtnClass}`}
                            >
                              Open
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              markNotificationsSeen([notif.id]);
                              setDismissedNotificationIds((prev) => [...prev, notif.id]);
                              setSelectedNotification(null);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-extrabold"
                          >
                            Delete Notification
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {selectedPostedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
          <form
            onSubmit={handleUpdateJob}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg">{selectedPostedJob.job_type}</h3>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-100 text-blue-800">
                {selectedPostedJob.display_status || 'Active'}
              </span>
            </div>

            <p className="text-xs text-slate-500">
              Location: <strong>{selectedPostedJob.location_name || 'Nearby'}</strong> • Worker:{' '}
              <strong>{selectedPostedJob.worker_name || 'Pending'}</strong>
            </p>

            {buildGoogleMapsDirectionsUrl(selectedPostedJob) && (
              <a
                href={buildGoogleMapsDirectionsUrl(selectedPostedJob)!}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full py-2.5 rounded-xl bg-blue-600 text-white text-center text-xs font-extrabold"
              >
                {t('openInMaps')}
              </a>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold mb-1">Date of Work</label>
                <input
                  type="date"
                  value={editJobDate}
                  onChange={(e) => setEditJobDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Time of Work</label>
                <input
                  type="time"
                  value={editJobTime}
                  onChange={(e) => setEditJobTime(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Pay (₹)</label>
                <input
                  type="number"
                  value={editJobPay}
                  onChange={(e) => setEditJobPay(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">People Needed</label>
                <input
                  type="number"
                  min={1}
                  value={editJobPeople}
                  onChange={(e) => setEditJobPeople(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Description</label>
              <textarea
                rows={3}
                value={editJobDesc}
                onChange={(e) => setEditJobDesc(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="submit"
                className={`flex-1 py-2.5 rounded-xl font-extrabold text-xs ${activeThemeAccentBtnClass}`}
              >
                Save Edit
              </button>
              <button
                type="button"
                onClick={() => handleCancelPostedJob(selectedPostedJob.id)}
                className="px-3.5 py-2.5 rounded-xl bg-amber-600 text-white font-extrabold text-xs"
              >
                Cancel Job
              </button>
              <button
                type="button"
                onClick={() => handleDeleteJob(selectedPostedJob.id)}
                className="px-3.5 py-2.5 rounded-xl bg-rose-600 text-white font-extrabold text-xs"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => dismissTopNav('postedJob')}
                className="px-3.5 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedHistoryItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg">{selectedHistoryItem.job_type}</h3>
              <button
                type="button"
                onClick={() => dismissTopNav('historyItem')}
                className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>

            <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
              <p>
                <strong>Status:</strong> {selectedHistoryItem.display_status}
              </p>
              <p>
                <strong>Date of Work:</strong> {selectedHistoryItem.work_date || 'N/A'}
              </p>
              <p>
                <strong>Time of Work:</strong> {selectedHistoryItem.work_time || 'N/A'}
              </p>
              <p>
                <strong>Place:</strong> {selectedHistoryItem.location_name || 'N/A'}
              </p>
              <p>
                <strong>Hirer / Worker:</strong>{' '}
                {selectedHistoryItem.counterparty_name || selectedHistoryItem.worker_name || 'N/A'}
              </p>
              <p>
                <strong>Pay:</strong> ₹
                {selectedHistoryItem.paid_amount ?? selectedHistoryItem.pay_per_person ?? 0}
              </p>
              <p>
                <strong>Payment Mode:</strong> {selectedHistoryItem.payment_method || 'N/A'}
              </p>
              <p>
                <strong>Description:</strong> {selectedHistoryItem.description || 'N/A'}
              </p>
            </div>

            {buildGoogleMapsDirectionsUrl(selectedHistoryItem) && (
              <a
                href={buildGoogleMapsDirectionsUrl(selectedHistoryItem)!}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full py-2.5 rounded-xl bg-blue-600 text-white text-center text-xs font-extrabold"
              >
                {t('openInMaps')}
              </a>
            )}
          </div>
        </div>
      )}

      {selectedAvailableJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg">{selectedAvailableJob.job_type}</h3>
              <button
                type="button"
                onClick={() => dismissTopNav('availableJob')}
                className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>

            <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
              <p>
                <strong>Sender:</strong> {selectedAvailableJob.profiles?.full_name || 'Hirer'}
              </p>
              <p>
                <strong>Distance:</strong> {selectedAvailableJob.computed_distance_km} km from you
              </p>
              <p>
                <strong>Place:</strong> {selectedAvailableJob.location_name || 'Nearby Area'}
              </p>
              <p>
                <strong>Date & Time of Work:</strong> {selectedAvailableJob.work_date || 'N/A'} at{' '}
                {selectedAvailableJob.work_time || 'N/A'}
              </p>
              <p>
                <strong>Pay:</strong> ₹{selectedAvailableJob.pay_per_person || 0}
              </p>
              <p>
                <strong>People Needed:</strong> {selectedAvailableJob.people_needed || 1}
              </p>
              <p>
                <strong>Description:</strong> {selectedAvailableJob.description || 'No description'}
              </p>
            </div>

            {buildGoogleMapsDirectionsUrl(selectedAvailableJob) && (
              <a
                href={buildGoogleMapsDirectionsUrl(selectedAvailableJob)!}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-center text-xs font-extrabold transition"
              >
                {t('openInMaps')}
              </a>
            )}

            {selectedAvailableJob.hirer_id !== session.user.id && (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleApplyJob(selectedAvailableJob.id)}
                  className="py-3 rounded-xl bg-emerald-600 text-white font-extrabold text-xs"
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => dismissTopNav('availableJob')}
                  className="py-3 rounded-xl bg-rose-600 text-white font-extrabold text-xs"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedAppliedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 space-y-3">
            <h3 className="font-black text-lg">{selectedAppliedApp.jobs?.job_type}</h3>
            <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
              <p>
                <strong>Pay:</strong> ₹{selectedAppliedApp.jobs?.pay_per_person}
              </p>
              <p>
                <strong>Location:</strong> {selectedAppliedApp.jobs?.location_name}
              </p>
              <p>
                <strong>Number of People:</strong> {selectedAppliedApp.jobs?.people_needed}
              </p>
              <p>
                <strong>Date & Time of Work:</strong> {selectedAppliedApp.jobs?.work_date} at{' '}
                {selectedAppliedApp.jobs?.work_time}
              </p>
              <p>
                <strong>Hirer Name:</strong> {selectedAppliedApp.jobs?.profiles?.full_name}
              </p>
              <p>
                <strong>Hirer Contact:</strong>{' '}
                {formatDisplayPhone(selectedAppliedApp.jobs?.profiles?.phone)}
              </p>
            </div>

            {buildGoogleMapsDirectionsUrl(selectedAppliedApp.jobs) && (
              <a
                href={buildGoogleMapsDirectionsUrl(selectedAppliedApp.jobs)!}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-center text-xs font-extrabold transition"
              >
                {t('openInMaps')}
              </a>
            )}

            <div className="flex flex-wrap gap-2 pt-3">
              <button
                type="button"
                onClick={() => {
                  setCompletingApp(selectedAppliedApp);
                  setPaymentChoice(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold text-xs"
              >
                Job Completed
              </button>
              <button
                type="button"
                onClick={() => handleCancelApplication(selectedAppliedApp.id)}
                className="px-3.5 py-2.5 rounded-xl bg-rose-600 text-white font-extrabold text-xs"
              >
                Cancel Job
              </button>
              <button
                type="button"
                onClick={() => dismissTopNav('appliedApp')}
                className="px-3.5 py-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {completingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 space-y-4">
            <h3 className="font-black text-base">Select Payment Method</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentChoice('cash')}
                className={`p-3 rounded-2xl border text-xs font-extrabold ${
                  paymentChoice === 'cash'
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setPaymentChoice('online')}
                className={`p-3 rounded-2xl border text-xs font-extrabold ${
                  paymentChoice === 'online'
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                Online
              </button>
            </div>
            {paymentChoice === 'online' && (
              <div className="p-3 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 text-center space-y-2">
                {profile?.upi_qr_url ? (
                  <img
                    src={profile.upi_qr_url}
                    alt="UPI QR"
                    className="w-40 h-40 object-contain mx-auto rounded-xl"
                  />
                ) : (
                  <p className="text-xs text-slate-500">No UPI QR uploaded in your profile.</p>
                )}
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!paymentChoice}
                onClick={handleFinalizeCompletion}
                className="flex-1 py-3 rounded-xl bg-emerald-600 disabled:opacity-40 text-white font-extrabold text-xs"
              >
                Confirm Completion
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompletingApp(null);
                  setPaymentChoice(null);
                }}
                className="px-4 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {hirerPendingPaymentApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 space-y-4">
            <h3 className="font-black text-base">Confirm Payment & Rate Worker</h3>
            <p className="text-xs text-slate-500">
              Worker <strong>{hirerPendingPaymentApp.profiles?.full_name}</strong> marked{' '}
              <strong>{hirerPendingPaymentApp.jobs?.job_type}</strong> completed via{' '}
              <strong>{hirerPendingPaymentApp.payment_method}</strong>.
            </p>
            <div>
              <label className="block text-xs font-bold mb-1">Rating (1 to 5 Stars)</label>
              <select
                value={ratingValue}
                onChange={(e) => setRatingValue(Number(e.target.value))}
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value={5}>5 Stars - Excellent</option>
                <option value={4}>4 Stars - Good</option>
                <option value={3}>3 Stars - Average</option>
                <option value={2}>2 Stars - Below Average</option>
                <option value={1}>1 Star - Poor</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleHirerConfirmAndRate}
              className="w-full py-3 rounded-xl bg-emerald-600 text-white font-extrabold text-xs"
            >
              Confirm Payment Received
            </button>
          </div>
        </div>
      )}

      {showMessagesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl h-[82vh] bg-white dark:bg-slate-900 rounded-3xl p-5 flex flex-col space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-black text-base">{t('messageCentre')}</h3>
              <button
                type="button"
                onClick={() => dismissTopNav('messages')}
                className="px-3 py-1 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 flex-1 min-h-0">
              <div className="space-y-1.5 overflow-y-auto border-r border-slate-200 dark:border-slate-800 pr-2">
                {(() => {
                  const currentUserId = session?.user?.id ? String(session.user.id) : '';
                  const chatListMap = new Map<string, any>();

                  messages.forEach((m: any) => {
                    const otherId =
                      String(m.sender_id) === currentUserId
                        ? String(m.receiver_id)
                        : String(m.sender_id);
                    if (!otherId || otherId === currentUserId) return;
                    if (!chatListMap.has(otherId)) {
                      const found = people.find((p) => String(p.id) === otherId);
                      chatListMap.set(
                        otherId,
                        found || { id: otherId, full_name: `User (${otherId.slice(0, 6)})` }
                      );
                    }
                  });

                  people
                    .filter(
                      (p) =>
                        String(p.id) !== currentUserId &&
                        connectedIds.has(String(p.id)) &&
                        p.allow_messages !== false
                    )
                    .forEach((p) => {
                      const key = String(p.id);
                      if (!chatListMap.has(key)) chatListMap.set(key, p);
                    });

                  if (selectedChatUser?.id) {
                    const key = String(selectedChatUser.id);
                    if (!chatListMap.has(key)) chatListMap.set(key, selectedChatUser);
                  }

                  const list = Array.from(chatListMap.values());
                  if (list.length === 0) {
                    return <p className="text-xs text-slate-500">{t('noMessagesYet')}</p>;
                  }

                  return list.map((p) => (
                    <button
                      key={String(p.id)}
                      type="button"
                      onClick={() => {
                        markMessagesAsSeen(String(p.id));
                        setSelectedChatUser(p);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl text-xs font-bold ${
                        String(selectedChatUser?.id) === String(p.id)
                          ? `${activeThemeAccentBtnClass}`
                          : 'hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
                      }`}
                    >
                      {p.full_name}
                    </button>
                  ));
                })()}
              </div>

              <div className="md:col-span-2 flex flex-col justify-between min-h-0">
                {selectedChatUser ? (
                  <>
                    <div className="flex-1 overflow-y-auto space-y-2 p-2">
                      {messages
                        .filter(
                          (m) =>
                            (String(m.sender_id) === String(session.user.id) &&
                              String(m.receiver_id) === String(selectedChatUser.id)) ||
                            (String(m.sender_id) === String(selectedChatUser.id) &&
                              String(m.receiver_id) === String(session.user.id))
                        )
                        .map((m) => (
                          <div
                            key={m.id}
                            className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-xs ${
                              String(m.sender_id) === String(session.user.id)
                                ? `ml-auto ${activeThemeAccentBtnClass}`
                                : 'bg-[#F2F5F9] dark:bg-slate-800'
                            }`}
                          >
                            {m.body}
                          </div>
                        ))}
                    </div>
                    <form onSubmit={handleSendMessage} className="flex gap-2 pt-2">
                      <input
                        type="text"
                        value={chatText}
                        onChange={(e) => setChatText(e.target.value)}
                        placeholder={`Message ${selectedChatUser.full_name}...`}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                      />
                      <button
                        type="submit"
                        className={`px-4 py-2.5 rounded-xl font-extrabold text-xs ${activeThemeAccentBtnClass}`}
                      >
                        Send
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
                    Select a person to start chatting
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

            {/* Quick setup onboarding disabled — users register via Join MyOfizo */}
      {renderPrivacySecurityModal()}
      {renderSecuritySetupModal()}
      {renderThemePickerModal()}

      <MenuModal
        activeModal={activeMenuModal}
        onClose={() => dismissTopNav('menuModal')}
        profile={profile}
        onUpdateProfile={handleUpdateProfileField}
        activeLanguage={appLanguage}
        onChangeLanguage={handleSelectLanguage}
      />
      {renderLanguageModal()}
    </div>
  );
}