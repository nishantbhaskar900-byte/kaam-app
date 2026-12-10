'use client';

import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { buildGoogleMapsDirectionsUrl, type AppLanguage } from '@/app/page';

const THIRTY_MIN_MS = 30 * 60 * 1000;

const PANEL_TEXT: Record<AppLanguage, Record<string, string>> = {
  en: {
    requests: 'Requests',
    subtitle: 'Latest requests on top • Respond or negotiate within 30 minutes',
    active: 'Active',
    empty: 'No new direct job requests right now.',
    directRequest: 'Direct job request',
    accept: 'Accept',
    reject: 'Reject',
    negotiate: 'Negotiate',
    close: 'Close',
    timeLeft: 'Time left:',
    sender: 'Sender:',
    senderPhone: 'Sender Phone:',
    placeOfJob: 'Place of Job:',
    dateTime: 'Date & Time:',
    pay: 'Pay:',
    peopleNeeded: 'People Needed:',
    description: 'Description:',
    noDescription: 'No description',
    openInMaps: 'Open in Maps (Directions)',
    callSender: 'Call Sender',
    messageSender: 'Message Sender',
    chooseNegotiate: 'Choose What to Negotiate:',
    morePeople: 'More People',
    changePay: 'Change Pay',
    dateTimeOption: 'Date / Time',
    proposedPeople: 'Proposed People Needed',
    proposedPay: 'Proposed Pay per Person (₹)',
    newDate: 'New Date',
    newTime: 'New Time',
    optionalNote: 'Optional Note to Sender',
    notePlaceholder: 'Add extra detail for sender...',
    sending: 'Sending...',
    sendNegotiation: 'Send Negotiation Message to Sender',
    negotiationSentAlert: 'Negotiation message sent to sender!',
  },
  hi: {
    requests: 'रिक्वेस्ट्स',
    subtitle: 'नई रिक्वेस्ट सबसे ऊपर • 30 मिनट के अंदर जवाब दें या नेगोशिएट करें',
    active: 'सक्रिय',
    empty: 'अभी कोई नई सीधी जॉब रिक्वेस्ट नहीं है।',
    directRequest: 'सीधी जॉब रिक्वेस्ट',
    accept: 'स्वीकार करें',
    reject: 'अस्वीकार करें',
    negotiate: 'नेगोशिएट',
    close: 'बंद करें',
    timeLeft: 'बचा समय:',
    sender: 'भेजने वाला:',
    senderPhone: 'भेजने वाले का फ़ोन:',
    placeOfJob: 'काम की जगह:',
    dateTime: 'तारीख और समय:',
    pay: 'वेतन:',
    peopleNeeded: 'ज़रूरी लोग:',
    description: 'विवरण:',
    noDescription: 'कोई विवरण नहीं',
    openInMaps: 'मैप्स में दिशा देखें (Directions)',
    callSender: 'कॉल करें',
    messageSender: 'मैसेज भेजें',
    chooseNegotiate: 'क्या नेगोशिएट करना है चुनें:',
    morePeople: 'ज़्यादा लोग',
    changePay: 'वेतन बदलें',
    dateTimeOption: 'तारीख / समय',
    proposedPeople: 'प्रस्तावित लोग',
    proposedPay: 'प्रस्तावित वेतन प्रति व्यक्ति (₹)',
    newDate: 'नई तारीख',
    newTime: 'नया समय',
    optionalNote: 'भेजने वाले के लिए अतिरिक्त नोट',
    notePlaceholder: 'अतिरिक्त जानकारी लिखें...',
    sending: 'भेजा जा रहा है...',
    sendNegotiation: 'नेगोशिएशन मैसेज भेजें',
    negotiationSentAlert: 'नेगोशिएशन मैसेज भेज दिया गया है!',
  },
  gu: {
    requests: 'રિક્વેસ્ટ્સ',
    subtitle: 'નવી રિક્વેસ્ટ સૌથી ઉપર • 30 મિનિટમાં જવાબ આપો અથવા નેગોશિએટ કરો',
    active: 'સક્રિય',
    empty: 'અત્યારે કોઈ નવી સીધી જોબ રિક્વેસ્ટ નથી.',
    directRequest: 'સીધી જોબ રિક્વેસ્ટ',
    accept: 'સ્વીકારો',
    reject: 'નકારો',
    negotiate: 'નેગોશિએટ',
    close: 'બંધ કરો',
    timeLeft: 'બાકી સમય:',
    sender: 'મોકલનાર:',
    senderPhone: 'મોકલનારનો ફોન:',
    placeOfJob: 'કામનું સ્થળ:',
    dateTime: 'તારીખ અને સમય:',
    pay: 'પગાર:',
    peopleNeeded: 'જરૂરી લોકો:',
    description: 'વિગત:',
    noDescription: 'કોઈ વિગત નથી',
    openInMaps: 'મેપ્સમાં દિશા જુઓ (Directions)',
    callSender: 'કૉલ કરો',
    messageSender: 'મેસેજ મોકલો',
    chooseNegotiate: 'શું નેગોશિએટ કરવું છે તે પસંદ કરો:',
    morePeople: 'વધુ લોકો',
    changePay: 'પગાર બદલો',
    dateTimeOption: 'તારીખ / સમય',
    proposedPeople: 'સૂચવેલ લોકો',
    proposedPay: 'સૂચવેલ પગાર પ્રતિ વ્યક્તિ (₹)',
    newDate: 'નવી તારીખ',
    newTime: 'નવો સમય',
    optionalNote: 'મોકલનાર માટે વધારાની નોંધ',
    notePlaceholder: 'વધારાની માહિતી લખો...',
    sending: 'મોકલી રહ્યું છે...',
    sendNegotiation: 'નેગોશિએટ મેસેજ મોકલો',
    negotiationSentAlert: 'નેગોશિએશન મેસેજ મોકલી દેવામાં આવ્યો છે!',
  },
  mr: {
    requests: 'रिक्वेस्ट्स',
    subtitle: 'नवीन रिक्वेस्ट सर्वात वर • 30 मिनिटांत प्रतिसाद द्या किंवा चर्चा करा',
    active: 'सक्रिय',
    empty: 'सध्या कोणतीही नवीन थेट जॉब रिक्वेस्ट नाही.',
    directRequest: 'थेट जॉब रिक्वेस्ट',
    accept: 'स्वीकारा',
    reject: 'नकारा',
    negotiate: 'चर्चा करा',
    close: 'बंद करा',
    timeLeft: 'उरलेला वेळ:',
    sender: 'पाठवणारे:',
    senderPhone: 'पाठवणाऱ्याचा फोन:',
    placeOfJob: 'कामाचे ठिकाण:',
    dateTime: 'तारीख आणि वेळ:',
    pay: 'मानधन:',
    peopleNeeded: 'आवश्यक माणसे:',
    description: 'तपशील:',
    noDescription: 'तपशील उपलब्ध नाही',
    openInMaps: 'मॅप्समध्ये दिशा पहा (Directions)',
    callSender: 'कॉल करा',
    messageSender: 'मेसेज पाठवा',
    chooseNegotiate: 'काय बदलायचे आहे ते निवडा:',
    morePeople: 'अधिक माणसे',
    changePay: 'मानधन बदला',
    dateTimeOption: 'तारीख / वेळ',
    proposedPeople: 'सुचवलेली माणसे',
    proposedPay: 'सुचवलेले मानधन प्रति व्यक्ती (₹)',
    newDate: 'नवीन तारीख',
    newTime: 'नवीन वेळ',
    optionalNote: 'पाठवणाऱ्यासाठी अतिरिक्त टीप',
    notePlaceholder: 'अतिरिक्त माहिती लिहा...',
    sending: 'पाठवत आहे...',
    sendNegotiation: 'मेसेज पाठवा',
    negotiationSentAlert: 'मेसेज पाठवला गेला आहे!',
  },
  ta: {
    requests: 'கோரிக்கைகள்',
    subtitle: 'புதிய கோரிக்கைகள் முதலில் • 30 நிமிடங்களில் பதிலளிக்கவும் அல்லது பேசுங்கள்',
    active: 'செயலில்',
    empty: 'இப்போது புதிய நேரடி வேலை கோரிக்கைகள் இல்லை.',
    directRequest: 'நேரடி வேலை கோரிக்கை',
    accept: 'ஏற்கவும்',
    reject: 'நிராகரிக்கவும்',
    negotiate: 'பேசவும்',
    close: 'மூடு',
    timeLeft: 'மீதமுள்ள நேரம்:',
    sender: 'அனுப்புநர்:',
    senderPhone: 'அனுப்புநர் எண்:',
    placeOfJob: 'வேலை இடம்:',
    dateTime: 'தேதி & நேரம்:',
    pay: 'ஊதியம்:',
    peopleNeeded: 'தேவையான நபர்கள்:',
    description: 'விவரம்:',
    noDescription: 'விவரம் இல்லை',
    openInMaps: 'மேப்ஸில் வழி காண்க (Directions)',
    callSender: 'அழைக்கவும்',
    messageSender: 'செய்தி அனுப்பு',
    chooseNegotiate: 'எதை மாற்ற வேண்டும் எனத் தேர்ந்தெடுக்கவும்:',
    morePeople: 'கூடுதல் நபர்கள்',
    changePay: 'ஊதியம் மாற்று',
    dateTimeOption: 'தேதி / நேரம்',
    proposedPeople: 'பரிந்துரைத்த நபர்கள்',
    proposedPay: 'பரிந்துரைத்த ஊதியம் (₹)',
    newDate: 'புதிய தேதி',
    newTime: 'புதிய நேரம்',
    optionalNote: 'கூடுதல் குறிப்பு',
    notePlaceholder: 'கூடுதல் விவரம் எழுதவும்...',
    sending: 'அனுப்புகிறது...',
    sendNegotiation: 'செய்தி அனுப்பவும்',
    negotiationSentAlert: 'செய்தி அனுப்பப்பட்டது!',
  },
  te: {
    requests: 'రిక్వెస్ట్‌లు',
    subtitle: 'కొత్త రిక్వెస్ట్‌లు పైన • 30 నిమిషాల్లో స్పందించండి లేదా చర్చించండి',
    active: 'యాక్టివ్',
    empty: 'ప్రస్తుతం కొత్త డైరెక్ట్ జాబ్ రిక్వెస్ట్‌లు లేవు.',
    directRequest: 'డైరెక్ట్ జాబ్ రిక్వెస్ట్',
    accept: 'అంగీకరించండి',
    reject: 'తిరస్కరించండి',
    negotiate: 'చర్చించండి',
    close: 'మూసివేయండి',
    timeLeft: 'మిగిలిన సమయం:',
    sender: 'పంపినవారు:',
    senderPhone: 'ఫోన్ నంబర్:',
    placeOfJob: 'పని స్థలం:',
    dateTime: 'తేదీ & సమయం:',
    pay: 'చెల్లింపు:',
    peopleNeeded: 'కావలసిన వ్యక్తులు:',
    description: 'వివరాలు:',
    noDescription: 'వివరాలు లేవు',
    openInMaps: 'మ్యాప్స్‌లో దిశ చూడండి (Directions)',
    callSender: 'కాల్ చేయండి',
    messageSender: 'మెసేజ్ పంపండి',
    chooseNegotiate: 'ఏమి మార్చాలో ఎంచుకోండి:',
    morePeople: 'మరింత మంది',
    changePay: 'చెల్లింపు మార్చండి',
    dateTimeOption: 'తేదీ / సమయం',
    proposedPeople: 'సూచించిన వ్యక్తులు',
    proposedPay: 'సూచించిన చెల్లింపు (₹)',
    newDate: 'కొత్త తేదీ',
    newTime: 'కొత్త సమయం',
    optionalNote: 'అదనపు గమనిక',
    notePlaceholder: 'అదనపు వివరాలు రాయండి...',
    sending: 'పంపుతోంది...',
    sendNegotiation: 'మెసేజ్ పంపండి',
    negotiationSentAlert: 'మెసేజ్ పంపబడింది!',
  },
  bn: {
    requests: 'রিকোয়েস্ট',
    subtitle: 'নতুন রিকোয়েস্ট উপরে • ৩০ মিনিটের মধ্যে সাড়া দিন বা আলোচনা করুন',
    active: 'সক্রিয়',
    empty: 'এখন কোনো নতুন সরাসরি কাজের রিকোয়েস্ট নেই।',
    directRequest: 'সরাসরি কাজের রিকোয়েস্ট',
    accept: 'গ্রহণ করুন',
    reject: 'প্রত্যাখ্যান করুন',
    negotiate: 'আলোচনা করুন',
    close: 'বন্ধ করুন',
    timeLeft: 'বাকি সময়:',
    sender: 'প্রেরক:',
    senderPhone: 'প্রেরকের ফোন:',
    placeOfJob: 'কাজের স্থান:',
    dateTime: 'তারিখ ও সময়:',
    pay: 'বেতন:',
    peopleNeeded: 'প্রয়োজনীয় লোক:',
    description: 'বিবরণ:',
    noDescription: 'কোনো বিবরণ নেই',
    openInMaps: 'ম্যাপে দিকনির্দেশ দেখুন (Directions)',
    callSender: 'কল করুন',
    messageSender: 'মেসেজ পাঠান',
    chooseNegotiate: 'কী পরিবর্তন করতে চান তা বেছে নিন:',
    morePeople: 'আরও লোক',
    changePay: 'বেতন পরিবর্তন',
    dateTimeOption: 'তারিখ / সময়',
    proposedPeople: 'প্রস্তাবিত লোক',
    proposedPay: 'প্রস্তাবিত বেতন (₹)',
    newDate: 'নতুন তারিখ',
    newTime: 'নতুন সময়',
    optionalNote: 'অতিরিক্ত নোট',
    notePlaceholder: 'অতিরিক্ত তথ্য লিখুন...',
    sending: 'পাঠানো হচ্ছে...',
    sendNegotiation: 'মেসেজ পাঠান',
    negotiationSentAlert: 'মেসেজ পাঠানো হয়েছে!',
  },
  pa: {
    requests: 'ਰਿਕਵੈਸਟਾਂ',
    subtitle: 'ਨਵੀਆਂ ਰਿਕਵੈਸਟਾਂ ਸਭ ਤੋਂ ਉੱਪਰ • 30 ਮਿੰਟਾਂ ਵਿੱਚ ਜਵਾਬ ਦਿਓ ਜਾਂ ਗੱਲਬਾਤ ਕਰੋ',
    active: 'ਸਰਗਰਮ',
    empty: 'ਹੁਣੇ ਕੋਈ ਨਵੀਂ ਸਿੱਧੀ ਜੌਬ ਰਿਕਵੈਸਟ ਨਹੀਂ ਹੈ।',
    directRequest: 'ਸਿੱਧੀ ਜੌਬ ਰਿਕਵੈਸਟ',
    accept: 'ਮਨਜ਼ੂਰ ਕਰੋ',
    reject: 'ਰੱਦ ਕਰੋ',
    negotiate: 'ਗੱਲਬਾਤ ਕਰੋ',
    close: 'ਬੰਦ ਕਰੋ',
    timeLeft: 'ਬਚਿਆ ਸਮਾਂ:',
    sender: 'ਭੇਜਣ ਵਾਲਾ:',
    senderPhone: 'ਭੇਜਣ ਵਾਲੇ ਦਾ ਫ਼ੋਨ:',
    placeOfJob: 'ਕੰਮ ਦੀ ਥਾਂ:',
    dateTime: 'ਤਾਰੀਖ ਅਤੇ ਸਮਾਂ:',
    pay: 'ਤਨਖ਼ਾਹ:',
    peopleNeeded: 'ਲੋੜੀਂਦੇ ਲੋਕ:',
    description: 'ਵੇਰਵਾ:',
    noDescription: 'ਕੋਈ ਵੇਰਵਾ ਨਹੀਂ',
    openInMaps: 'ਮੈਪਸ ਵਿੱਚ ਦਿਸ਼ਾ ਦੇਖੋ (Directions)',
    callSender: 'ਕਾਲ ਕਰੋ',
    messageSender: 'ਮੈਸੇਜ ਭੇਜੋ',
    chooseNegotiate: 'ਕੀ ਬਦਲਣਾ ਹੈ ਚੁਣੋ:',
    morePeople: 'ਵੱਧ ਲੋਕ',
    changePay: 'ਤਨਖ਼ਾਹ ਬਦਲੋ',
    dateTimeOption: 'ਤਾਰੀਖ / ਸਮਾਂ',
    proposedPeople: 'ਸੁਝਾਏ ਲੋਕ',
    proposedPay: 'ਸੁਝਾਈ ਤਨਖ਼ਾਹ (₹)',
    newDate: 'ਨਵੀਂ ਤਾਰੀਖ',
    newTime: 'ਨਵਾਂ ਸਮਾਂ',
    optionalNote: 'ਵਾਧੂ ਨੋਟ',
    notePlaceholder: 'ਵਾਧੂ ਜਾਣਕਾਰੀ ਲਿਖੋ...',
    sending: 'ਭੇਜਿਆ ਜਾ ਰਿਹਾ ਹੈ...',
    sendNegotiation: 'ਮੈਸੇਜ ਭੇਜੋ',
    negotiationSentAlert: 'ਮੈਸੇਜ ਭੇਜ ਦਿੱਤਾ ਗਿਆ ਹੈ!',
  },
};

type WorkerJobRequestsPanelProps = {
  currentUserId?: string;
  refreshKey?: number;
  lang?: AppLanguage;
  onUpdated?: () => void;
  onOpenChat?: (
    targetUser: { id: string; full_name?: string; phone?: string },
    prefillText?: string
  ) => void;
};

type NegotiateOption = 'people' | 'pay' | 'datetime' | null;

export default function WorkerJobRequestsPanel({
  currentUserId,
  refreshKey = 0,
  lang = 'en',
  onUpdated,
  onOpenChat,
}: WorkerJobRequestsPanelProps) {
  const tr = (key: string): string => PANEL_TEXT[lang]?.[key] || PANEL_TEXT.en[key] || key;

  const [requests, setRequests] = useState<any[]>([]);
  const [senderNames, setSenderNames] = useState<Record<string, { full_name: string; phone?: string }>>({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const expiringIdsRef = useRef<Set<string>>(new Set());

  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [negotiateMode, setNegotiateMode] = useState<NegotiateOption>(null);
  const [proposedPeople, setProposedPeople] = useState<number>(1);
  const [proposedPay, setProposedPay] = useState<string>('500');
  const [proposedDate, setProposedDate] = useState<string>('');
  const [proposedTime, setProposedTime] = useState<string>('09:00');
  const [negotiateNote, setNegotiateNote] = useState<string>('');
  const [sendingNegotiation, setSendingNegotiation] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('jobs')
        .select('*')
        .eq('status', 'pending_provider')
        .order('created_at', { ascending: false });

      if (error) throw error;
      const list = (data || []).filter((j: any) =>
        currentUserId ? String(j.target_provider_id) === String(currentUserId) : true
      );

      setRequests(list);

      const hirerIds = Array.from(
        new Set(list.map((j: any) => String(j.hirer_id || '')).filter(Boolean))
      );

      if (hirerIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, phone')
          .in('id', hirerIds);

        const map: Record<string, { full_name: string; phone?: string }> = {};
        (profilesData || []).forEach((p: any) => {
          map[String(p.id)] = {
            full_name: p.full_name || 'Hirer',
            phone: p.phone || '',
          };
        });
        setSenderNames(map);
      }
    } catch {
      // ignore if table not ready
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId, refreshKey]);

  const getRemainingMs = (job: any) => {
    const createdTime = job?.created_at ? new Date(job.created_at).getTime() : nowMs;
    return Math.max(0, createdTime + THIRTY_MIN_MS - nowMs);
  };

  const formatCountdown = (remainingMs: number) => {
    const totalSeconds = Math.floor(remainingMs / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  useEffect(() => {
    if (requests.length === 0) return;

    const expiredJobs = requests.filter((job) => {
      const createdTime = job?.created_at ? new Date(job.created_at).getTime() : nowMs;
      const rem = Math.max(0, createdTime + THIRTY_MIN_MS - nowMs);
      return rem <= 0 && !expiringIdsRef.current.has(String(job.id));
    });

    if (expiredJobs.length === 0) return;

    expiredJobs.forEach((j) => expiringIdsRef.current.add(String(j.id)));

    (async () => {
      for (const job of expiredJobs) {
        await supabase
          .from('jobs')
          .update({
            status: 'auto_cancelled',
            expired_at: new Date().toISOString(),
          })
          .eq('id', job.id);
      }
      setRequests((prev) =>
        prev.filter((j) => !expiringIdsRef.current.has(String(j.id)))
      );
      if (selectedRequest && expiringIdsRef.current.has(String(selectedRequest.id))) {
        setSelectedRequest(null);
      }
      onUpdated?.();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowMs, requests, selectedRequest]);

  const handleAction = async (job: any, status: 'accepted' | 'rejected') => {
    const { error } = await supabase
      .from('jobs')
      .update({
        status: status === 'accepted' ? 'scheduled' : 'rejected',
      })
      .eq('id', job.id);

    if (error) {
      setStatusNote(error.message);
      return;
    }

    if (status === 'accepted' && currentUserId) {
      const { data: existingApp } = await supabase
        .from('applications')
        .select('id')
        .eq('job_id', job.id)
        .eq('worker_id', currentUserId)
        .maybeSingle();

      if (!existingApp) {
        await supabase.from('applications').insert({
          job_id: job.id,
          worker_id: currentUserId,
          status: 'scheduled',
        });
      }
    }

    if (selectedRequest?.id === job.id) {
      setSelectedRequest(null);
      setNegotiateMode(null);
    }

    setStatusNote(
      status === 'accepted'
        ? 'Request accepted and added to your schedule.'
        : 'Request declined.'
    );
    await loadRequests();
    onUpdated?.();
  };

  const openRequestDetail = (req: any) => {
    setSelectedRequest(req);
    setNegotiateMode(null);
    setProposedPeople(Number(req.people_needed) || 1);
    setProposedPay(String(req.pay_per_person || 500));
    setProposedDate(req.work_date || '');
    setProposedTime(req.work_time || '09:00');
    setNegotiateNote('');
  };

  const handleSendNegotiationMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !negotiateMode) return;

    setSendingNegotiation(true);
    try {
      const senderInfo = senderNames[String(selectedRequest.hirer_id)] || {
        full_name: 'Hirer',
        phone: '',
      };

      const cleanPeople = Math.max(1, Number(proposedPeople) || selectedRequest.people_needed || 1);
      const cleanPay = Math.max(0, Number(proposedPay) || selectedRequest.pay_per_person || 0);

      let summaryLine = '';
      if (negotiateMode === 'people') {
        summaryLine = `Negotiate (${selectedRequest.job_type}): Need ${cleanPeople} people instead of ${selectedRequest.people_needed || 1}.`;
      } else if (negotiateMode === 'pay') {
        summaryLine = `Negotiate (${selectedRequest.job_type}): Proposed pay ₹${cleanPay}/person (was ₹${selectedRequest.pay_per_person || 0}).`;
      } else if (negotiateMode === 'datetime') {
        summaryLine = `Negotiate (${selectedRequest.job_type}): Proposed Date ${proposedDate || selectedRequest.work_date} at ${proposedTime || selectedRequest.work_time}.`;
      }

      const fullMessage = negotiateNote.trim()
        ? `${summaryLine} Note: ${negotiateNote.trim()}`
        : summaryLine;

      if (currentUserId && selectedRequest.hirer_id) {
        await supabase.from('messages').insert({
          sender_id: currentUserId,
          receiver_id: String(selectedRequest.hirer_id),
          body: fullMessage,
        });
      }

      await supabase
        .from('jobs')
        .update({
          proposed_people: cleanPeople,
          proposed_pay: cleanPay,
          proposed_date: proposedDate || selectedRequest.work_date || null,
          proposed_time: proposedTime || selectedRequest.work_time || null,
          provider_note: fullMessage,
        })
        .eq('id', selectedRequest.id);

      setStatusNote(tr('negotiationSentAlert'));
      setNegotiateMode(null);
      setSelectedRequest(null);
      if (onOpenChat && selectedRequest.hirer_id) {
        onOpenChat(
          {
            id: String(selectedRequest.hirer_id),
            full_name: senderInfo.full_name,
            phone: senderInfo.phone,
          },
          fullMessage
        );
      }
      await loadRequests();
      onUpdated?.();
    } catch (err: unknown) {
      setStatusNote(err instanceof Error ? err.message : 'Error sending negotiation.');
    } finally {
      setSendingNegotiation(false);
    }
  };

  if (loading && requests.length === 0) return null;

  return (
    <section className="space-y-3 rounded-3xl bg-white dark:bg-slate-900 p-4 text-slate-900 dark:text-slate-100 border border-slate-200/70 dark:border-slate-800 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-black">{tr('requests')}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{tr('subtitle')}</p>
        </div>
        <span className="rounded-full bg-[#F2F5F9] dark:bg-slate-800 text-blue-700 dark:text-sky-300 px-3 py-1 text-[11px] font-extrabold whitespace-nowrap shrink-0">
          {requests.length} {tr('active')}
        </span>
      </div>

      {statusNote && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-blue-50 dark:bg-sky-950/50 border border-blue-200 dark:border-sky-500/30 px-3 py-2 text-xs font-bold text-blue-800 dark:text-sky-200">
          <span>{statusNote}</span>
          <button
            type="button"
            onClick={() => setStatusNote(null)}
            className="text-[11px] font-extrabold underline"
          >
            {tr('close')}
          </button>
        </div>
      )}

      {requests.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-3">{tr('empty')}</p>
      ) : (
        <div className="space-y-2.5">
          {requests.map((req) => {
            const remMs = getRemainingMs(req);
            const sender = senderNames[String(req.hirer_id)] || {
              full_name: req.hirer_name || 'Hirer',
              phone: req.hirer_phone || '',
            };

            return (
              <div
                key={req.id}
                className="rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 p-3.5 space-y-2.5"
              >
                <div onClick={() => openRequestDetail(req)} className="cursor-pointer space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                      {sender.full_name} • {req.job_type}
                    </p>
                    <span className="rounded-lg bg-amber-100 text-amber-800 px-2 py-0.5 text-[11px] font-black tabular-nums whitespace-nowrap shrink-0">
                      ⏱ {formatCountdown(remMs)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {req.description || tr('directRequest')}
                  </p>

                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className="text-slate-500 dark:text-slate-400">
                      📅 {req.work_date || 'Date TBD'} • {req.work_time || ''}
                    </span>
                    <span className="font-extrabold text-emerald-600">
                      ₹{req.pay_per_person || 0}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleAction(req, 'accepted')}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold transition"
                  >
                    {tr('accept')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(req, 'rejected')}
                    className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold transition"
                  >
                    {tr('reject')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-5 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black">{selectedRequest.job_type}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {tr('timeLeft')}{' '}
                  <strong className="text-amber-600 tabular-nums">
                    {formatCountdown(getRemainingMs(selectedRequest))}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedRequest(null);
                  setNegotiateMode(null);
                }}
                className="rounded-full bg-[#F2F5F9] dark:bg-slate-800 px-3 py-1 text-xs font-bold"
              >
                {tr('close')}
              </button>
            </div>

            {(() => {
              const sender = senderNames[String(selectedRequest.hirer_id)] || {
                full_name: selectedRequest.hirer_name || 'Hirer',
                phone: selectedRequest.hirer_phone || '',
              };
              const mapsUrl = buildGoogleMapsDirectionsUrl(selectedRequest);

              return (
                <>
                  <div className="rounded-2xl bg-[#F6F8FB] dark:bg-slate-950 p-3.5 text-xs space-y-1.5">
                    <p><strong>{tr('sender')}</strong> {sender.full_name}</p>
                    {sender.phone && <p><strong>{tr('senderPhone')}</strong> {sender.phone}</p>}
                    <p><strong>{tr('placeOfJob')}</strong> {selectedRequest.location_name || 'Nearby Area'}</p>
                    <p><strong>{tr('dateTime')}</strong> {selectedRequest.work_date || 'N/A'} • {selectedRequest.work_time || 'N/A'}</p>
                    <p><strong>{tr('pay')}</strong> ₹{selectedRequest.pay_per_person || 0}</p>
                    <p><strong>{tr('peopleNeeded')}</strong> {selectedRequest.people_needed || 1}</p>
                    <p><strong>{tr('description')}</strong> {selectedRequest.description || tr('noDescription')}</p>
                  </div>

                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-center text-xs font-extrabold transition"
                    >
                      🗺️ {tr('openInMaps')}
                    </a>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    {sender.phone ? (
                      <a
                        href={`tel:${sender.phone}`}
                        className="py-2.5 rounded-xl bg-[#F2F5F9] dark:bg-slate-800 text-center text-xs font-extrabold"
                      >
                        📞 {tr('callSender')}
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="py-2.5 rounded-xl bg-[#F2F5F9] dark:bg-slate-800 opacity-50 text-xs font-extrabold"
                      >
                        📞 {tr('callSender')}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (onOpenChat && selectedRequest.hirer_id) {
                          onOpenChat({
                            id: String(selectedRequest.hirer_id),
                            full_name: sender.full_name,
                            phone: sender.phone,
                          });
                        }
                      }}
                      className="py-2.5 rounded-xl bg-[#F2F5F9] dark:bg-slate-800 text-xs font-extrabold"
                    >
                      💬 {tr('messageSender')}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleAction(selectedRequest, 'accepted')}
                      className="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold"
                    >
                      {tr('accept')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(selectedRequest, 'rejected')}
                      className="py-2.5 rounded-xl bg-rose-600 text-white text-xs font-extrabold"
                    >
                      {tr('reject')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setNegotiateMode((prev) => (prev ? null : 'pay'))}
                      className="py-2.5 rounded-xl bg-amber-600 text-white text-xs font-extrabold"
                    >
                      {tr('negotiate')}
                    </button>
                  </div>

                  {negotiateMode && (
                    <form
                      onSubmit={handleSendNegotiationMessage}
                      className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 p-3.5 space-y-3"
                    >
                      <p className="text-xs font-extrabold">{tr('chooseNegotiate')}</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setNegotiateMode('people')}
                          className={`py-2 px-2 rounded-xl text-[11px] font-extrabold ${
                            negotiateMode === 'people'
                              ? 'bg-blue-600 text-white'
                              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {tr('morePeople')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setNegotiateMode('pay')}
                          className={`py-2 px-2 rounded-xl text-[11px] font-extrabold ${
                            negotiateMode === 'pay'
                              ? 'bg-blue-600 text-white'
                              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {tr('changePay')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setNegotiateMode('datetime')}
                          className={`py-2 px-2 rounded-xl text-[11px] font-extrabold ${
                            negotiateMode === 'datetime'
                              ? 'bg-blue-600 text-white'
                              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {tr('dateTimeOption')}
                        </button>
                      </div>

                      {negotiateMode === 'people' && (
                        <div>
                          <label className="block text-[11px] font-bold mb-1">{tr('proposedPeople')}</label>
                          <input
                            type="number"
                            min={1}
                            value={proposedPeople}
                            onChange={(e) => setProposedPeople(Number(e.target.value))}
                            className="w-full rounded-xl bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                          />
                        </div>
                      )}

                      {negotiateMode === 'pay' && (
                        <div>
                          <label className="block text-[11px] font-bold mb-1">{tr('proposedPay')}</label>
                          <input
                            type="number"
                            min={1}
                            value={proposedPay}
                            onChange={(e) => setProposedPay(e.target.value)}
                            className="w-full rounded-xl bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                          />
                        </div>
                      )}

                      {negotiateMode === 'datetime' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-bold mb-1">{tr('newDate')}</label>
                            <input
                              type="date"
                              value={proposedDate}
                              onChange={(e) => setProposedDate(e.target.value)}
                              className="w-full rounded-xl bg-white dark:bg-slate-800 px-2.5 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold mb-1">{tr('newTime')}</label>
                            <input
                              type="time"
                              value={proposedTime}
                              onChange={(e) => setProposedTime(e.target.value)}
                              className="w-full rounded-xl bg-white dark:bg-slate-800 px-2.5 py-2 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] font-bold mb-1">{tr('optionalNote')}</label>
                        <input
                          type="text"
                          value={negotiateNote}
                          onChange={(e) => setNegotiateNote(e.target.value)}
                          placeholder={tr('notePlaceholder')}
                          className="w-full rounded-xl bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={sendingNegotiation}
                        className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold"
                      >
                        {sendingNegotiation ? tr('sending') : tr('sendNegotiation')}
                      </button>
                    </form>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}
