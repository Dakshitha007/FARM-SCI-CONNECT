import type { LanguageCode } from './types';

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  ta: 'தமிழ்',
  te: 'తెలుగు',
  hi: 'हिन्दी',
};

export interface Dictionary {
  appName: string;
  tagline: string;
  navProcess: string;
  navMap: string;
  navSeeds: string;
  navCommunity: string;
  signInJoin: string;
  signOut: string;
  offlineBanner: string;
  syncNow: string;
  voiceRead: string;
  voiceStop: string;
  voiceUnavailable: string;
  sampleBadge: string;
  unverifiedWarning: string;
  processTitle: string;
  stages: { step: string; title: string; desc: string }[];
  farmerQuickActions: {
    observe: string;
    pest: string;
    weather: string;
    seeds: string;
    innovations: string;
    challenges: string;
    contributions: string;
    feedback: string;
    map: string;
    recognition: string;
  };
  metrics: {
    totalObs: string;
    verified: string;
    pending: string;
    challengesJoined: string;
    feedbackReceived: string;
  };
  dashboards: {
    farmerTitle: string;
    extensionTitle: string;
    researcherTitle: string;
    adminTitle: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Dictionary> = {
  en: {
    appName: 'FARM-SCI Connect',
    tagline: "Every Farmer's Observation Matters.",
    navProcess: 'Process',
    navMap: 'Knowledge Map',
    navSeeds: 'Seed Library',
    navCommunity: 'Community',
    signInJoin: 'Sign In / Join',
    signOut: 'Sign Out',
    offlineBanner: 'Offline mode active — drafts and new reports save locally and sync automatically when reconnected.',
    syncNow: 'Sync Queued Items',
    voiceRead: 'Listen to Instructions',
    voiceStop: 'Stop Voice',
    voiceUnavailable: 'Voice synthesis is not available on this device browser.',
    sampleBadge: 'Sample Demonstration Record',
    unverifiedWarning: 'Unverified Farmer Report — Not yet confirmed as a pest outbreak by Extension/Research review.',
    processTitle: 'Five-Stage Citizen Science Process',
    stages: [
      { step: '01', title: 'Observe', desc: 'Farmers spot crop growth patterns, pests, soil changes, weather shifts, or local innovations in their fields.' },
      { step: '02', title: 'Record', desc: 'Farmers capture photos and structured field notes—even offline—using simple multilingual forms.' },
      { step: '03', title: 'Validate', desc: 'Extension professionals and researchers review photos, request details, and verify submissions.' },
      { step: '04', title: 'Analyse', desc: 'Researchers study collective village patterns, climate variance, and crop performance across regions.' },
      { step: '05', title: 'Share', desc: 'Verified findings, advisories, and seed knowledge are communicated back to farming communities.' },
    ],
    farmerQuickActions: {
      observe: 'Submit Field Observation',
      pest: 'Report Pest & Disease',
      weather: 'Record Weather Observation',
      seeds: 'Document Traditional Seeds',
      innovations: 'Share Farmer Innovation',
      challenges: 'Participate in Research Challenges',
      contributions: 'View My Contributions & Drafts',
      feedback: 'View Expert Feedback',
      map: 'Explore Village Knowledge Map',
      recognition: 'Contributor Profile & Certificates',
    },
    metrics: {
      totalObs: 'Total Observations',
      verified: 'Verified Contributions',
      pending: 'Pending Review',
      challengesJoined: 'Research Challenges',
      feedbackReceived: 'Expert Feedback',
    },
    dashboards: {
      farmerTitle: 'Farmer Citizen Science Hub',
      extensionTitle: 'Extension Validation Workspace',
      researcherTitle: 'Agricultural Research & Analytics',
      adminTitle: 'Platform Administration',
    },
  },
  ta: {
    appName: 'FARM-SCI Connect',
    tagline: 'ஒவ்வொரு விவசாயியின் களப் பார்வையும் முக்கியமானது.',
    navProcess: 'செயல்முறை',
    navMap: 'கிராம அறிவு வரைபடம்',
    navSeeds: 'பாரம்பரிய விதைகள்',
    navCommunity: 'விவசாய சமூக பகிர்வு',
    signInJoin: 'உள்நுழைய / சேர',
    signOut: 'வெளியேறு',
    offlineBanner: 'ஆஃப்லைன் நிலை — உங்கள் பதிவுகள் சாதனத்தில் சேமிக்கப்பட்டு இணையம் வந்ததும் தானாக பதிவேற்றப்படும்.',
    syncNow: 'இப்போது ஒத்திசை',
    voiceRead: 'வழிகாட்டுதலைக் கேளுங்கள்',
    voiceStop: 'குரலை நிறுத்து',
    voiceUnavailable: 'இந்த உலாவியில் தமிழ் குரல் வசதி கிடைக்கவில்லை.',
    sampleBadge: 'மாதிரி செயல்விளக்கப் பதிவு',
    unverifiedWarning: 'சரிபார்க்கப்படாத விவசாயி அறிக்கை — வேளாண் விரிவாக்க நிபுணர் ஆய்வுக்குப் பிறகே உறுதிப்படுத்தப்படும்.',
    processTitle: 'ஐந்து நிலை குடிமக்கள் அறிவியல் செயல்முறை',
    stages: [
      { step: '01', title: 'உற்றுநோக்குதல் (Observe)', desc: 'விவசாயிகள் வயலில் பயிர் வளர்ச்சி, பூச்சிகள், மண் மாற்றம், வானிலை மற்றும் புதிய முயற்சிகளை கவனிக்கின்றனர்.' },
      { step: '02', title: 'பதிவு செய்தல் (Record)', desc: 'புகைப்படங்கள் மற்றும் வயல் குறிப்புகளை இணையம் இல்லாமலும் எளிய மொழியில் பதிவு செய்கின்றனர்.' },
      { step: '03', title: 'சரிபார்த்தல் (Validate)', desc: 'வேளாண் விரிவாக்க அலுவலர்கள் மற்றும் ஆய்வாளர்கள் புகைப்படங்களை ஆய்வு செய்து உறுதிப்படுத்துகின்றனர்.' },
      { step: '04', title: 'பகுப்பாய்வு (Analyse)', desc: 'ஆய்வாளர்கள் கிராம அளவிலான தரவுகளை ஒன்றிணைத்து பயிர் மற்றும் வானிலை மாற்றங்களை ஆராய்கின்றனர்.' },
      { step: '05', title: 'பகிர்தல் (Share)', desc: 'உறுதிப்படுத்தப்பட்ட ஆலோசனைகள் மற்றும் ஆய்வு முடிவுகள் மீண்டும் விவசாயிகளுக்கு வழங்கப்படுகின்றன.' },
    ],
    farmerQuickActions: {
      observe: 'வயல் கண்காணிப்பு பதிவு செய்',
      pest: 'பூச்சி & நோய் அறிக்கை',
      weather: 'வானிலை பதிவு செய்',
      seeds: 'பாரம்பரிய விதை ஆவணம்',
      innovations: 'விவசாயி கண்டுபிடிப்பை பகிர்',
      challenges: 'ஆய்வு சவால்களில் பங்கேற்க',
      contributions: 'எனது பதிவுகள் & வரைவுகள்',
      feedback: 'நிபுணர் ஆலோசனைகளைப் பார்',
      map: 'கிராம அறிவு வரைபடம் பார்',
      recognition: 'பங்களிப்பு சான்றிதழ் & சுயவிவரம்',
    },
    metrics: {
      totalObs: 'மொத்த பதிவுகள்',
      verified: 'உறுதிப்படுத்தப்பட்டவை',
      pending: 'ஆய்வில் உள்ளவை',
      challengesJoined: 'ஆய்வு சவால்கள்',
      feedbackReceived: 'நிபுணர் கருத்துகள்',
    },
    dashboards: {
      farmerTitle: 'விவசாயி குடிமக்கள் அறிவியல் மையம்',
      extensionTitle: 'வேளாண் விரிவாக்க சரிபார்ப்பு மையம்',
      researcherTitle: 'வேளாண் ஆய்வு & தரவு பகுப்பாய்வு',
      adminTitle: 'தள நிர்வாகப் பிரிவு',
    },
  },
  te: {
    appName: 'FARM-SCI Connect',
    tagline: 'ప్రతి రైతు పరిశీలన ముఖ్యమైనది.',
    navProcess: 'విధానం',
    navMap: 'గ్రామ జ్ఞాన పటం',
    navSeeds: 'విత్తన భాండాగారం',
    navCommunity: 'సమాజం',
    signInJoin: 'లాగిన్ / చేరండి',
    signOut: 'లాగ్ అవుట్',
    offlineBanner: 'ఆఫ్‌లైన్ మోడ్ — మీ నమోదులు ఫోన్‌లో సేవ్ అవుతాయి, నెట్‌వర్క్ వచ్చినప్పుడు పంపబడతాయి.',
    syncNow: 'ఇప్పుడు సింక్ చేయండి',
    voiceRead: 'సూచనలు వినండి',
    voiceStop: 'వాయిస్ ఆపండి',
    voiceUnavailable: 'ఈ బ్రౌజర్‌లో తెలుగు వాయిస్ సదుపాయం అందుబాటులో లేదు.',
    sampleBadge: 'నమూనా ప్రదర్శన రికార్డు',
    unverifiedWarning: 'ధృవీకరించని రైతు నివేదిక — నిపుణుల పరిశీలన తర్వాత మాత్రమే నిర్ధారించబడుతుంది.',
    processTitle: 'ఐదు దశల సిటిజన్ సైన్స్ విధానం',
    stages: [
      { step: '01', title: 'పరిశీలించండి (Observe)', desc: 'రైతులు పొలంలో పంట పెరుగుదల, తెగుళ్లు, వాతావరణ మార్పులు మరియు స్థానిక పద్ధతులను గమనిస్తారు.' },
      { step: '02', title: 'నమోదు చేయండి (Record)', desc: 'ఫోటోలు మరియు పొలం వివరాలను ఇంటర్నెట్ లేకపోయినా సులభంగా నమోదు చేస్తారు.' },
      { step: '03', title: 'ధృవీకరించండి (Validate)', desc: 'వ్యవసాయ విస్తరణ నిపుణులు మరియు శాస్త్రవేత్తలు ఫోటోలను పరిశీలించి నిర్ధారిస్తారు.' },
      { step: '04', title: 'విశ్లేషించండి (Analyse)', desc: 'శాస్త్రవేత్తలు వివిధ గ్రామాల డేటాను కలిపి పంటలు మరియు వాతావరణ ధోరణులను విశ్లేషిస్తారు.' },
      { step: '05', title: 'పంచుకోండి (Share)', desc: 'ధృవీకరించిన సలహాలు మరియు పరిశోధన ఫలితాలను తిరిగి రైతులకు అందిస్తారు.' },
    ],
    farmerQuickActions: {
      observe: 'పొలం పరిశీలన పంపండి',
      pest: 'తెగులు & వ్యాధి నివేదిక',
      weather: 'వాతావరణ నమోదు',
      seeds: 'సంప్రదాయ విత్తనాల నమోదు',
      innovations: 'రైతు ఆవిష్కరణ పంచుకోండి',
      challenges: 'పరిశోధన సవాళ్లలో పాల్గొనండి',
      contributions: 'నా నమోదులు & డ్రాఫ్టులు',
      feedback: 'నిపుణుల సూచనలు చూడండి',
      map: 'గ్రామ జ్ఞాన పటం చూడండి',
      recognition: 'రైతు గుర్తింపు & సర్టిఫికెట్',
    },
    metrics: {
      totalObs: 'మొత్తం పరిశీలనలు',
      verified: 'ధృవీకరించినవి',
      pending: 'పరిశీలనలో ఉన్నవి',
      challengesJoined: 'పరిశోధన సవాళ్లు',
      feedbackReceived: 'నిపుణుల సలహాలు',
    },
    dashboards: {
      farmerTitle: 'రైతు సిటిజన్ సైన్స్ కేంద్రం',
      extensionTitle: 'విస్తరణ అధికారి ధృవీకరణ డ్యాష్‌బోర్డ్',
      researcherTitle: 'వ్యవసాయ పరిశోధన & విశ్లేషణ',
      adminTitle: 'ప్లాట్‌ఫారమ్ నిర్వహణ',
    },
  },
  hi: {
    appName: 'FARM-SCI Connect',
    tagline: 'हर किसान का अवलोकन महत्वपूर्ण है।',
    navProcess: 'प्रक्रिया',
    navMap: 'ग्राम ज्ञान मानचित्र',
    navSeeds: 'बीज पुस्तकालय',
    navCommunity: 'समुदाय',
    signInJoin: 'लॉगिन / जुड़ें',
    signOut: 'लॉग आउट',
    offlineBanner: 'ऑफ़लाइन मोड सक्रिय — आपके फॉर्म फ़ोन में सुरक्षित हैं और नेटवर्क आने पर सिंक हो जाएंगे।',
    syncNow: 'अभी सिंक करें',
    voiceRead: 'निर्देश सुनें',
    voiceStop: 'आवाज़ रोकें',
    voiceUnavailable: 'इस ब्राउज़र में वॉइस सुविधा उपलब्ध नहीं है।',
    sampleBadge: 'नमूना प्रदर्शन रिकॉर्ड',
    unverifiedWarning: 'असत्यापित किसान रिपोर्ट — विशेषज्ञ जांच के बाद ही इसे प्रकोप माना जाएगा।',
    processTitle: 'पांच-चरणीय नागरिक विज्ञान प्रक्रिया',
    stages: [
      { step: '01', title: 'निरीक्षण (Observe)', desc: 'किसान खेत में फसल वृद्धि, कीट, मौसम बदलाव और स्थानीय नवाचारों की पहचान करते हैं।' },
      { step: '02', title: 'दर्ज करें (Record)', desc: 'किसान फ़ोटो और खेत के विवरण सरल भाषा में ऑनलाइन या ऑफ़लाइन दर्ज करते हैं।' },
      { step: '03', title: 'सत्यापन (Validate)', desc: 'कृषि विस्तार विशेषज्ञ और शोधकर्ता फ़ोटो की जांच कर जानकारी सत्यापित करते हैं।' },
      { step: '04', title: 'विश्लेषण (Analyse)', desc: 'शोधकर्ता सामूहिक ग्रामीण आंकड़ों का विश्लेषण कर फसल व जलवायु पैटर्न समझते हैं।' },
      { step: '05', title: 'साझा करें (Share)', desc: 'सत्यापित निष्कर्ष, सलाह और पारंपरिक ज्ञान किसानों तक वापस पहुंचाए जाते हैं।' },
    ],
    farmerQuickActions: {
      observe: 'खेत अवलोकन दर्ज करें',
      pest: 'कीट और रोग की रिपोर्ट',
      weather: 'मौसम अवलोकन दर्ज करें',
      seeds: 'पारंपरिक बीज दर्ज करें',
      innovations: 'किसान नवाचार साझा करें',
      challenges: 'अनुसंधान चुनौतियों में भाग लें',
      contributions: 'मेरे योगदान और ड्राफ्ट',
      feedback: 'विशेषज्ञ सुझाव देखें',
      map: 'ग्राम ज्ञान मानचित्र देखें',
      recognition: 'योगदानकर्ता प्रोफ़ाइल और प्रमाणपत्र',
    },
    metrics: {
      totalObs: 'कुल अवलोकन',
      verified: 'सत्यापित योगदान',
      pending: 'समीक्षा लंबित',
      challengesJoined: 'अनुसंधान चुनौतियां',
      feedbackReceived: 'विशेषज्ञ प्रतिक्रिया',
    },
    dashboards: {
      farmerTitle: 'किसान नागरिक विज्ञान केंद्र',
      extensionTitle: 'कृषि विस्तार सत्यापन डैशबोर्ड',
      researcherTitle: 'कृषि अनुसंधान एवं विश्लेषण',
      adminTitle: 'प्लेटफ़ॉर्म प्रशासन',
    },
  },
};

export function speakInstruction(text: string, lang: LanguageCode): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang =
      lang === 'ta'
        ? 'ta-IN'
        : lang === 'te'
        ? 'te-IN'
        : lang === 'hi'
        ? 'hi-IN'
        : 'en-IN';
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopInstruction(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
