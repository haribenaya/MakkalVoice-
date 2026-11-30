export interface NearbyOfficesStrings {
  kicker: string;
  title: string;
  subtitle: string;
  departmentLabel: string;
  loading: string;
  error: string;
  retryBtn: string;
  useGpsBtn: string;
  detectingGps: string;
  gpsUpdatedNote: string;
  gpsPermissionDenied: string;
  distanceSuffix: string;
  openNow: string;
  closedNow: string;
  viewOnMap: string;
  getDirections: string;
  callOffice: string;
  sourcePlacesBadge: string;
  sourceGeminiBadge: string;
  sourceSearchBadge: string;
  googleMapsAttribution: string;
  mapHint: string;
  emptyState: string;
  liveShareLocationBtn: string;
  liveDetectingLocation: string;
  liveLocationConfirmed: string;
}

const EN: NearbyOfficesStrings = {
  kicker: "Local Office Locator",
  title: "Nearest Relevant Department Offices",
  subtitle:
    "Visit, call, or navigate directly to the closest responsible government office handling this issue near your location.",
  departmentLabel: "Relevant Department",
  loading: "Finding nearest government offices near your location...",
  error: "Could not load nearby office details right now. Please try again.",
  retryBtn: "Retry Search",
  useGpsBtn: "Use GPS for Exact Distance",
  detectingGps: "Detecting GPS...",
  gpsUpdatedNote: "Distances & map updated from your current GPS location.",
  gpsPermissionDenied: "Location permission was denied. Showing offices for your selected district/town.",
  distanceSuffix: "km away",
  openNow: "Open now",
  closedNow: "Closed now",
  viewOnMap: "View on Google Maps",
  getDirections: "Get Directions",
  callOffice: "Call Office",
  sourcePlacesBadge: "Verified via Google Maps",
  sourceGeminiBadge: "Grounded via Google Maps",
  sourceSearchBadge: "Live Google Maps Locator",
  googleMapsAttribution: "Powered by Google Maps",
  mapHint: "Click any pin to inspect the nearby office location.",
  emptyState: "Select your district or enable GPS to locate the nearest relevant office.",
  liveShareLocationBtn: "Allow & Share Current Location",
  liveDetectingLocation: "Detecting your location...",
  liveLocationConfirmed: "Location detected via GPS",
};

const TA: NearbyOfficesStrings = {
  kicker: "அருகிலுள்ள அலுவலக வழிகாட்டி",
  title: "அருகிலுள்ள சம்பந்தப்பட்ட துறை அலுவலகங்கள்",
  subtitle:
    "உங்கள் பகுதிக்கு அருகில் இந்தப் புகாரைக் கையாளும் பொறுப்பான அரசு அலுவலகத்தை நேரில் செல்லவோ அழைக்கவோ வழிகாட்டி பார்க்கவோ இங்கே பயன்படுத்தலாம்.",
  departmentLabel: "சம்பந்தப்பட்ட துறை",
  loading: "உங்கள் இடத்திற்கு அருகிலுள்ள அரசு அலுவலகங்களைத் தேடுகிறது...",
  error: "அருகிலுள்ள அலுவலக விவரங்களை இப்போது பெற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
  retryBtn: "மீண்டும் தேடுக",
  useGpsBtn: "துல்லியமான தூரத்திற்கு இருப்பிடத்தைப் பயன்படுத்துக",
  detectingGps: "இருப்பிடம் கண்டறிகிறது...",
  gpsUpdatedNote: "உங்கள் தற்போதைய இருப்பிடத்திற்கேற்ப தூரமும் வரைபடமும் புதுப்பிக்கப்பட்டது.",
  gpsPermissionDenied: "இருப்பிட அனுமதி மறுக்கப்பட்டது. நீங்கள் தேர்ந்தெடுத்த மாவட்டத்தின் அலுவலகங்கள் காட்டப்படுகின்றன.",
  distanceSuffix: "கி.மீ தொலைவு",
  openNow: "தற்போது திறந்துள்ளது",
  closedNow: "தற்போது மூடப்பட்டுள்ளது",
  viewOnMap: "Google Maps-ல் பார்க்க",
  getDirections: "வழித்தடம் பெற",
  callOffice: "அலுவலகத்தை அழைக்க",
  sourcePlacesBadge: "Google Maps மூலம் சரிபார்க்கப்பட்டது",
  sourceGeminiBadge: "Google Maps தரவு அடிப்படையில்",
  sourceSearchBadge: "நேரடி Google Maps தேடல்",
  googleMapsAttribution: "Google Maps வழங்குகிறது",
  mapHint: "அருகிலுள்ள அலுவலகத்தைப் பார்க்க வரைபடக் குறியீட்டைத் தட்டவும்.",
  emptyState: "அருகிலுள்ள அலுவலகத்தைக் காண மாவட்டம் அல்லது இருப்பிடத்தைத் தேர்ந்தெடுக்கவும்.",
  liveShareLocationBtn: "தற்போதைய இருப்பிடத்தைப் பகிர அனுமதிக்க",
  liveDetectingLocation: "இருப்பிடம் கண்டறியப்படுகிறது...",
  liveLocationConfirmed: "இருப்பிடம் கண்டறியப்பட்டது",
};

const HI: NearbyOfficesStrings = {
  kicker: "निकटतम कार्यालय खोजक",
  title: "आपके पास के संबंधित विभाग कार्यालय",
  subtitle:
    "अपनी शिकायत से जुड़े निकटतम जिम्मेदार सरकारी कार्यालय का पता देखें, कॉल करें या सीधे मार्ग प्राप्त करें।",
  departmentLabel: "संबंधित विभाग",
  loading: "आपके स्थान के पास संबंधित सरकारी कार्यालय खोजे जा रहे हैं...",
  error: "अभी नजदीकी कार्यालय की जानकारी लोड नहीं हो सकी। कृपया पुनः प्रयास करें।",
  retryBtn: "पुनः खोजें",
  useGpsBtn: "सटीक दूरी के लिए वर्तमान स्थान साझा करें",
  detectingGps: "स्थान पहचाना जा रहा है...",
  gpsUpdatedNote: "आपके वर्तमान स्थान के आधार पर दूरी और मानचित्र अपडेट कर दिया गया है।",
  gpsPermissionDenied: "स्थान की अनुमति अस्वीकार की गई। चयनित जिले/शहर के कार्यालय दिखाए जा रहे हैं।",
  distanceSuffix: "किमी दूर",
  openNow: "अभी खुला है",
  closedNow: "अभी बंद है",
  viewOnMap: "Google Maps पर देखें",
  getDirections: "रास्ता देखें",
  callOffice: "कार्यालय को कॉल करें",
  sourcePlacesBadge: "Google Maps द्वारा सत्यापित",
  sourceGeminiBadge: "Google Maps से प्राप्त",
  sourceSearchBadge: "लाइव Google Maps खोज",
  googleMapsAttribution: "Google Maps द्वारा संचालित",
  mapHint: "नजदीकी कार्यालय देखने के लिए किसी भी पिन पर क्लिक करें।",
  emptyState: "नजदीकी कार्यालय खोजने के लिए जिला चुनें या स्थान सक्षम करें।",
  liveShareLocationBtn: "अनुमति दें और वर्तमान स्थान साझा करें",
  liveDetectingLocation: "आपका स्थान पहचाना जा रहा है...",
  liveLocationConfirmed: "स्थान पहचाना गया",
};

const TE: NearbyOfficesStrings = {
  kicker: "సమీప కార్యాలయ మార్గదర్శి",
  title: "సమీపంలోని సంబంధిత శాఖా కార్యాలయాలు",
  subtitle:
    "మీ ప్రాంతానికి దగ్గరలో ఈ ఫిర్యాదును పరిష్కరించే బాధ్యతాయుత ప్రభుత్వ కార్యాలయాన్ని చూడండి, కాల్ చేయండి లేదా దారి తెలుసుకోండి.",
  departmentLabel: "సంబంధిత శాఖ",
  loading: "మీ ప్రాంతానికి సమీపంలోని ప్రభుత్వ కార్యాలయాలను వెతుకుతోంది...",
  error: "సమీప కార్యాలయ వివరాలు లోడ్ కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.",
  retryBtn: "మళ్లీ వెతకండి",
  useGpsBtn: "ఖచ్చితమైన దూరం కోసం ప్రస్తుత స్థానం ఉపయోగించండి",
  detectingGps: "స్థానం గుర్తిస్తోంది...",
  gpsUpdatedNote: "మీ ప్రస్తుత స్థానం ఆధారంగా దూరం మరియు మ్యాప్ అప్‌డేట్ చేయబడింది.",
  gpsPermissionDenied: "స్థానం అనుమతి నిరాకరించబడింది. ఎంచుకున్న జిల్లా కార్యాలయాలు చూపబడుతున్నాయి.",
  distanceSuffix: "కి.మీ దూరం",
  openNow: "ప్రస్తుతం తెరిచి ఉంది",
  closedNow: "ప్రస్తుతం మూసి ఉంది",
  viewOnMap: "Google Maps లో చూడండి",
  getDirections: "దారి పొందండి",
  callOffice: "కార్యాలయానికి కాల్ చేయండి",
  sourcePlacesBadge: "Google Maps ద్వారా ధృవీకరించబడింది",
  sourceGeminiBadge: "Google Maps సమాచారం",
  sourceSearchBadge: "లైవ్ Google Maps శోధన",
  googleMapsAttribution: "Google Maps అందించినది",
  mapHint: "వివరాల కోసం మ్యాప్ పిన్‌పై క్లిక్ చేయండి.",
  emptyState: "సమీప కార్యాలయాన్ని చూడటానికి జిల్లా లేదా స్థానాన్ని ఎంచుకోండి.",
  liveShareLocationBtn: "అనుమతించి ప్రస్తుత స్థానం పంచుకోండి",
  liveDetectingLocation: "స్థానం గుర్తించబడుతోంది...",
  liveLocationConfirmed: "స్థానం గుర్తించబడింది",
};

const KN: NearbyOfficesStrings = {
  kicker: "ಹತ್ತಿರದ ಕಚೇರಿ ಹುಡುಕುವಿಕೆ",
  title: "ಹತ್ತಿರದ ಸಂಬಂಧಿತ ಇಲಾಖಾ ಕಚೇರಿಗಳು",
  subtitle:
    "ನಿಮ್ಮ ದೂರಿಗೆ ಸಂಬಂಧಿಸಿದ ಹತ್ತಿರದ ಜವಾಬ್ದಾರಿಯುತ ಸರ್ಕಾರಿ ಕಚೇರಿಯನ್ನು ನೋಡಲು, ಕರೆ ಮಾಡಲು ಅಥವಾ ದಾರಿ ಪಡೆಯಲು ಬಳಸಿ.",
  departmentLabel: "ಸಂಬಂಧಿತ ಇಲಾಖೆ",
  loading: "ನಿಮ್ಮ ಸ್ಥಳದ ಹತ್ತಿರದ ಸರ್ಕಾರಿ ಕಚೇರಿಗಳನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ...",
  error: "ಹತ್ತಿರದ ಕಚೇರಿ ವಿವರಗಳನ್ನು ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  retryBtn: "ಮತ್ತೆ ಹುಡುಕಿ",
  useGpsBtn: "ನಿಖರ ದೂರಕ್ಕಾಗಿ ಪ್ರಸ್ತುತ ಸ್ಥಳ ಬಳಸಿ",
  detectingGps: "ಸ್ಥಳ ಗುರುತಿಸಲಾಗುತ್ತಿದೆ...",
  gpsUpdatedNote: "ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸ್ಥಳದ ಆಧಾರದ ಮೇಲೆ ದೂರ ಮತ್ತು ನಕ್ಷೆ ನವೀಕರಿಸಲಾಗಿದೆ.",
  gpsPermissionDenied: "ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಆಯ್ಕೆ ಮಾಡಿದ ಜಿಲ್ಲೆಯ ಕಚೇರಿಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.",
  distanceSuffix: "ಕಿ.ಮೀ ದೂರ",
  openNow: "ಈಗ ತೆರೆದಿದೆ",
  closedNow: "ಈಗ ಮುಚ್ಚಿದೆ",
  viewOnMap: "Google Maps ನಲ್ಲಿ ನೋಡಿ",
  getDirections: "ದಾರಿ ಪಡೆಯಿರಿ",
  callOffice: "ಕಚೇರಿಗೆ ಕರೆ ಮಾಡಿ",
  sourcePlacesBadge: "Google Maps ಮೂಲಕ ದೃಢೀಕರಿಸಲಾಗಿದೆ",
  sourceGeminiBadge: "Google Maps ಆಧಾರಿತ",
  sourceSearchBadge: "ನೇರ Google Maps ಹುಡುಕಾಟ",
  googleMapsAttribution: "Google Maps ಒದಗಿಸಿದೆ",
  mapHint: "ಕಚೇರಿ ವಿವರ ನೋಡಲು ಪಿನ್ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ.",
  emptyState: "ಹತ್ತಿರದ ಕಚೇರಿ ಹುಡುಕಲು ಜಿಲ್ಲೆ ಅಥವಾ ಸ್ಥಳ ಆಯ್ಕೆಮಾಡಿ.",
  liveShareLocationBtn: "ಅನುಮತಿಸಿ ಪ್ರಸ್ತುತ ಸ್ಥಳ ಹಂಚಿಕೊಳ್ಳಿ",
  liveDetectingLocation: "ನಿಮ್ಮ ಸ್ಥಳ ಗುರುತಿಸಲಾಗುತ್ತಿದೆ...",
  liveLocationConfirmed: "ಸ್ಥಳ ಗುರುತಿಸಲಾಗಿದೆ",
};

const ML: NearbyOfficesStrings = {
  kicker: "സമീപ ഓഫീസ് സഹായി",
  title: "അടുത്തുള്ള ബന്ധപ്പെട്ട വകുപ്പ് ഓഫീസുകൾ",
  subtitle:
    "നിങ്ങളുടെ പരാതി കൈകാര്യം ചെയ്യുന്ന ഏറ്റവും അടുത്തുള്ള ഉത്തരവാദിത്തപ്പെട്ട സർക്കാർ ഓഫീസ് കണ്ടെത്താനും വിളിക്കാനും വഴി അറിയാനും ഉപയോഗിക്കുക.",
  departmentLabel: "ബന്ധപ്പെട്ട വകുപ്പ്",
  loading: "നിങ്ങളുടെ സ്ഥലത്തിന് അടുത്തുള്ള സർക്കാർ ഓഫീസുകൾ തിരയുന്നു...",
  error: "അടുത്തുള്ള ഓഫീസ് വിവരങ്ങൾ ലഭ്യമായില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.",
  retryBtn: "വീണ്ടും തിരയുക",
  useGpsBtn: "കൃത്യമായ ദൂരത്തിന് നിലവിലെ സ്ഥലം പങ്കിടുക",
  detectingGps: "സ്ഥലം കണ്ടെത്തുന്നു...",
  gpsUpdatedNote: "നിലവിലെ സ്ഥലത്തിനനുസരിച്ച് ദൂരവും മാപ്പും പുതുക്കി.",
  gpsPermissionDenied: "സ്ഥലാനുമതി നിരസിച്ചു. തിരഞ്ഞെടുത്ത ജില്ലയിലെ ഓഫീസുകൾ കാണിക്കുന്നു.",
  distanceSuffix: "കി.മീ അകലെ",
  openNow: "ഇപ്പോൾ തുറന്നിരിക്കുന്നു",
  closedNow: "ഇപ്പോൾ അടച്ചിരിക്കുന്നു",
  viewOnMap: "Google Maps-ൽ കാണുക",
  getDirections: "വഴി കണ്ടെത്തുക",
  callOffice: "ഓഫീസിലേക്ക് വിളിക്കുക",
  sourcePlacesBadge: "Google Maps വഴി സ്ഥിരീകരിച്ചത്",
  sourceGeminiBadge: "Google Maps അടിസ്ഥാനമാക്കി",
  sourceSearchBadge: "തത്സമയ Google Maps തിരയൽ",
  googleMapsAttribution: "Google Maps നൽകുന്നത്",
  mapHint: "വിവരങ്ങൾ കാണാൻ മാപ്പിലെ പിൻ അമർത്തുക.",
  emptyState: "അടുത്തുള്ള ഓഫീസ് കാണാൻ ജില്ലയോ സ്ഥലമോ തിരഞ്ഞെടുക്കുക.",
  liveShareLocationBtn: "അനുമതി നൽകി നിലവിലെ സ്ഥലം പങ്കിടുക",
  liveDetectingLocation: "നിങ്ങളുടെ സ്ഥലം കണ്ടെത്തുന്നു...",
  liveLocationConfirmed: "സ്ഥലം കണ്ടെത്തി",
};

const BN: NearbyOfficesStrings = {
  kicker: "নিকটস্থ দপ্তর সন্ধান",
  title: "কাছাকাছি সংশ্লিষ্ট সরকারি দপ্তর",
  subtitle:
    "আপনার অভিযোগের সমাধানকারী নিকটতম দায়িত্বপ্রাপ্ত সরকারি অফিসের ঠিকানা দেখুন, কল করুন বা সরাসরি যাওয়ার পথ জানুন।",
  departmentLabel: "সংশ্লিষ্ট দপ্তর",
  loading: "আপনার অবস্থানের কাছাকাছি সরকারি দপ্তর খোঁজা হচ্ছে...",
  error: "এই মুহূর্তে নিকটস্থ অফিসের তথ্য পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
  retryBtn: "আবার খুঁজুন",
  useGpsBtn: "সঠিক দূরত্ব জানতে বর্তমান অবস্থান ব্যবহার করুন",
  detectingGps: "অবস্থান নির্ণয় করা হচ্ছে...",
  gpsUpdatedNote: "আপনার বর্তমান অবস্থানের ভিত্তিতে দূরত্ব ও মানচিত্র আপডেট হয়েছে।",
  gpsPermissionDenied: "অবস্থানের অনুমতি পাওয়া যায়নি। নির্বাচিত জেলার অফিস দেখানো হচ্ছে।",
  distanceSuffix: "কিমি দূরে",
  openNow: "এখন খোলা আছে",
  closedNow: "এখন বন্ধ আছে",
  viewOnMap: "Google Maps-এ দেখুন",
  getDirections: "পথনির্দেশ পান",
  callOffice: "অফিসে কল করুন",
  sourcePlacesBadge: "Google Maps দ্বারা যাচাইকৃত",
  sourceGeminiBadge: "Google Maps থেকে প্রাপ্ত",
  sourceSearchBadge: "লাইভ Google Maps অনুসন্ধান",
  googleMapsAttribution: "Google Maps দ্বারা চালিত",
  mapHint: "বিস্তারিত দেখতে যেকোনো পিনে ক্লিক করুন।",
  emptyState: "নিকটস্থ দপ্তর দেখতে জেলা নির্বাচন করুন বা অবস্থান চালু করুন।",
  liveShareLocationBtn: "অনুমতি দিন ও বর্তমান অবস্থান শেয়ার করুন",
  liveDetectingLocation: "অবস্থান নির্ণয় হচ্ছে...",
  liveLocationConfirmed: "অবস্থান শনাক্ত হয়েছে",
};

const MR: NearbyOfficesStrings = {
  kicker: "जवळचे कार्यालय शोधक",
  title: "जवळची संबंधित विभाग कार्यालये",
  subtitle:
    "तुमच्या तक्रारीशी संबंधित जबाबदार जवळच्या सरकारी कार्यालयाचा पत्ता पहा, कॉल करा किंवा थेट मार्ग मिळवा.",
  departmentLabel: "संबंधित विभाग",
  loading: "तुमच्या स्थानाजवळील सरकारी कार्यालये शोधत आहोत...",
  error: "जवळच्या कार्यालयाची माहिती लोड करता आली नाही. कृपया पुन्हा प्रयत्न करा.",
  retryBtn: "पुन्हा शोधा",
  useGpsBtn: "अचूक अंतरासाठी सध्याचे स्थान वापरा",
  detectingGps: "स्थान शोधत आहे...",
  gpsUpdatedNote: "तुमच्या सध्याच्या स्थानानुसार अंतर आणि नकाशा अद्ययावत केला आहे.",
  gpsPermissionDenied: "स्थानाची परवानगी नाकारली. निवडलेल्या जिल्ह्यातील कार्यालये दाखवत आहोत.",
  distanceSuffix: "किमी दूर",
  openNow: "आता सुरू आहे",
  closedNow: "आता बंद आहे",
  viewOnMap: "Google Maps वर पहा",
  getDirections: "मार्ग पहा",
  callOffice: "कार्यालयात कॉल करा",
  sourcePlacesBadge: "Google Maps द्वारे सत्यापित",
  sourceGeminiBadge: "Google Maps वरून प्राप्त",
  sourceSearchBadge: "थेट Google Maps शोध",
  googleMapsAttribution: "Google Maps द्वारा समर्थित",
  mapHint: "तपशील पाहण्यासाठी पिनवर क्लिक करा.",
  emptyState: "जवळचे कार्यालय पाहण्यासाठी जिल्हा निवडा किंवा स्थान सुरू करा.",
  liveShareLocationBtn: "परवानगी द्या आणि सध्याचे स्थान शेअर करा",
  liveDetectingLocation: "स्थान ओळखले जात आहे...",
  liveLocationConfirmed: "स्थान ओळखले गेले",
};

const GU: NearbyOfficesStrings = {
  kicker: "નજીકનું કચેરી માર્ગદર્શક",
  title: "નજીકની સંબંધિત વિભાગીય કચેરીઓ",
  subtitle:
    "તમારી ફરિયાદ સંભાળતી નજીકની જવાબદાર સરકારી કચેરી જુઓ, કૉલ કરો અથવા સીધો રસ્તો મેળવો.",
  departmentLabel: "સંબંધિત વિભાગ",
  loading: "તમારા સ્થાન નજીકની સરકારી કચેરીઓ શોધી રહ્યા છીએ...",
  error: "નજીકની કચેરીની માહિતી લોડ થઈ શકી નથી. કૃપા કરીને ફરી પ્રયાસ કરો.",
  retryBtn: "ફરી શોધો",
  useGpsBtn: "ચોક્કસ અંતર માટે વર્તમાન સ્થાન વાપરો",
  detectingGps: "સ્થાન શોધાઈ રહ્યું છે...",
  gpsUpdatedNote: "તમારા વર્તમાન સ્થાન મુજબ અંતર અને નકશો અપડેટ કરાયો છે.",
  gpsPermissionDenied: "સ્થાનની પરવાનગી નકારાઈ. પસંદ કરેલા જિલ્લાની કચેરીઓ બતાવાય છે.",
  distanceSuffix: "કિમી દૂર",
  openNow: "હાલ ખુલ્લું છે",
  closedNow: "હાલ બંધ છે",
  viewOnMap: "Google Maps પર જુઓ",
  getDirections: "રસ્તો મેળવો",
  callOffice: "કચેરીને કૉલ કરો",
  sourcePlacesBadge: "Google Maps દ્વારા ચકાસાયેલ",
  sourceGeminiBadge: "Google Maps પરથી પ્રાપ્ત",
  sourceSearchBadge: "લાઇવ Google Maps શોધ",
  googleMapsAttribution: "Google Maps દ્વારા સંચાલિત",
  mapHint: "વિગતો જોવા માટે કોઈપણ પિન પર ક્લિક કરો.",
  emptyState: "નજીકની કચેરી શોધવા જિલ્લો પસંદ કરો અથવા સ્થાન ચાલુ કરો.",
  liveShareLocationBtn: "પરવાનગી આપો અને વર્તમાન સ્થાન શેર કરો",
  liveDetectingLocation: "તમારું સ્થાન શોધાઈ રહ્યું છે...",
  liveLocationConfirmed: "સ્થાન ઓળખાઈ ગયું",
};

const PA: NearbyOfficesStrings = {
  kicker: "ਨੇੜਲਾ ਦਫ਼ਤਰ ਖੋਜੀ",
  title: "ਨੇੜਲੇ ਸਬੰਧਤ ਵਿਭਾਗ ਦੇ ਦਫ਼ਤਰ",
  subtitle:
    "ਤੁਹਾਡੀ ਸ਼ਿਕਾਇਤ ਨਾਲ ਜੁੜੇ ਸਭ ਤੋਂ ਨੇੜਲੇ ਜ਼ਿੰਮੇਵਾਰ ਸਰਕਾਰੀ ਦਫ਼ਤਰ ਦਾ ਪਤਾ ਦੇਖੋ, ਕਾਲ ਕਰੋ ਜਾਂ ਸਿੱਧਾ ਰਸਤਾ ਲੱਭੋ।",
  departmentLabel: "ਸਬੰਧਤ ਵਿਭਾਗ",
  loading: "ਤੁਹਾਡੇ ਟਿਕਾਣੇ ਦੇ ਨੇੜੇ ਸਰਕਾਰੀ ਦਫ਼ਤਰ ਲੱਭੇ ਜਾ ਰਹੇ ਹਨ...",
  error: "ਨੇੜਲੇ ਦਫ਼ਤਰਾਂ ਦੀ ਜਾਣਕਾਰੀ ਲੋਡ ਨਹੀਂ ਹੋ ਸਕੀ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
  retryBtn: "ਦੁਬਾਰਾ ਖੋਜੋ",
  useGpsBtn: "ਸਹੀ ਦੂਰੀ ਲਈ ਮੌਜੂਦਾ ਟਿਕਾਣਾ ਵਰਤੋ",
  detectingGps: "ਟਿਕਾਣਾ ਲੱਭਿਆ ਜਾ ਰਿਹਾ ਹੈ...",
  gpsUpdatedNote: "ਤੁਹਾਡੇ ਮੌਜੂਦਾ ਟਿਕਾਣੇ ਅਨੁਸਾਰ ਦੂਰੀ ਅਤੇ ਨਕਸ਼ਾ ਅੱਪਡੇਟ ਕਰ ਦਿੱਤਾ ਗਿਆ ਹੈ।",
  gpsPermissionDenied: "ਟਿਕਾਣੇ ਦੀ ਇਜਾਜ਼ਤ ਨਹੀਂ ਮਿਲੀ। ਚੁਣੇ ਗਏ ਜ਼ਿਲ੍ਹੇ ਦੇ ਦਫ਼ਤਰ ਦਿਖਾਏ ਜਾ ਰਹੇ ਹਨ।",
  distanceSuffix: "ਕਿ.ਮੀ. ਦੂਰ",
  openNow: "ਹੁਣ ਖੁੱਲ੍ਹਾ ਹੈ",
  closedNow: "ਹੁਣ ਬੰਦ ਹੈ",
  viewOnMap: "Google Maps 'ਤੇ ਦੇਖੋ",
  getDirections: "ਰਸਤਾ ਪ੍ਰਾਪਤ ਕਰੋ",
  callOffice: "ਦਫ਼ਤਰ ਨੂੰ ਕਾਲ ਕਰੋ",
  sourcePlacesBadge: "Google Maps ਵੱਲੋਂ ਤਸਦੀਕਸ਼ੁਦਾ",
  sourceGeminiBadge: "Google Maps ਤੋਂ ਪ੍ਰਾਪਤ",
  sourceSearchBadge: "ਲਾਈਵ Google Maps ਖੋਜ",
  googleMapsAttribution: "Google Maps ਵੱਲੋਂ ਸੰਚਾਲਿਤ",
  mapHint: "ਵੇਰਵੇ ਦੇਖਣ ਲਈ ਕਿਸੇ ਵੀ ਪਿੰਨ 'ਤੇ ਕਲਿੱਕ ਕਰੋ।",
  emptyState: "ਨੇੜਲਾ ਦਫ਼ਤਰ ਲੱਭਣ ਲਈ ਜ਼ਿਲ੍ਹਾ ਚੁਣੋ ਜਾਂ ਟਿਕਾਣਾ ਚਾਲੂ ਕਰੋ।",
  liveShareLocationBtn: "ਇਜਾਜ਼ਤ ਦਿਓ ਅਤੇ ਮੌਜੂਦਾ ਟਿਕਾਣਾ ਸਾਂਝਾ ਕਰੋ",
  liveDetectingLocation: "ਤੁਹਾਡਾ ਟਿਕਾਣਾ ਲੱਭਿਆ ਜਾ ਰਿਹਾ ਹੈ...",
  liveLocationConfirmed: "ਟਿਕਾਣਾ ਲੱਭ ਲਿਆ ਗਿਆ ਹੈ",
};

const OR: NearbyOfficesStrings = {
  kicker: "ନିକଟସ୍ଥ କାର୍ଯ୍ୟାଳୟ ସନ୍ଧାନ",
  title: "ନିକଟସ୍ଥ ସମ୍ପୃକ୍ତ ବିଭାଗୀୟ କାର୍ଯ୍ୟାଳୟ",
  subtitle:
    "ଆପଣଙ୍କ ଅଭିଯୋଗର ସମାଧାନ କରୁଥିବା ନିକଟସ୍ଥ ଦାୟିତ୍ୱପ୍ରାପ୍ତ ସରକାରୀ କାର୍ଯ୍ୟାଳୟର ଠିକଣା ଦେଖନ୍ତୁ, କଲ୍ କରନ୍ତୁ କିମ୍ବା ରାସ୍ତା ଜାଣନ୍ତୁ।",
  departmentLabel: "ସମ୍ପୃକ୍ତ ବିଭାଗ",
  loading: "ଆପଣଙ୍କ ସ୍ଥାନ ନିକଟସ୍ଥ ସରକାରୀ କାର୍ଯ୍ୟାଳୟ ଖୋଜାଯାଉଛି...",
  error: "ନିକଟସ୍ଥ କାର୍ଯ୍ୟାଳୟ ତଥ୍ୟ ମିଳିପାରିଲା ନାହିଁ। ଦୟାକରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।",
  retryBtn: "ପୁଣି ଖୋଜନ୍ତୁ",
  useGpsBtn: "ସଠିକ୍ ଦୂରତା ପାଇଁ ବର୍ତ୍ତମାନର ସ୍ଥାନ ବ୍ୟବହାର କରନ୍ତୁ",
  detectingGps: "ସ୍ଥାନ ଚିହ୍ନଟ ହେଉଛି...",
  gpsUpdatedNote: "ଆପଣଙ୍କ ବର୍ତ୍ତମାନର ସ୍ଥାନ ଅନୁଯାୟୀ ଦୂରତା ଓ ମାନଚିତ୍ର ଅଦ୍ୟତନ ହୋଇଛି।",
  gpsPermissionDenied: "ସ୍ଥାନ ଅନୁମତି ପ୍ରତ୍ୟାଖ୍ୟାନ ହୋଇଛି। ବଛାଯାଇଥିବା ଜିଲ୍ଲାର କାର୍ଯ୍ୟାଳୟ ଦେଖାଯାଉଛି।",
  distanceSuffix: "କି.ମି ଦୂର",
  openNow: "ଏବେ ଖୋଲା ଅଛି",
  closedNow: "ଏବେ ବନ୍ଦ ଅଛି",
  viewOnMap: "Google Maps ରେ ଦେଖନ୍ତୁ",
  getDirections: "ରାସ୍ତା ଦେଖନ୍ତୁ",
  callOffice: "କାର୍ଯ୍ୟାଳୟକୁ କଲ୍ କରନ୍ତୁ",
  sourcePlacesBadge: "Google Maps ଦ୍ୱାରା ଯାଞ୍ଚିତ",
  sourceGeminiBadge: "Google Maps ଆଧାରିତ",
  sourceSearchBadge: "ଲାଇଭ୍ Google Maps ସନ୍ଧାନ",
  googleMapsAttribution: "Google Maps ଦ୍ୱାରା ପ୍ରଦତ୍ତ",
  mapHint: "ବିବରଣୀ ଦେଖିବାକୁ ପିନ୍ ଉପରେ କ୍ଲିକ୍ କରନ୍ତୁ।",
  emptyState: "ନିକଟସ୍ଥ କାର୍ଯ୍ୟାଳୟ ଖୋଜିବାକୁ ଜିଲ୍ଲା ବାଛନ୍ତୁ କିମ୍ବା ସ୍ଥାନ ଚାଲୁ କରନ୍ତୁ।",
  liveShareLocationBtn: "ଅନୁମତି ଦିଅନ୍ତୁ ଓ ବର୍ତ୍ତମାନର ସ୍ଥାନ ବାଣ୍ଟନ୍ତୁ",
  liveDetectingLocation: "ସ୍ଥାନ ଚିହ୍ନଟ ହେଉଛି...",
  liveLocationConfirmed: "ସ୍ଥାନ ଚିହ୍ନଟ ହୋଇଛି",
};

const AS: NearbyOfficesStrings = {
  kicker: "ওচৰৰ কাৰ্যালয় সন্ধান",
  title: "ওচৰৰ সংশ্লিষ্ট বিভাগীয় কাৰ্যালয়সমূহ",
  subtitle:
    "আপোনাৰ অভিযোগৰ সমাধান কৰা আটাইতকৈ ওচৰৰ দায়িত্বশীল চৰকাৰী কাৰ্যালয়ৰ ঠিকনা চাওক, ফোন কৰক বা পথ নিৰ্দেশনা লওক।",
  departmentLabel: "সংশ্লিষ্ট বিভাগ",
  loading: "আপোনাৰ অৱস্থানৰ ওচৰৰ চৰকাৰী কাৰ্যালয় বিচৰা হৈছে...",
  error: "ওচৰৰ কাৰ্যালয়ৰ তথ্য লোড কৰিব পৰা নগ’ল। অনুগ্ৰহ কৰি পুনৰ চেষ্টা কৰক।",
  retryBtn: "পুনৰ বিচাৰক",
  useGpsBtn: "সঠিক দূৰত্বৰ বাবে বৰ্তমানৰ অৱস্থান ব্যৱহাৰ কৰক",
  detectingGps: "অৱস্থান চিনাক্ত কৰা হৈছে...",
  gpsUpdatedNote: "আপোনাৰ বৰ্তমানৰ অৱস্থান অনুসৰি দূৰত্ব আৰু মানচিত্ৰ আপডেট কৰা হৈছে।",
  gpsPermissionDenied: "অৱস্থানৰ অনুমতি নাকচ কৰা হ’ল। নিৰ্বাচিত জিলাৰ কাৰ্যালয় দেখুওৱা হৈছে।",
  distanceSuffix: "কি.মি. দূৰত",
  openNow: "এতিয়া খোলা আছে",
  closedNow: "এতিয়া বন্ধ আছে",
  viewOnMap: "Google Maps-ত চাওক",
  getDirections: "পথ নিৰ্দেশনা লওক",
  callOffice: "কাৰ্যালয়লৈ ফোন কৰক",
  sourcePlacesBadge: "Google Maps-ৰ দ্বাৰা পৰীক্ষিত",
  sourceGeminiBadge: "Google Maps-ৰ পৰা প্ৰাপ্ত",
  sourceSearchBadge: "লাইভ Google Maps অনুসন্ধান",
  googleMapsAttribution: "Google Maps-ৰ দ্বাৰা চালিত",
  mapHint: "বিস্তাৰিত চাবলৈ যিকোনো পিনত ক্লিক কৰক।",
  emptyState: "ওচৰৰ কাৰ্যালয় বিচাৰিবলৈ জিলা বাছক বা অৱস্থান সক্ৰিয় কৰক।",
  liveShareLocationBtn: "অনুমতি দিয়ক আৰু বৰ্তমান অৱস্থান শ্বেয়াৰ কৰক",
  liveDetectingLocation: "অৱস্থান চিনাক্ত কৰা হৈছে...",
  liveLocationConfirmed: "অৱস্থান চিনাক্ত হ’ল",
};

const UR: NearbyOfficesStrings = {
  kicker: "قریبی دفتر کی تلاش",
  title: "قریبی متعلقہ سرکاری دفاتر",
  subtitle:
    "اپنی شکایت سے متعلق قریبی ذمہ دار سرکاری دفتر کا پتہ دیکھیں، کال کریں یا براہِ راست راستہ حاصل کریں۔",
  departmentLabel: "متعلقہ محکمہ",
  loading: "آپ کے مقام کے قریب سرکاری دفاتر تلاش کیے جا رہے ہیں...",
  error: "قریبی دفاتر کی تفصیلات لوڈ نہیں ہو سکیں۔ براہ کرم دوبارہ کوشش کریں۔",
  retryBtn: "دوبارہ تلاش کریں",
  useGpsBtn: "درست فاصلے کے لیے موجودہ مقام استعمال کریں",
  detectingGps: "مقام معلوم کیا جا رہا ہے...",
  gpsUpdatedNote: "آپ کے موجودہ مقام کے مطابق فاصلہ اور نقشہ اپ ڈیٹ کر دیا گیا ہے۔",
  gpsPermissionDenied: "مقام کی اجازت نہیں ملی۔ منتخب ضلع کے دفاتر دکھائے جا رہے ہیں۔",
  distanceSuffix: "کلومیٹر دور",
  openNow: "ابھی کھلا ہے",
  closedNow: "ابھی بند ہے",
  viewOnMap: "Google Maps پر دیکھیں",
  getDirections: "راستہ دیکھیں",
  callOffice: "دفتر کو کال کریں",
  sourcePlacesBadge: "Google Maps سے تصدیق شدہ",
  sourceGeminiBadge: "Google Maps سے حاصل کردہ",
  sourceSearchBadge: "براہِ راست Google Maps تلاش",
  googleMapsAttribution: "Google Maps کے تعاون سے",
  mapHint: "دفتر کی تفصیل دیکھنے کے لیے کسی بھی پن پر کلک کریں۔",
  emptyState: "قریبی دفتر تلاش کرنے کے لیے ضلع منتخب کریں یا مقام فعال کریں۔",
  liveShareLocationBtn: "اجازت دیں اور موجودہ مقام شیئر کریں",
  liveDetectingLocation: "آپ کا مقام معلوم کیا جا رہا ہے...",
  liveLocationConfirmed: "مقام کی تصدیق ہو گئی",
};

const DICTIONARY: Record<string, NearbyOfficesStrings> = {
  English: EN,
  Tamil: TA,
  Hindi: HI,
  Telugu: TE,
  Kannada: KN,
  Malayalam: ML,
  Bengali: BN,
  Marathi: MR,
  Gujarati: GU,
  Punjabi: PA,
  Odia: OR,
  Assamese: AS,
  Urdu: UR,
};

export function getNearbyOfficesStrings(language: string): NearbyOfficesStrings {
  return DICTIONARY[language] ?? EN;
}
