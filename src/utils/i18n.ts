export type LanguageCode = 'te' | 'hi' | 'en';

export type Category =
  | 'roads'
  | 'water'
  | 'electricity'
  | 'streetlights'
  | 'sanitation'
  | 'drainage'
  | 'health'
  | 'education'
  | 'other';

export type ComplaintStatus = 'Submitted' | 'Under Review' | 'In Progress' | 'Resolved';

export interface UiStrings {
  appName: string;
  tagline: string;
  navHome: string;
  navTalk: string;
  navTrack: string;
  navAdmin: string;
  tapToSpeak: string;
  startComplaint: string;
  checkStatusByVoice: string;
  chooseLanguage: string;
  phoneLabel: string;
  phonePlaceholder: string;
  consentNote: string;
  simulatedRoutingNote: string;
  browserUnsupportedBanner: string;
  ttsMissingNote: string;
  textFallbackBanner: string;
  offlineBanner: string;
  retrySync: string;
  listening: string;
  speaking: string;
  thinking: string;
  tapMicHint: string;
  typeInstead: string;
  useVoice: string;
  sendText: string;
  textInputPlaceholder: string;
  locationInputPlaceholder: string;
  confirmBtn: string;
  editBtn: string;
  reRecordBtn: string;
  yesBtn: string;
  noBtn: string;
  fixProblemBtn: string;
  fixPlaceBtn: string;
  skipUnknownBtn: string;
  copyId: string;
  copied: string;
  newComplaint: string;
  trackAnother: string;
  departmentLabel: string;
  severityLabel: string;
  reportsCount: string;
  timelineTitle: string;
  adminTitle: string;
  adminBadge: string;
  searchPlaceholder: string;
  allStatuses: string;
  statusNotePlaceholder: string;
  smartAiLabel: string;
  keyNotSetLabel: string;
  smartAiReadyLabel: string;
  stepProblem: string;
  stepPlace: string;
  stepConfirm: string;
  stepDone: string;
  categories: Record<Category, string>;
  statuses: Record<ComplaintStatus, string>;
}

const en: UiStrings = {
  appName: 'PrajaVaani',
  tagline: 'Voice-First Civic Grievance Prototype · India',
  navHome: 'Home',
  navTalk: 'Speak',
  navTrack: 'Track',
  navAdmin: 'Admin',
  tapToSpeak: 'Tap to Start Speaking',
  startComplaint: 'Report a Problem by Voice',
  checkStatusByVoice: 'Check Status by Voice',
  chooseLanguage: 'Choose your language',
  phoneLabel: 'Phone Number (optional, no OTP needed)',
  phonePlaceholder: '10-digit mobile number',
  consentNote: 'Privacy: Only your phone number (optional) and grievance text are stored locally to track your complaint ID.',
  simulatedRoutingNote: 'Prototype note: Department routing is simulated locally for demonstration.',
  browserUnsupportedBanner: 'For voice input, open in Chrome. Text input is active below.',
  ttsMissingNote: 'Voice playback for this language is unavailable on this device — reading on screen.',
  textFallbackBanner: 'Text fallback active — type your answer below anytime.',
  offlineBanner: 'Server unreachable. Your complaint draft is saved on this device.',
  retrySync: 'Retry Submit',
  listening: 'Listening...',
  speaking: 'Speaking...',
  thinking: 'Understanding...',
  tapMicHint: 'Tap microphone to speak',
  typeInstead: 'Type instead',
  useVoice: 'Use voice',
  sendText: 'Send',
  textInputPlaceholder: 'Type your problem here...',
  locationInputPlaceholder: 'Village, street, or landmark...',
  confirmBtn: 'Confirm',
  editBtn: 'Edit',
  reRecordBtn: 'Re-record',
  yesBtn: 'YES, SUBMIT',
  noBtn: 'NO, CHANGE',
  fixProblemBtn: 'Change Problem',
  fixPlaceBtn: 'Change Place',
  skipUnknownBtn: 'Skip (Unknown Place)',
  copyId: 'Copy ID',
  copied: 'Copied!',
  newComplaint: 'Report Another Issue',
  trackAnother: 'Track This Complaint',
  departmentLabel: 'Routed Department (Simulated)',
  severityLabel: 'Priority',
  reportsCount: 'reports',
  timelineTitle: 'Status Timeline',
  adminTitle: 'Officer Demo Console',
  adminBadge: 'Demo Only · No Auth · Simulated Routing',
  searchPlaceholder: 'Search by ID (e.g. PV1001) or 10-digit phone...',
  allStatuses: 'All Statuses',
  statusNotePlaceholder: 'Optional action note...',
  smartAiLabel: 'Smart AI',
  keyNotSetLabel: 'key not set (using built-in classifier)',
  smartAiReadyLabel: 'Gemini connected',
  stepProblem: '1. Problem',
  stepPlace: '2. Place',
  stepConfirm: '3. Confirm',
  stepDone: '4. ID',
  categories: {
    roads: 'Roads',
    water: 'Water Supply',
    electricity: 'Electricity',
    streetlights: 'Streetlights',
    sanitation: 'Sanitation',
    drainage: 'Drainage',
    health: 'Health',
    education: 'Education',
    other: 'Other',
  },
  statuses: {
    Submitted: 'Submitted',
    'Under Review': 'Under Review',
    'In Progress': 'In Progress',
    Resolved: 'Resolved',
  },
};

const te: UiStrings = {
  ...en,
  appName: 'ప్రజావాణి',
  tagline: 'వాయిస్-ఫస్ట్ పౌర ఫిర్యాదుల వేదిక · భారత్',
  navHome: 'హోమ్',
  navTalk: 'మాట్లాడండి',
  navTrack: 'ట్రాక్',
  navAdmin: 'అడ్మిన్',
  tapToSpeak: 'మాట్లాడటానికి నొక్కండి',
  startComplaint: 'వాయిస్ ద్వారా సమస్యను చెప్పండి',
  checkStatusByVoice: 'వాయిస్ ద్వారా స్థితి చూడండి',
  chooseLanguage: 'మీ భాషను ఎంచుకోండి',
  phoneLabel: 'ఫోన్ నంబర్ (ఐచ్ఛికం, OTP అవసరం లేదు)',
  phonePlaceholder: '10-అంకెల మొబైల్ నంబర్',
  consentNote: 'గోప్యత: మీ ఫిర్యాదు IDని ట్రాక్ చేయడానికి మీ ఫోన్ నంబర్ (ఐచ్ఛికం) మరియు ఫిర్యాదు మాత్రమే స్థానికంగా సేవ్ చేయబడతాయి.',
  simulatedRoutingNote: 'ప్రోటోటైప్ గమనిక: విభాగాలకు పంపడం ఈ డెమోలో అనుకరణ మాత్రమే.',
  browserUnsupportedBanner: 'వాయిస్ కోసం Chrome బ్రౌజర్‌లో తెరవండి. కింద టైపింగ్ అందుబాటులో ఉంది.',
  ttsMissingNote: 'ఈ పరికరంలో ఈ భాషకు వాయిస్ ప్లేబ్యాక్ లేదు — స్క్రీన్‌పై చదవండి.',
  textFallbackBanner: 'టెక్స్ట్ మోడ్ సక్రియంగా ఉంది — మీరు కింద టైప్ చేయవచ్చు.',
  offlineBanner: 'సర్వర్ అందుబాటులో లేదు. మీ డ్రాఫ్ట్ ఈ ఫోన్‌లో సేవ్ చేయబడింది.',
  retrySync: 'మళ్లీ ప్రయత్నించండి',
  listening: 'వింటున్నాను...',
  speaking: 'మాట్లాడుతోంది...',
  thinking: 'అర్థం చేసుకుంటోంది...',
  tapMicHint: 'మాట్లాడటానికి మైక్ నొక్కండి',
  typeInstead: 'టైప్ చేయండి',
  useVoice: 'వాయిస్ వాడండి',
  sendText: 'పంపండి',
  textInputPlaceholder: 'మీ సమస్యను ఇక్కడ టైప్ చేయండి...',
  locationInputPlaceholder: 'గ్రామం, వీధి లేదా ల్యాండ్‌మార్క్...',
  confirmBtn: 'నిర్ధారించు',
  editBtn: 'మార్చు',
  reRecordBtn: 'మళ్లీ చెప్పు',
  yesBtn: 'అవును, సమర్పించు',
  noBtn: 'కాదు, మార్చు',
  fixProblemBtn: 'సమస్య మార్చు',
  fixPlaceBtn: 'స్థలం మార్చు',
  skipUnknownBtn: 'వదిలేయండి (తెలియదు)',
  copyId: 'ID కాపీ',
  copied: 'కాపీ అయింది!',
  newComplaint: 'మరో సమస్య చెప్పండి',
  trackAnother: 'స్థితిని ట్రాక్ చేయండి',
  departmentLabel: 'విభాగం (అనుకరణ)',
  severityLabel: 'ప్రాధాన్యత',
  reportsCount: 'ఫిర్యాదులు',
  timelineTitle: 'స్థితి వివరాలు',
  adminTitle: 'అధికారి డెమో కన్సోల్',
  adminBadge: 'డెమో మాత్రమే · లాగిన్ లేదు',
  searchPlaceholder: 'ID (ఉదా. PV1001) లేదా ఫోన్ నంబర్...',
  allStatuses: 'అన్ని స్థితులు',
  statusNotePlaceholder: 'గమనిక (ఐచ్ఛికం)...',
  stepProblem: '1. సమస్య',
  stepPlace: '2. స్థలం',
  stepConfirm: '3. నిర్ధారణ',
  stepDone: '4. ID',
  categories: {
    roads: 'రోడ్లు',
    water: 'తాగునీరు',
    electricity: 'విద్యుత్',
    streetlights: 'వీధి దీపాలు',
    sanitation: 'పారిశుద్ధ్యం',
    drainage: 'డ్రైనేజీ',
    health: 'ఆరోగ్యం',
    education: 'విద్య',
    other: 'ఇతర',
  },
  statuses: {
    Submitted: 'నమోదైంది',
    'Under Review': 'పరిశీలనలో',
    'In Progress': 'పని జరుగుతోంది',
    Resolved: 'పరిష్కరించబడింది',
  },
};

const hi: UiStrings = {
  ...en,
  appName: 'प्रजावाणी',
  tagline: 'वॉयस-फर्स्ट नागरिक शिकायत मंच · भारत',
  navHome: 'होम',
  navTalk: 'बोलें',
  navTrack: 'ट्रैक',
  navAdmin: 'एडमिन',
  tapToSpeak: 'बोलने के लिए दबाएं',
  startComplaint: 'आवाज़ से समस्या दर्ज करें',
  checkStatusByVoice: 'आवाज़ से स्थिति जानें',
  chooseLanguage: 'अपनी भाषा चुनें',
  phoneLabel: 'फ़ोन नंबर (वैकल्पिक, OTP की ज़रूरत नहीं)',
  phonePlaceholder: '10-अंकों का मोबाइल नंबर',
  consentNote: 'गोपनीयता: आपकी शिकायत ID ट्रैक करने के लिए केवल फ़ोन नंबर (वैकल्पिक) और शिकायत स्थानीय रूप से सहेजी जाती है।',
  simulatedRoutingNote: 'प्रोटोटाइप नोट: विभाग रूटिंग इस डेमो में सिमुलेटेड है।',
  browserUnsupportedBanner: 'वॉयस के लिए Chrome में खोलें। नीचे टाइपिंग उपलब्ध है।',
  ttsMissingNote: 'इस डिवाइस पर इस भाषा की आवाज़ उपलब्ध नहीं है — स्क्रीन पर पढ़ें।',
  textFallbackBanner: 'टेक्स्ट मोड सक्रिय है — आप नीचे लिख सकते हैं।',
  offlineBanner: 'सर्वर उपलब्ध नहीं है। आपका ड्राफ्ट डिवाइस में सहेजा गया है।',
  retrySync: 'फिर प्रयास करें',
  listening: 'सुन रहा हूँ...',
  speaking: 'बोल रहा हूँ...',
  thinking: 'समझ रहा हूँ...',
  tapMicHint: 'बोलने के लिए माइक दबाएं',
  typeInstead: 'लिखें',
  useVoice: 'आवाज़ चुनें',
  sendText: 'भेजें',
  textInputPlaceholder: 'अपनी समस्या यहाँ लिखें...',
  locationInputPlaceholder: 'गाँव, गली या पहचान चिह्न...',
  confirmBtn: 'पुष्टि करें',
  editBtn: 'बदलें',
  reRecordBtn: 'फिर बोलें',
  yesBtn: 'हाँ, दर्ज करें',
  noBtn: 'नहीं, बदलें',
  fixProblemBtn: 'समस्या बदलें',
  fixPlaceBtn: 'जगह बदलें',
  skipUnknownBtn: 'छोड़ें (अज्ञात स्थान)',
  copyId: 'ID कॉपी करें',
  copied: 'कॉपी हो गया!',
  newComplaint: 'नई शिकायत दर्ज करें',
  trackAnother: 'स्थिति ट्रैक करें',
  departmentLabel: 'विभाग (सिमुलेटेड)',
  severityLabel: 'प्राथमिकता',
  reportsCount: 'रिपोर्ट्स',
  timelineTitle: 'स्थिति टाइमलाइन',
  adminTitle: 'अधिकारी डेमो कंसोल',
  adminBadge: 'केवल डेमो · बिना लॉगिन',
  searchPlaceholder: 'ID (जैसे PV1001) या फ़ोन नंबर...',
  allStatuses: 'सभी स्थितियाँ',
  statusNotePlaceholder: 'टिप्पणी (वैकल्पिक)...',
  stepProblem: '1. समस्या',
  stepPlace: '2. स्थान',
  stepConfirm: '3. पुष्टि',
  stepDone: '4. ID',
  categories: {
    roads: 'सड़कें',
    water: 'पानी',
    electricity: 'बिजली',
    streetlights: 'स्ट्रीट लाइट',
    sanitation: 'सफाई',
    drainage: 'नाली / सीवर',
    health: 'स्वास्थ्य',
    education: 'शिक्षा',
    other: 'अन्य',
  },
  statuses: {
    Submitted: 'दर्ज हुई',
    'Under Review': 'समीक्षा में',
    'In Progress': 'कार्य प्रगति पर',
    Resolved: 'समाधान हो गया',
  },
};

export const UI_STRINGS: Record<LanguageCode, UiStrings> = { en, te, hi };

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  te: 'తెలుగు',
  hi: 'हिंदी',
  en: 'English',
};
