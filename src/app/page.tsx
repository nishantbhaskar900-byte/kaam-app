'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { MenuModal, PermissionsModal } from '@/components/KaamModals';
import RegisterProviderForm from '@/components/RegisterProviderform';
import ProviderSuggestions from '@/components/ProviderSuggestions';
import WorkerJobRequestsPanel from '@/components/WorkerJobRequestsPanel';
import FirstTimeOnboarding, { type SeekerJobCard } from '@/components/FirstTimeOnboarding';

const JOB_TYPES = [
  'Helper',
  'Driver',
  'Delivery Partner',
  'Electrician',
  'Plumber',
  'Loader / Packer',
  'Event Staff',
  'Cleaner',
  'Cook / Kitchen Helper',
  'Technician',
];

const MODE_STORAGE_KEY = 'kaam_app_mode_v2';
const SEEN_NOTIFS_STORAGE_KEY = 'kaam_seen_notification_ids_v1';
const LANG_STORAGE_KEY = 'kaam_app_language_v1';
const RECENT_SEARCH_STORAGE_KEY = 'kaam_recent_role_searches_v1';
const SEEN_MESSAGES_STORAGE_KEY = 'kaam_seen_message_ids_v1';
const ONBOARDING_DONE_KEY = 'needhub_onboarding_done_v1';
const SEEKER_CARD_KEY = 'needhub_seeker_job_card_v1';

export type AppLanguage = 'en' | 'hi' | 'gu' | 'mr' | 'ta' | 'te' | 'bn' | 'pa';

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

const TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  en: {
    appName: 'Kaam Connect',
    tagline: 'Daily Work • Instant Orders • Trusted Network',
    login: 'Log In',
    signup: 'Sign Up',
    phoneNumber: 'Phone Number',
    sendOtp: 'Send OTP',
    jobPost: 'Job Post',
    jobFind: 'Job Find',
    tapToSwitch: 'Tap to Switch',
    postNewJob: '+ Post New Job',
    closePostForm: 'Close Post New Job Form',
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
    myRating: 'My Rating',
  },
  hi: {
    appName: 'काम कनेक्ट',
    tagline: 'दैनिक काम • तुरंत ऑर्डर • भरोसेमंद नेटवर्क',
    login: 'लॉग इन',
    signup: 'साइन अप',
    phoneNumber: 'फ़ोन नंबर',
    sendOtp: 'OTP भेजें',
    jobPost: 'जॉब पोस्ट',
    jobFind: 'जॉब खोजें',
    tapToSwitch: 'बदलने के लिए टैप करें',
    postNewJob: '+ नई जॉब पोस्ट करें',
    closePostForm: 'जॉब फॉर्म बंद करें',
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
    myRating: 'मेरी रेटिंग',
  },
  gu: {
    appName: 'કામ કનેક્ટ',
    tagline: 'દૈનિક કામ • ત્વરિત ઓર્ડર • વિશ્વસનીય નેટવર્ક',
    login: 'લોગ ઇન',
    signup: 'સાઇન અપ',
    phoneNumber: 'ફોન નંબર',
    sendOtp: 'OTP મોકલો',
    jobPost: 'જોબ પોસ્ટ',
    jobFind: 'જોબ શોધો',
    tapToSwitch: 'બદલવા માટે ટેપ કરો',
    postNewJob: '+ નવી જોબ પોસ્ટ કરો',
    closePostForm: 'જોબ ફોર્મ બંધ કરો',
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
    myRating: 'મારું રેટિંગ',
  },
  mr: {
    appName: 'काम कनेक्ट',
    tagline: 'दैनंदिन काम • त्वरित ऑर्डर • विश्वासार्ह नेटवर्क',
    login: 'लॉग इन',
    signup: 'साइन अप',
    phoneNumber: 'फोन नंबर',
    sendOtp: 'OTP पाठवा',
    jobPost: 'जॉब पोस्ट',
    jobFind: 'जॉब शोधा',
    tapToSwitch: 'बदलण्यासाठी टॅप करा',
    postNewJob: '+ नवीन जॉब पोस्ट करा',
    closePostForm: 'जॉब फॉर्म बंद करा',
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
    myRating: 'माझे रेटिंग',
  },
  ta: {
    appName: 'காம் கனெக்ட்',
    tagline: 'தினசரி வேலை • உடனடி ஆர்டர் • நம்பகமான வலைப்பின்னல்',
    login: 'உள்நுழைக',
    signup: 'பதிவு செய்க',
    phoneNumber: 'தொலைபேசி எண்',
    sendOtp: 'OTP அனுப்பு',
    jobPost: 'வேலை பதிவு',
    jobFind: 'வேலை தேடு',
    tapToSwitch: 'மாற்ற தட்டவும்',
    postNewJob: '+ புதிய வேலையைப் பதிவு செய்க',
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
    myRating: 'எனது மதிப்பீடு',
  },
  te: {
    appName: 'కామ్ కనెక్ట్',
    tagline: 'రోజువారీ పని • తక్షణ ఆర్డర్ • నమ్మకమైన నెట్‌వర్క్',
    login: 'లాగిన్',
    signup: 'సైన్ అప్',
    phoneNumber: 'ఫోన్ నంబర్',
    sendOtp: 'OTP పంపండి',
    jobPost: 'జాబ్ పోస్ట్',
    jobFind: 'జాబ్ వెతకండి',
    tapToSwitch: 'మార్చడానికి నొక్కండి',
    postNewJob: '+ కొత్త జాబ్ పోస్ట్ చేయండి',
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
    myRating: 'నా రేటింగ్',
  },
  bn: {
    appName: 'কাম কানেক্ট',
    tagline: 'দৈনিক কাজ • দ্রুত অর্ডার • বিশ্বস্ত নেটওয়ার্ক',
    login: 'লগ ইন',
    signup: 'সাইন আপ',
    phoneNumber: 'ফোন নম্বর',
    sendOtp: 'OTP পাঠান',
    jobPost: 'জব পোস্ট',
    jobFind: 'জব খুঁজুন',
    tapToSwitch: 'বদল করতে ট্যাপ করুন',
    postNewJob: '+ নতুন জব পোস্ট করুন',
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
    myRating: 'আমার রেটিং',
  },
  pa: {
    appName: 'ਕਾਮ ਕਨੈਕਟ',
    tagline: 'ਰੋਜ਼ਾਨਾ ਕੰਮ • ਤੁਰੰਤ ਆਰਡਰ • ਭਰੋਸੇਮੰਦ ਨੈੱਟਵਰਕ',
    login: 'ਲੌਗ ਇਨ',
    signup: 'ਸਾਈਨ ਅੱਪ',
    phoneNumber: 'ਫ਼ੋਨ ਨੰਬਰ',
    sendOtp: 'OTP ਭੇਜੋ',
    jobPost: 'ਜੌਬ ਪੋਸਟ',
    jobFind: 'ਜੌਬ ਲੱਭੋ',
    tapToSwitch: 'ਬਦਲਣ ਲਈ ਟੈਪ ਕਰੋ',
    postNewJob: '+ ਨਵੀਂ ਜੌਬ ਪੋਸਟ ਕਰੋ',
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
    myRating: 'ਮੇਰੀ ਰੇਟਿੰਗ',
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

export default function KaamApp() {
  const [appLanguage, setAppLanguage] = useState<AppLanguage>('en');
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);

  const t = (key: string): string => {
    return TRANSLATIONS[appLanguage]?.[key] || TRANSLATIONS.en[key] || key;
  };

  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [countryCode, setCountryCode] = useState<string>(() => detectDefaultDialCode());
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [authError, setAuthError] = useState('');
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
  const [activeMenuModal, setActiveMenuModal] = useState<'settings' | 'privacy' | 'about' | 'refer' | null>(null);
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
  const [openSeekerCardDirectly, setOpenSeekerCardDirectly] = useState(false);
  const [seekerJobCard, setSeekerJobCard] = useState<SeekerJobCard | null>(null);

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

  const [showPostForm, setShowPostForm] = useState(false);
  const [jobType, setJobType] = useState('Helper');
  const [customJobType, setCustomJobType] = useState('');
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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (savedMode === 'post' || savedMode === 'find') {
      setActiveMode(savedMode);
    }
    const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY) as AppLanguage | null;
    if (savedLang && TRANSLATIONS[savedLang]) {
      setAppLanguage(savedLang);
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
    if (activeBottomTab === 'connect' && session?.user?.id) {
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

  const getUnreadForUser = (otherId: string): number => {
    if (!session?.user?.id) return 0;
    const seenSet = new Set(seenMessageIds);
    return messages.filter(
      (m: any) =>
        String(m.receiver_id) === String(session.user.id) &&
        String(m.sender_id) === String(otherId) &&
        !seenSet.has(String(m.id))
    ).length;
  };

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
          if (session?.user?.id) loadEverything(session.user.id);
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

  const handleSelectLanguage = (nextLang: AppLanguage) => {
    setAppLanguage(nextLang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    }
    setShowLanguagePicker(false);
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
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const syncProfileFormState = (profData: any, fallbackUser?: any) => {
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
    setHasProfileChanges(false);
    setShowPhotoMenu(false);
  };

  const loadEverything = async (userId: string) => {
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
    syncProfileFormState(prof, session?.user);

    if (prof?.role === 'hirer' && !isOnboardingDone) {
      setActiveMode('post');
    } else if (prof?.role === 'seeker' && !isOnboardingDone) {
      setActiveMode('find');
    }

    if (!isProfileComplete) {
      setShowProfileScreen(false);
      setShowOnboarding(true);
    } else if (!isOnboardingDone) {
      setShowProfileScreen(false);
      setShowOnboarding(true);
    } else {
      setShowOnboarding(false);
      setShowProfileScreen(false);
      setProfileSubView('hub');
      setIsEditingDetails(false);
      if (typeof window !== 'undefined' && !window.localStorage.getItem('kaam_permissions_granted')) {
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
      supabase.from('jobs').select('*, profiles(full_name, phone, rating_avg)').order('created_at', { ascending: false }),
      supabase.from('applications').select('*, jobs(*, profiles(full_name, phone, email)), profiles(full_name, phone, upi_qr_url)'),
      supabase.from('messages').select('*').or(`sender_id.eq.${userId},receiver_id.eq.${userId}`).order('created_at', { ascending: true }),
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
  };

  useEffect(() => {
    if (!session?.user?.id) return;
    loadEverything(session.user.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id]);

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
          timestamp: job.updated_at || job.created_at ? new Date(job.updated_at || job.created_at).toLocaleString() : nowLabel,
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

      if (['scheduled', 'accepted', 'rejected', 'cancelled', 'completed_pending_payment', 'paid'].includes(app.status)) {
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

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const cleanAuthPhone = normalizePhoneWithCode(countryCode, phone);
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanAuthPhone) {
      return setAuthError('Please enter a valid mobile number.');
    }

    if (authMode === 'login') {
      const exists = await checkExistingAccountByPhoneOrEmail(cleanAuthPhone, '');
      if (!exists) {
        return setAuthError('No account found with this mobile number. Please switch to Sign Up first.');
      }

      const { error } = await supabase.auth.signInWithOtp({
        phone: cleanAuthPhone,
        options: { shouldCreateUser: false },
      });
      if (error) {
        if (error.message.toLowerCase().includes('signups not allowed') || error.message.toLowerCase().includes('not found')) {
          return setAuthError('No account found with this mobile number. Please Sign Up first.');
        }
        return setAuthError(error.message);
      }
      setOtpSent(true);
      return;
    }

    // Sign Up flow
    if (!cleanEmail || !password.trim()) {
      return setAuthError('Please enter your mobile number, email address, and password to sign up.');
    }

    const alreadyExists = await checkExistingAccountByPhoneOrEmail(cleanAuthPhone, cleanEmail);
    if (alreadyExists) {
      return setAuthError('This mobile number or email is already registered. Please use Log In instead.');
    }

    const { error } = await supabase.auth.signUp({
      phone: cleanAuthPhone,
      password: password.trim(),
      options: {
        email: cleanEmail,
        data: { email: cleanEmail, phone: cleanAuthPhone },
      },
    });

    if (error) {
      if (error.message.toLowerCase().includes('already')) {
        return setAuthError('This account is already registered. Please use Log In instead.');
      }
      return setAuthError(error.message);
    }

    setOtpSent(true);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const cleanAuthPhone = normalizePhoneWithCode(countryCode, phone);
    const cleanEmail = email.trim().toLowerCase();

    const { data, error } = await supabase.auth.verifyOtp({
      phone: cleanAuthPhone,
      token: otp.trim(),
      type: 'sms',
    });

    if (error) return setAuthError(error.message);

    if (data.user) {
      if (authMode === 'signup') {
        const { error: profErr } = await supabase.from('profiles').upsert(
          {
            id: data.user.id,
            phone: cleanAuthPhone,
            email: cleanEmail || null,
            onboarding_completed: false,
          },
          { onConflict: 'id' }
        );
        if (profErr?.code === '23505') {
          setAuthError('This mobile number is already linked to another account.');
        }
      }
    }
  };

  const handleFileUpload = async (file: File, folder: 'avatars' | 'scanners') => {
    if (!session?.user) return '';
    const ext = file.name.split('.').pop();
    const path = `${folder}/${session.user.id}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('kaam-media').upload(path, file, { upsert: true });
    if (error) {
      alert('Upload failed: ' + error.message);
      return '';
    }
    const { data } = supabase.storage.from('kaam-media').getPublicUrl(path);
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
    const payload: any = {
      id: session.user.id,
      full_name: fullName.trim(),
      phone: cleanProfilePhone,
      email: profileEmail.trim() || null,
      avatar_url: finalAvatar || null,
      upi_qr_url: upiQrUrl || null,
      onboarding_completed: true,
    };
    if (gender) payload.gender = gender;
    if (dateOfBirth) payload.date_of_birth = dateOfBirth;
    if (emergencyContact) payload.emergency_contact = emergencyContact;

    const { data, error } = await supabase.from('profiles').upsert(payload).select().single();
    if (error) {
      if (error.code === '23505') {
        alert('This mobile number is already linked to another account. Only one account is allowed per phone number.');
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
          alert('This mobile number is already linked to another account. Only one account is allowed per phone number.');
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
    loadEverything(session.user.id);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user || !hasProfileChanges) return;
    await persistProfilePayload();
  };

  const handleUpdateProfileField = async (updates: any) => {
    if (!session?.user) return;
    const { data } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', session.user.id)
      .select()
      .single();
    if (data) setProfile(data);
  };

  const connectedIds = useMemo(() => {
    const ids = new Set<string>();
    if (session?.user?.id) ids.add(session.user.id);
    connections.forEach((c) => {
      if (c.status === 'accepted') {
        ids.add(c.requester_id);
        ids.add(c.receiver_id);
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
    loadEverything(session.user.id);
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
    loadEverything(session.user.id);
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) return;
    const finalType = customJobType.trim() || jobType;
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
    setShowPostForm(false);
    setCustomJobType('');
    setJobDescription('');
    setJobLat(null);
    setJobLng(null);
    loadEverything(session.user.id);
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
    setSelectedPostedJob(null);
    loadEverything(session.user.id);
  };

  const handleCancelPostedJob = async (jobId: string) => {
    await supabase.from('jobs').update({ status: 'cancelled' }).eq('id', jobId);
    setSelectedPostedJob(null);
    if (session?.user?.id) loadEverything(session.user.id);
  };

  const handleDeleteJob = async (jobId: string) => {
    await supabase.from('jobs').delete().eq('id', jobId);
    setSelectedPostedJob(null);
    if (session?.user?.id) loadEverything(session.user.id);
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
        rawStatus === 'paid' || rawStatus === 'completed' || rawStatus === 'completed_pending_payment'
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
      filteredActive = historyList.filter((h) => h.display_status === 'Completed' && matchesSearch(h));
    } else if (yourJobsSort === 'cancelled_by_you') {
      filteredActive = historyList.filter((h) => h.display_status === 'Cancelled' && matchesSearch(h));
    } else if (yourJobsSort === 'auto_cancelled') {
      filteredActive = historyList.filter((h) => h.display_status === 'Auto-Cancelled' && matchesSearch(h));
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
  }, [allPlatformJobs, allPlatformApps, myApplications, session, yourJobsSearch, yourJobsSort, historySort, people]);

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
        const isFilled = ['scheduled', 'accepted', 'completed', 'completed_pending_payment', 'paid'].includes(status);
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
      if (
        userCoords &&
        typeof jLat === 'number' &&
        typeof jLng === 'number'
      ) {
        computedDist = haversineDistanceKm(
          userCoords.lat,
          userCoords.lng,
          jLat,
          jLng
        );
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
    const targetJob = allJobs.find((j: any) => String(j.id) === String(jobId)) || selectedAvailableJob;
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
    setSelectedAvailableJob(null);
    alert('Job accepted and moved to Active Jobs & Schedule.');
    loadEverything(session.user.id);
  };

  const handleCancelApplication = async (appId: string) => {
    await supabase.from('applications').update({ status: 'cancelled' }).eq('id', appId);
    setSelectedAppliedApp(null);
    loadEverything(session.user.id);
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
    setSelectedAppliedApp(null);
    loadEverything(session.user.id);
  };

  const handleHirerConfirmAndRate = async () => {
    if (!hirerPendingPaymentApp) return;
    await supabase
      .from('applications')
      .update({ status: 'paid', rating_given: ratingValue })
      .eq('id', hirerPendingPaymentApp.id);
    setHirerPendingPaymentApp(null);
    loadEverything(session.user.id);
  };

  const openProfileHub = () => {
    syncProfileFormState(profile, session?.user);
    setProfileSubView('hub');
    setIsEditingDetails(false);
    setHasProfileChanges(false);
    setShowProfileScreen(true);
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
              onClick={() => setShowLanguagePicker(false)}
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
                      ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 border-blue-600 dark:border-sky-400 font-extrabold'
                      : 'bg-[#F4F6F9] dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                  }`}
                >
                  <p className="text-sm font-extrabold">{lang.native}</p>
                  <p className={`text-[11px] ${active ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'}`}>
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-blue-600 dark:bg-slate-950 dark:text-sky-400 font-extrabold text-2xl">
        Loading...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-50 flex flex-col justify-center px-5 py-10">
        <div className="max-w-md w-full mx-auto bg-slate-50 border border-slate-200 dark:bg-slate-900 dark:border-slate-800 rounded-3xl p-7 shadow-2xl">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-600 dark:bg-sky-500 overflow-hidden shrink-0">
                <img src="/needhub-logo.png" alt="App Logo" className="w-full h-full object-cover rounded-2xl" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight">{t('appName')}</h1>
                <p className="text-xs text-slate-600 dark:text-slate-400">{t('tagline')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowLanguagePicker(true)}
              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-extrabold shrink-0"
            >
              {SUPPORTED_LANGUAGES.find((l) => l.code === appLanguage)?.native || 'English'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 bg-slate-200/80 dark:bg-slate-800 p-1 rounded-2xl my-6">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setOtpSent(false);
                setAuthError('');
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                authMode === 'login' ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('login')}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('signup');
                setOtpSent(false);
                setAuthError('');
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                authMode === 'signup' ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('signup')}
            </button>
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-300 mb-1">
                  {t('phoneNumber')}
                </label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    aria-label="Country Code"
                    className="max-w-[145px] px-2.5 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-extrabold outline-none"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.dial}>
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
                    className="flex-1 min-w-0 px-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm outline-none"
                  />
                </div>
              </div>

              {authMode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-300 mb-1">Email ID</label>
                    <input
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-300 mb-1">Password</label>
                    <input
                      type="password"
                      placeholder="Create a strong password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-sm"
                    />
                  </div>
                </>
              )}

              {authError && <p className="text-xs text-rose-500 font-semibold">{authError}</p>}

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-blue-600 dark:bg-sky-500 hover:bg-blue-700 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-extrabold text-sm"
              >
                {t('sendOtp')}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="text-xs text-slate-500 dark:text-slate-300">
                Enter the 6-digit OTP sent to{' '}
                <span className="font-bold text-blue-600 dark:text-sky-400">
                  {normalizePhoneWithCode(countryCode, phone)}
                </span>
              </p>
              <input
                type="text"
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-center tracking-widest text-lg font-bold"
              />
              {authError && <p className="text-xs text-rose-500 font-semibold">{authError}</p>}
              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 font-extrabold text-sm"
              >
                Verify OTP & Continue
              </button>
              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className="w-full text-xs text-slate-400 underline"
              >
                Change phone number
              </button>
            </form>
          )}
        </div>
        {renderLanguageModal()}
      </div>
    );
  }

  const isFirstTimeSetup = !profile?.full_name;
  const currentRating = Number(profile?.rating_avg || 4.92).toFixed(2);
  const memberSinceText = profile?.created_at
    ? new Date(profile.created_at).toLocaleString('en-US', { month: 'long', year: 'numeric' })
    : 'November 2026';

  if (showProfileScreen) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] dark:bg-slate-950 text-slate-900 dark:text-white p-5">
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
          <div className="max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-5">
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
                  className="w-full py-3.5 rounded-2xl bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 font-extrabold text-sm"
                >
                  Save Profile
                </button>
              )}
            </form>
          </div>
        ) : profileSubView === 'hub' ? (
          <div className="max-w-md mx-auto space-y-4">
            <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative">
              <div className="flex items-center gap-3">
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
                <span className="text-lg font-black">{t('you')}</span>
              </div>

              <button
                type="button"
                onClick={() => setShowLanguagePicker(true)}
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

            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  syncProfileFormState(profile, session.user);
                  setIsEditingDetails(false);
                  setHasProfileChanges(false);
                  setProfileSubView('details');
                }}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#F2F5F9] dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold text-sm">
                    {fullName?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <p className="font-extrabold text-sm">{profile?.full_name || fullName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {profile?.phone || normalizePhoneWithCode(countryCode, profilePhone)}
                    </p>
                  </div>
                </div>
                <span className="text-slate-400 font-bold text-base">&gt;</span>
              </button>

              <button
                type="button"
                onClick={() => setProfileSubView('rating')}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition"
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-amber-400 text-lg leading-none">★</span>
                  <span className="font-extrabold text-sm">{currentRating} {t('myRating')}</span>
                </div>
                <span className="text-slate-400 font-bold text-base">&gt;</span>
              </button>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden text-sm font-bold">
              <button
                type="button"
                onClick={() => setShowRegisterWorkCard(true)}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <span>{t('registerWorkCard')}</span>
                <span className="text-slate-400">&gt;</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveMenuModal('settings')}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <span>{t('settings')}</span>
                <span className="text-slate-400">&gt;</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveMenuModal('privacy')}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <span>{t('privacySecurity')}</span>
                <span className="text-slate-400">&gt;</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveMenuModal('refer')}
                className="w-full flex items-center justify-between px-4 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <span>{t('refer')}</span>
                <span className="text-slate-400">&gt;</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveMenuModal('about')}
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
              onClick={() => setShowProfileScreen(false)}
              className="w-full py-3 rounded-2xl bg-[#EEF2F6] dark:bg-slate-800 text-xs font-extrabold"
            >
              ← Back to {t('home')}
            </button>
          </div>
        ) : profileSubView === 'rating' ? (
          <div className="max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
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
          </div>
        ) : (
          <div className="max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-slate-800 space-y-4">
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
                onClick={() => setActiveMenuModal('about')}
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
                    <p className="font-bold">{profile?.phone || normalizePhoneWithCode(countryCode, profilePhone)}</p>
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
                      <p className="font-bold">{profile?.emergency_contact || emergencyContact}</p>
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
                    className="w-full py-3.5 rounded-2xl bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 font-extrabold text-sm"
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
                    placeholder="+91 9876543210"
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
                      className="flex-1 py-3 rounded-xl bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 font-extrabold text-xs"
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
                  onClick={() => setShowRegisterWorkCard(false)}
                  className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                >
                  {t('close')}
                </button>
              </div>
              <RegisterProviderForm
                onSuccess={() => {
                  setProviderRefreshKey((prev) => prev + 1);
                  setShowRegisterWorkCard(false);
                }}
              />
            </div>
          </div>
        )}

        <MenuModal
          activeModal={activeMenuModal}
          onClose={() => setActiveMenuModal(null)}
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
    <div className="min-h-screen bg-[#F6F8FB] dark:bg-slate-950 text-slate-900 dark:text-white pb-24">
      {showPermissions && <PermissionsModal onComplete={() => setShowPermissions(false)} />}

      <header className="sticky top-0 z-30 bg-[#F6F8FB]/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200/70 dark:border-slate-800 px-4 pt-3 pb-2.5 shadow-2xs">
        <div className="max-w-2xl mx-auto space-y-2">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleToggleAppMode}
              title="Tap to switch between Job Post and Job Find"
              className="flex flex-col items-center gap-1 group cursor-pointer focus:outline-none"
            >
              <div className="w-11 h-11 rounded-2xl bg-blue-600 dark:bg-sky-500 overflow-hidden shadow-2xs ring-2 ring-blue-500/15 dark:ring-sky-400/30 group-hover:scale-105 transition">
                <img src="/needhub-logo.png" alt="App Logo" className="w-full h-full object-cover" />
              </div>
              <span className="text-[11px] font-extrabold px-3 py-0.5 rounded-full bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700">
                {activeMode === 'post' ? t('jobPost') : t('jobFind')} • {t('tapToSwitch')}
              </span>
            </button>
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
                markNotificationsSeen(notificationsList.map((n) => n.id));
              }}
              aria-label="Notifications"
              className="relative w-10 h-10 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center text-base transition"
            >
              <span>🔔</span>
              {unseenNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 text-[10px] font-black flex items-center justify-center">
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

      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {activeBottomTab === 'home' && activeMode === 'post' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setShowPostForm((prev) => !prev)}
              className="w-full py-4 rounded-2xl bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 font-black text-sm shadow-sm"
            >
              {showPostForm ? t('closePostForm') : t('postNewJob')}
            </button>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-3">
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
                              ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950'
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
                      if (session?.user?.id) loadEverything(session.user.id);
                    }}
                    onOpenChatWithProvider={(provider) => {
                      markMessagesAsSeen(String(provider.id));
                      setSelectedChatUser({
                        id: String(provider.id),
                        full_name: provider.full_name,
                        phone: provider.phone,
                      });
                      setShowMessagesModal(true);
                    }}
                  />
                </div>
              )}
            </div>

            {showPostForm && (
              <form
                onSubmit={handleCreateJob}
                className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/70 dark:border-slate-800 space-y-3"
              >
                <h3 className="font-extrabold text-base">Create Daily Job Order</h3>

                <div>
                  <label className="block text-xs font-bold mb-1">Job Type (Select or Type Custom)</label>
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm mb-2"
                  >
                    {JOB_TYPES.map((jt) => (
                      <option key={jt} value={jt}>
                        {jt}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Or type custom job role..."
                    value={customJobType}
                    onChange={(e) => setCustomJobType(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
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
                      className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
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
                      className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-bold mb-1">Date</label>
                    <input
                      type="date"
                      value={workDate}
                      onChange={(e) => setWorkDate(e.target.value)}
                      required
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Time</label>
                    <input
                      type="time"
                      value={workTime}
                      onChange={(e) => setWorkTime(e.target.value)}
                      required
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Hours</label>
                    <input
                      type="number"
                      step="0.5"
                      value={durationHours}
                      onChange={(e) => setDurationHours(e.target.value)}
                      required
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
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
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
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
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white dark:text-slate-950 font-extrabold text-sm"
                >
                  Publish Job Now
                </button>
              </form>
            )}

            <section className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-2.5">
              <h3 className="text-sm font-extrabold">{t('suggestions')}</h3>
              {completedMyJobsPeople.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('suggestionsEmpty')}
                </p>
              ) : (
                completedMyJobsPeople.map((person) => {
                  const isConnected = connectedIds.has(person.id);
                  return (
                    <div
                      key={person.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950"
                    >
                      <div>
                        <p className="text-xs font-extrabold">{person.full_name || 'Member'}</p>
                        <p className="text-[11px] text-slate-500">{person.phone || ''}</p>
                      </div>
                      {isConnected ? (
                        <span className="text-xs font-bold text-emerald-600">Connected</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConnect(person.id)}
                          className="px-3 py-1.5 rounded-xl bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-extrabold"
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

        {activeBottomTab === 'home' && activeMode === 'find' && (
          <div className="space-y-4">
            <WorkerJobRequestsPanel
              currentUserId={session?.user?.id}
              refreshKey={providerRefreshKey}
              lang={appLanguage}
              onUpdated={() => {
                setProviderRefreshKey((k) => k + 1);
                if (session?.user?.id) loadEverything(session.user.id);
              }}
              onOpenChat={(targetUser, prefill) => {
                markMessagesAsSeen(String(targetUser.id));
                setSelectedChatUser(targetUser);
                if (prefill) setChatText(prefill);
                setShowMessagesModal(true);
              }}
            />

            <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs p-4 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowWorkerScheduled((prev) => !prev)}
                className="w-full py-2.5 px-3 rounded-2xl bg-[#F2F5F9] dark:bg-slate-800 text-xs font-black flex items-center justify-between"
              >
                <span>{t('activeJobsSchedule')} ({scheduledWorkerApps.length})</span>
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
                        onClick={() => setSelectedAppliedApp(app)}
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

            <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs p-4 space-y-3">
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
                      onClick={() => setSelectedAvailableJob(job)}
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

        {activeBottomTab === 'your-jobs' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-2.5">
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

            <section className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-2.5">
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
                      <span>{job.work_date || 'Date TBD'} • {job.work_time || ''}</span>
                      <span className="font-extrabold text-emerald-600">₹{job.pay_per_person || 0}</span>
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black">{t('history')}</h3>
                <select
                  value={historySort}
                  onChange={(e) => setHistorySort(e.target.value as any)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F6F8FB] dark:bg-slate-800 px-2.5 py-1 text-xs font-bold"
                >
                  <option value="date">{t('sort')} {t('sortDate')}</option>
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
                    onClick={() => setSelectedHistoryItem(item)}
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

        {activeBottomTab === 'connect' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t('yourUsernameName')}
                </p>
                <p className="text-base font-black">
                  @{profile?.username || (profile?.full_name || 'user').toLowerCase().replace(/\s+/g, '_')} •{' '}
                  {profile?.full_name || 'Member'}
                </p>
              </div>

              <div>
                <label htmlFor="connect-search" className="block text-xs font-extrabold mb-1">
                  {t('searchPeopleLabel')}
                </label>
                <input
                  id="connect-search"
                  type="text"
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
                      if (String(p.id) === String(session.user.id)) return false;
                      const q = connectSearchQuery.trim().toLowerCase();
                      const uname = p.username || (p.full_name || '').toLowerCase().replace(/\s+/g, '_');
                      return (
                        (p.full_name || '').toLowerCase().includes(q) ||
                        uname.toLowerCase().includes(q) ||
                        (p.phone || '').toLowerCase().includes(q)
                      );
                    })
                    .map((person) => {
                      const isConnected = connectedIds.has(person.id);
                      return (
                        <div
                          key={person.id}
                          className="flex items-center justify-between p-3 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950"
                        >
                          <div>
                            <p className="text-xs font-extrabold">{person.full_name || 'User'}</p>
                            <p className="text-[11px] text-slate-500">{person.phone || ''}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                markMessagesAsSeen(String(person.id));
                                setSelectedChatUser(person);
                                setShowMessagesModal(true);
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
                                className="px-3 py-1.5 rounded-xl bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-extrabold"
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

            <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black">{t('messageCentre')}</h3>
                  {unreadMessagesCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 text-[11px] font-black tabular-nums">
                      {unreadMessagesCount}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    markMessagesAsSeen();
                    setShowMessagesModal(true);
                  }}
                  className="text-xs font-extrabold text-blue-600 dark:text-sky-400"
                >
                  {t('openFullScreen')}
                </button>
              </div>

              <div className="space-y-2">
                {(() => {
                  const partnersMap = new Map<string, any>();
                  people
                    .filter(
                      (p) =>
                        String(p.id) !== String(session.user.id) &&
                        connectedIds.has(p.id) &&
                        p.allow_messages !== false
                    )
                    .forEach((p) => partnersMap.set(String(p.id), p));
                  messages.forEach((m: any) => {
                    const otherId =
                      m.sender_id === session.user.id ? String(m.receiver_id) : String(m.sender_id);
                    if (!otherId || otherId === session.user.id) return;
                    if (!partnersMap.has(otherId)) {
                      const found = people.find((p) => String(p.id) === otherId);
                      partnersMap.set(
                        otherId,
                        found || { id: otherId, full_name: `User (${otherId.slice(0, 6)})` }
                      );
                    }
                  });
                  const list = Array.from(partnersMap.values());
                  if (list.length === 0) {
                    return <p className="text-xs text-slate-500">{t('noMessagesYet')}</p>;
                  }
                  return list.map((p) => {
                    const userUnread = getUnreadForUser(String(p.id));
                    return (
                      <button
                        key={String(p.id)}
                        type="button"
                        onClick={() => {
                          markMessagesAsSeen(String(p.id));
                          setSelectedChatUser(p);
                          setShowMessagesModal(true);
                        }}
                        className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 text-left hover:ring-1 hover:ring-blue-500 transition"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold">{p.full_name}</span>
                          {userUnread > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 text-[10px] font-black tabular-nums">
                              {userUnread}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-blue-600 dark:text-sky-400 font-bold">Chat &gt;</span>
                      </button>
                    );
                  });
                })()}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-2.5">
              <h3 className="text-sm font-black">{t('suggestions')}</h3>
              {completedMyJobsPeople.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {t('suggestionsEmpty')}
                </p>
              ) : (
                completedMyJobsPeople.map((person) => {
                  const isConnected = connectedIds.has(person.id);
                  return (
                    <div
                      key={person.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-[#F6F8FB] dark:bg-slate-950"
                    >
                      <div>
                        <p className="text-xs font-extrabold">{person.full_name || 'Member'}</p>
                        <p className="text-[11px] text-slate-500">{person.phone || ''}</p>
                      </div>
                      {isConnected ? (
                        <span className="text-xs font-bold text-emerald-600">Connected</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConnect(person.id)}
                          className="px-3 py-1.5 rounded-xl bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-extrabold"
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
        <div className="max-w-2xl mx-auto grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => setActiveBottomTab('home')}
            className={`py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              activeBottomTab === 'home'
                ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
            }`}
          >
            <span>{t('home')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveBottomTab('your-jobs')}
            className={`py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              activeBottomTab === 'your-jobs'
                ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950'
                : 'text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800'
            }`}
          >
            <span>{t('yourJobs')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              markMessagesAsSeen();
              setActiveBottomTab('connect');
            }}
            className={`relative py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 transition ${
              activeBottomTab === 'connect'
                ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950'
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
            onClick={openProfileHub}
            className="py-2 rounded-2xl text-xs font-extrabold flex flex-col items-center gap-0.5 text-slate-600 dark:text-slate-300 hover:bg-[#F2F5F9] dark:hover:bg-slate-800 transition"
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
                  setShowNotificationsModal(false);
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
                          <p className="text-xs text-slate-600 dark:text-slate-300">{notif.detail}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">{notif.timestamp}</span>
                      </button>

                      {isPicked && (
                        <div className="flex justify-end">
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
                <label className="block text-xs font-bold mb-1">Date</label>
                <input
                  type="date"
                  value={editJobDate}
                  onChange={(e) => setEditJobDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Time</label>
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
                className="flex-1 py-2.5 rounded-xl bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 font-extrabold text-xs"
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
                onClick={() => setSelectedPostedJob(null)}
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
                onClick={() => setSelectedHistoryItem(null)}
                className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>

            <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
              <p><strong>Status:</strong> {selectedHistoryItem.display_status}</p>
              <p><strong>Date:</strong> {selectedHistoryItem.work_date || 'N/A'}</p>
              <p><strong>Time:</strong> {selectedHistoryItem.work_time || 'N/A'}</p>
              <p><strong>Place:</strong> {selectedHistoryItem.location_name || 'N/A'}</p>
              <p><strong>Hirer / Worker:</strong> {selectedHistoryItem.counterparty_name || selectedHistoryItem.worker_name || 'N/A'}</p>
              <p><strong>Pay:</strong> ₹{selectedHistoryItem.paid_amount ?? selectedHistoryItem.pay_per_person ?? 0}</p>
              <p><strong>Payment Mode:</strong> {selectedHistoryItem.payment_method || 'N/A'}</p>
              <p><strong>Description:</strong> {selectedHistoryItem.description || 'N/A'}</p>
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
                onClick={() => setSelectedAvailableJob(null)}
                className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>

            <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
              <p><strong>Sender:</strong> {selectedAvailableJob.profiles?.full_name || 'Hirer'}</p>
              <p><strong>Distance:</strong> {selectedAvailableJob.computed_distance_km} km from you</p>
              <p><strong>Place:</strong> {selectedAvailableJob.location_name || 'Nearby Area'}</p>
              <p><strong>Date & Time:</strong> {selectedAvailableJob.work_date || 'N/A'} at {selectedAvailableJob.work_time || 'N/A'}</p>
              <p><strong>Pay:</strong> ₹{selectedAvailableJob.pay_per_person || 0}</p>
              <p><strong>People Needed:</strong> {selectedAvailableJob.people_needed || 1}</p>
              <p><strong>Description:</strong> {selectedAvailableJob.description || 'No description'}</p>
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
                  onClick={() => setSelectedAvailableJob(null)}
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
              <p><strong>Pay:</strong> ₹{selectedAppliedApp.jobs?.pay_per_person}</p>
              <p><strong>Location:</strong> {selectedAppliedApp.jobs?.location_name}</p>
              <p><strong>Number of People:</strong> {selectedAppliedApp.jobs?.people_needed}</p>
              <p><strong>Date & Time:</strong> {selectedAppliedApp.jobs?.work_date} at {selectedAppliedApp.jobs?.work_time}</p>
              <p><strong>Hirer Name:</strong> {selectedAppliedApp.jobs?.profiles?.full_name}</p>
              <p><strong>Hirer Contact:</strong> {selectedAppliedApp.jobs?.profiles?.phone}</p>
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

            <div className="flex gap-2 pt-3">
              <button
                type="button"
                onClick={() => {
                  setCompletingApp(selectedAppliedApp);
                  setPaymentChoice(null);
                }}
                className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-extrabold text-xs"
              >
                Job Completed
              </button>
              <button
                type="button"
                onClick={() => handleCancelApplication(selectedAppliedApp.id)}
                className="px-4 py-3 rounded-xl bg-rose-600 text-white font-extrabold text-xs"
              >
                Cancel Job
              </button>
              <button
                type="button"
                onClick={() => setSelectedAppliedApp(null)}
                className="px-3 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {completingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 text-center space-y-4">
            <h3 className="font-black text-xl">Job Completed</h3>
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
              <p className="text-xs text-slate-500">Your Total Pay</p>
              <p className="text-3xl font-black text-emerald-600">
                ₹{completingApp.jobs?.pay_per_person}
              </p>
            </div>

            <p className="text-xs font-bold">How would you like to receive payment?</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentChoice('cash')}
                className={`py-3 rounded-2xl font-extrabold text-xs border ${
                  paymentChoice === 'cash'
                    ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 border-blue-600 dark:border-sky-400'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setPaymentChoice('online')}
                className={`py-3 rounded-2xl font-extrabold text-xs border ${
                  paymentChoice === 'online'
                    ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 border-blue-600 dark:border-sky-400'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                Online Scanner
              </button>
            </div>

            {paymentChoice === 'online' && (
              <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 space-y-2">
                <p className="text-xs font-bold">Show this QR code to the hirer to receive payment:</p>
                {profile?.upi_qr_url ? (
                  <img src={profile.upi_qr_url} alt="Payment Scanner" className="w-48 h-48 mx-auto rounded-xl object-contain bg-white p-2" />
                ) : (
                  <div className="w-48 h-48 mx-auto rounded-xl bg-white text-slate-900 flex flex-col items-center justify-center p-3 text-xs font-bold">
                    <span>UPI / Bank QR</span>
                    <span className="text-[11px] text-slate-500 mt-1">{profile?.phone}</span>
                  </div>
                )}
              </div>
            )}

            {paymentChoice && (
              <button
                type="button"
                onClick={handleFinalizeCompletion}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 text-white font-extrabold text-sm"
              >
                Confirm & Notify Hirer
              </button>
            )}
          </div>
        </div>
      )}

      {hirerPendingPaymentApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 text-center space-y-4">
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
              JOB COMPLETED ALERT
            </span>
            <h3 className="font-black text-xl">
              {hirerPendingPaymentApp.profiles?.full_name || 'Worker'} completed {hirerPendingPaymentApp.jobs?.job_type}
            </h3>
            <p className="text-sm">
              Amount to Pay ({hirerPendingPaymentApp.payment_method?.toUpperCase()}):
            </p>
            <p className="text-3xl font-black text-emerald-600">
              ₹{hirerPendingPaymentApp.jobs?.pay_per_person}
            </p>

            <div className="pt-2">
              <p className="text-xs font-bold mb-2">Rate Worker After Payment (1 to 5 Stars)</p>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingValue(star)}
                    className={`w-10 h-10 rounded-xl font-black text-sm ${
                      ratingValue >= star ? 'bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950' : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleHirerConfirmAndRate}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 text-white font-extrabold text-sm"
            >
              Payment Done & Submit Rating
            </button>
          </div>
        </div>
      )}

      {showMessagesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-3xl max-h-[85vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-500/20 rounded-3xl p-5 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-base">{t('messages')}</h3>
              <button
                type="button"
                onClick={() => {
                  markMessagesAsSeen();
                  setShowMessagesModal(false);
                  setSelectedChatUser(null);
                }}
                className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800"
              >
                {t('close')}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 min-h-[380px] max-h-[65vh]">
              <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 pb-3 md:pb-0 md:pr-3 overflow-y-auto space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1">
                  {t('messages')}
                </div>
                {(() => {
                  const chatPartnersMap = new Map<string, any>();

                  people
                    .filter(
                      (p) =>
                        String(p.id) !== String(session.user.id) &&
                        connectedIds.has(p.id) &&
                        p.allow_messages !== false
                    )
                    .forEach((p) => {
                      chatPartnersMap.set(String(p.id), p);
                    });

                  messages.forEach((m: any) => {
                    const otherId =
                      m.sender_id === session.user.id ? String(m.receiver_id) : String(m.sender_id);
                    if (!otherId || otherId === session.user.id) return;
                    if (!chatPartnersMap.has(otherId)) {
                      const foundProfile = people.find((p) => String(p.id) === otherId);
                      chatPartnersMap.set(
                        otherId,
                        foundProfile || {
                          id: otherId,
                          full_name: `User (${otherId.slice(0, 6)})`,
                        }
                      );
                    }
                  });

                  const chatPartners = Array.from(chatPartnersMap.values());

                  if (chatPartners.length === 0) {
                    return (
                      <p className="text-xs text-slate-500 px-1 py-2">
                        {t('noMessagesYet')}
                      </p>
                    );
                  }

                  return chatPartners.map((p) => {
                    const isSelected = String(selectedChatUser?.id) === String(p.id);
                    const partnerUnread = getUnreadForUser(String(p.id));
                    return (
                      <button
                        key={String(p.id)}
                        type="button"
                        onClick={() => {
                          markMessagesAsSeen(String(p.id));
                          setSelectedChatUser(p);
                        }}
                        className={`w-full flex items-center gap-2.5 text-left px-3 py-2.5 rounded-2xl transition ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-sky-500/15 border border-blue-200 dark:border-sky-500/40'
                            : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 border border-transparent'
                        }`}
                      >
                        <div className="w-8 h-8 shrink-0 rounded-full bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 flex items-center justify-center text-xs font-extrabold">
                          {p.full_name?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {p.full_name}
                          </div>
                          {partnerUnread > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 text-[10px] font-black tabular-nums">
                              {partnerUnread}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  });
                })()}
              </div>

              <div className="md:col-span-7 flex flex-col justify-between min-h-[320px]">
                {!selectedChatUser ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8 rounded-2xl bg-slate-50/70 dark:bg-slate-950/50 border border-dashed border-slate-200 dark:border-slate-800">
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      {t('messages')}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {t('noMessagesYet')}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col h-full justify-between gap-2.5">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 flex items-center justify-center text-xs font-extrabold">
                          {selectedChatUser.full_name?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {selectedChatUser.full_name}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedChatUser(null)}
                        className="text-xs text-blue-600 dark:text-sky-400 font-bold hover:underline"
                      >
                        Unselect
                      </button>
                    </div>

                    <div className="h-64 overflow-y-auto space-y-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800">
                      {messages
                        .filter(
                          (m) =>
                            (m.sender_id === session.user.id && String(m.receiver_id) === String(selectedChatUser.id)) ||
                            (String(m.sender_id) === String(selectedChatUser.id) && m.receiver_id === session.user.id)
                        )
                        .map((m) => (
                          <div
                            key={m.id}
                            className={`px-3.5 py-2 rounded-2xl text-xs max-w-[78%] break-words ${
                              m.sender_id === session.user.id
                                ? 'ml-auto rounded-br-sm bg-blue-600 dark:bg-sky-500 text-white dark:text-slate-950 font-medium'
                                : 'mr-auto rounded-bl-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {m.body}
                          </div>
                        ))}
                    </div>

                    <form onSubmit={handleSendMessage} className="flex gap-2">
                      <input
                        type="text"
                        value={chatText}
                        onChange={(e) => setChatText(e.target.value)}
                        placeholder={`${t('messages')}...`}
                        className="flex-1 px-4 py-2 rounded-full text-xs bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 outline-none focus:border-blue-500 dark:focus:border-sky-400"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-full text-xs font-bold bg-blue-600 hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 transition"
                      >
                        Send
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <MenuModal
        activeModal={activeMenuModal}
        onClose={() => setActiveMenuModal(null)}
        profile={profile}
        onUpdateProfile={handleUpdateProfileField}
        activeLanguage={appLanguage}
        onChangeLanguage={handleSelectLanguage}
      />
      {renderLanguageModal()}

      <FirstTimeOnboarding
        isOpen={showOnboarding}
        userId={session?.user?.id}
        initialName={fullName || profile?.full_name || ''}
        initialPhone={profilePhone || phone || profile?.phone || ''}
        initialEmail={profileEmail || email || session?.user?.email || ''}
        initialSeekerCard={seekerJobCard}
        startAtSeekerCard={openSeekerCardDirectly}
        onClose={() => {
          setShowOnboarding(false);
          setOpenSeekerCardDirectly(false);
        }}
        onCompleteHirer={({ full_name, phone: savedPhone }) => {
          setFullName(full_name);
          setProfilePhone(savedPhone);
          setProfile((prev: any) => ({
            ...(prev || {}),
            full_name,
            phone: savedPhone,
            role: 'hirer',
            onboarding_completed: true,
          }));
          setActiveMode('post');
          setActiveBottomTab('home');
          setShowOnboarding(false);
          setOpenSeekerCardDirectly(false);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(MODE_STORAGE_KEY, 'post');
            if (session?.user?.id) {
              window.localStorage.setItem(`${ONBOARDING_DONE_KEY}_${session.user.id}`, '1');
            }
          }
        }}
        onCompleteSeeker={({ full_name, phone: savedPhone }, cardData) => {
          setFullName(full_name);
          setProfilePhone(savedPhone);
          setProfile((prev: any) => ({
            ...(prev || {}),
            full_name,
            phone: savedPhone,
            role: 'seeker',
            primary_skill: cardData.primaryRole,
            onboarding_completed: true,
          }));
          setSeekerJobCard(cardData);
          setActiveMode('find');
          setActiveBottomTab('home');
          setShowOnboarding(false);
          setOpenSeekerCardDirectly(false);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(SEEKER_CARD_KEY, JSON.stringify(cardData));
            window.localStorage.setItem(MODE_STORAGE_KEY, 'find');
            if (session?.user?.id) {
              window.localStorage.setItem(`${ONBOARDING_DONE_KEY}_${session.user.id}`, '1');
            }
          }
        }}
      />
    </div>
  );
}
