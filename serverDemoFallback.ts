import type WebSocket from "ws";
import { INDIAN_STATES_AND_UTS } from "./src/data/indiaLocations.ts";
import {
  selectFallbackPortalIds,
  VERIFIED_PORTALS,
} from "./src/data/verifiedPortals.ts";
import type { ComplaintCategory, DocumentChecklistItem, SubmissionMode } from "./src/types.ts";

export function hasGeminiApiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

const CITY_STATE_HINTS: Array<{ keyword: RegExp; state: string; district: string }> = [
  { keyword: /\b(chennai|ambattur|adyar|anna nagar|t nagar|mylapore|velachery|tambaram|guindy|perambur|chromepet|porur|sholinganallur|thiruvanmiyur)\b|சென்னை|அடையாறு|தாம்பரம்/i, state: "Tamil Nadu", district: "Chennai" },
  { keyword: /\bcoimbatore\b|கோயம்புத்தூர்|கோவை/i, state: "Tamil Nadu", district: "Coimbatore" },
  { keyword: /\bmadurai\b|மதுரை/i, state: "Tamil Nadu", district: "Madurai" },
  { keyword: /\b(trichy|tiruchirappalli)\b|திருச்சி/i, state: "Tamil Nadu", district: "Tiruchirappalli" },
  { keyword: /\bsalem\b|சேலம்/i, state: "Tamil Nadu", district: "Salem" },
  { keyword: /\b(tirunelveli|nellai)\b|திருநெல்வேலி/i, state: "Tamil Nadu", district: "Tirunelveli" },
  { keyword: /\bvellore\b|வேலூர்/i, state: "Tamil Nadu", district: "Vellore" },
  { keyword: /\berode\b|ஈரோடு/i, state: "Tamil Nadu", district: "Erode" },
  { keyword: /\bthanjavur\b|தஞ்சாவூர்/i, state: "Tamil Nadu", district: "Thanjavur" },
  { keyword: /\b(bengaluru|bangalore|koramangala|indiranagar|whitefield|jayanagar|yelahanka|malleshwaram|electronic city)\b|ಬೆಂಗಳೂರು/i, state: "Karnataka", district: "Bengaluru Urban" },
  { keyword: /\bmysuru|mysore\b|ಮೈಸೂರು/i, state: "Karnataka", district: "Mysuru" },
  { keyword: /\bmangaluru|mangalore\b|ಮಂಗಳೂರು/i, state: "Karnataka", district: "Dakshina Kannada" },
  { keyword: /\b(mumbai|andheri|bandra|dadar|borivali|powai|thane|kurla|colaba|malad)\b|मुंबई/i, state: "Maharashtra", district: "Mumbai" },
  { keyword: /\bpune|pimpri|chinchwad|kothrud|hinjewadi\b|पुणे/i, state: "Maharashtra", district: "Pune" },
  { keyword: /\bnagpur\b|नागपूर/i, state: "Maharashtra", district: "Nagpur" },
  { keyword: /\bnashik\b|नाशिक/i, state: "Maharashtra", district: "Nashik" },
  { keyword: /\b(hyderabad|secunderabad|gachibowli|madhapur|kukatpally|banjara hills|ameerpet|lb nagar)\b|హైదరాబాద్/i, state: "Telangana", district: "Hyderabad" },
  { keyword: /\bwarangal\b|వరంగల్/i, state: "Telangana", district: "Warangal" },
  { keyword: /\b(delhi|new delhi|dwarka|rohini|karol bagh|lajpat nagar|janakpuri|saket|connaught place|noida|indraprastha)\b|दिल्ली|नई दिल्ली/i, state: "Delhi (NCT)", district: "New Delhi" },
  { keyword: /\b(kolkata|salt lake|howrah|ballygunge|dum dum|behala)\b|কলকাতা/i, state: "West Bengal", district: "Kolkata" },
  { keyword: /\b(kochi|ernakulam|kakkanad|edappally)\b|കൊച്ചി|എറണാകുളം/i, state: "Kerala", district: "Ernakulam" },
  { keyword: /\bthiruvananthapuram|trivandrum\b|തിരുവനന്തപുരം/i, state: "Kerala", district: "Thiruvananthapuram" },
  { keyword: /\bkozhikode|calicut\b|കോഴിക്കോട്/i, state: "Kerala", district: "Kozhikode" },
  { keyword: /\bahmedabad\b|અમદાવાદ/i, state: "Gujarat", district: "Ahmedabad" },
  { keyword: /\bsurat\b|સુરત/i, state: "Gujarat", district: "Surat" },
  { keyword: /\bvadodara|baroda\b|વડોદરા/i, state: "Gujarat", district: "Vadodara" },
  { keyword: /\bjaipur\b|जयपुर/i, state: "Rajasthan", district: "Jaipur" },
  { keyword: /\blucknow\b|लखनऊ/i, state: "Uttar Pradesh", district: "Lucknow" },
  { keyword: /\bkanpur\b|कानपुर/i, state: "Uttar Pradesh", district: "Kanpur Nagar" },
  { keyword: /\bvaranasi\b|वाराणसी/i, state: "Uttar Pradesh", district: "Varanasi" },
  { keyword: /\bpatna\b|पटना/i, state: "Bihar", district: "Patna" },
  { keyword: /\bbhubaneswar\b|ଭୁବନେଶ୍ୱର/i, state: "Odisha", district: "Khordha" },
  { keyword: /\bguwahati\b|গুৱাহাটী/i, state: "Assam", district: "Kamrup Metropolitan" },
  { keyword: /\bchandigarh\b|चंडीगढ़|ਚੰਡੀਗੜ੍ਹ/i, state: "Chandigarh", district: "Chandigarh" },
  { keyword: /\bvisakhapatnam|vizag\b|విశాఖపట్నం/i, state: "Andhra Pradesh", district: "Visakhapatnam" },
  { keyword: /\bvijayawada\b|విజయవాడ/i, state: "Andhra Pradesh", district: "NTR" },
  { keyword: /\bamritsar\b|ਅੰਮ੍ਰਿਤਸਰ/i, state: "Punjab", district: "Amritsar" },
  { keyword: /\bludhiana\b|ਲੁਧਿਆਣਾ/i, state: "Punjab", district: "Ludhiana" },
];

export function detectCategoryFromText(text: string): ComplaintCategory {
  const lower = text.toLowerCase();
  if (/(cyber|scam|otp|fraud|upi|theft|harass|police|safety|assault|emergency|சைபர்|திருட்டு|காவல்|धोखाधड़ी|पुलिस|साइबर|चोरी)/.test(lower)) {
    return /bank|upi|atm|loan|credit card|வங்கி|बैंक/.test(lower) ? "Consumer Complaints" : "Public Safety";
  }
  if (/(refund|overcharge|defective|ecommerce|bill dispute|broadband|airline|delivery|order|warranty|consumer|bank|upi|atm|loan|நுகர்வோர்|பில்|वसूली|उपभोक्ता|रिफंड|बिल|बैंक)/.test(lower)) {
    return "Consumer Complaints";
  }
  if (/(rti|right to information|ration|pension|aadhaar|passport|certificate|scholarship|license|college|university|school|education|faculty|syllabus|hostel|exam|govt service|government office|தகவல் அறியும்|ரேஷன்|ஓய்வூதியம்|சான்றிதழ்|கல்லூரி|பள்ளி|கல்வி|राशन|पेंशन|प्रमाणपत्र|आरटीआई|कॉलेज|विश्वविद्यालय|शिक्षा)/.test(lower)) {
    return "Government Services";
  }
  if (/(legal aid|court|lawyer|notice|tenant|wage|dispute|வழக்கு|நீதிமன்றம்|कानूनी|अदालत)/.test(lower)) {
    return "Legal Assistance";
  }
  return "Civic Issues";
}

export function demoExtractFromComplaint(complaint: string): {
  category: ComplaintCategory;
  state: string;
  district: string;
  town: string;
  street: string;
  pincode: string;
} {
  const category = detectCategoryFromText(complaint);
  let state = "";
  let district = "";

  for (const hint of CITY_STATE_HINTS) {
    if (hint.keyword.test(complaint)) {
      state = hint.state;
      district = hint.district;
      break;
    }
  }

  if (!state) {
    const lower = complaint.toLowerCase();
    const stateMatch = INDIAN_STATES_AND_UTS.find((s) => lower.includes(s.toLowerCase()));
    if (stateMatch) state = stateMatch;
  }

  const wardMatch = complaint.match(/\b(ward\s*\d+|[A-Za-z]+\s+nagar|[A-Za-z]+\s+colony|[A-Za-z]+\s+puram)\b/i);
  const streetMatch = complaint.match(/\b([A-Za-z0-9\s]+(?:street|road|cross|lane|avenue|salai|marg|main|teru|gali))\b/i);
  const pinMatch = complaint.match(/\b([1-9]\d{5})\b/);

  return {
    category,
    state,
    district,
    town: wardMatch ? wardMatch[1].trim() : "",
    street: streetMatch ? streetMatch[1].trim().slice(0, 120) : "",
    pincode: pinMatch ? pinMatch[1] : "",
  };
}

interface LocalizedPromptPack {
  askLocation: string;
  askStreet: string;
  askDuration: string;
  askReference: string;
  askRtiRecord: string;
  askEscalationInfo: string;
  askRemedy: string;
  askName: string;
  askPhone: string;
  askGpsPermission: string;
  askManualStateDistrict: string;
  confirmGps: (summary: string) => string;
  gpsDeniedFallback: string;
  askProblem: string;
  draftReady: (portal: string, extra: string) => string;
  gmailPrompt: string;
  gmailOpening: string;
  whatsappPrompt: string;
  whatsappOpening: string;
  pdfDownloading: string;
  printOpening: string;
  savedTracker: string;
  farewell: string;
  nearestOffice: (name: string, dist: string, addr: string) => string;
}

const PACK_EN: LocalizedPromptPack = {
  askLocation: "Which exact area, street, or nearby landmark is this issue happening at?",
  askStreet: "Please share your street name, ward number, or a nearby landmark so officers can find the exact spot.",
  askDuration: "Since how many days or weeks has this issue been ongoing, and how is it affecting residents?",
  askReference: "Do you have a consumer number, bill number, order ID, or PNR number to include? (If not, just say 'none'.)",
  askRtiRecord: "Which specific department office, date period, or file record details do you want from the Public Information Officer?",
  askEscalationInfo: "When did you file the earlier complaint, and what response (or lack of action) happened since then?",
  askRemedy: "What exact corrective action or relief do you want the department to take immediately?",
  askName: "Thank you. Please tell me your full name for the official letter.",
  askPhone: "Finally, please share your 10-digit mobile number for the complaint record. It stays private on your device.",
  askGpsPermission: "May I check your device's current location to automatically fill your State, District, and area?",
  askManualStateDistrict: "Got it. Which State and District is this issue in?",
  confirmGps: (s) => `I detected your location as ${s}. Please confirm if this is right.`,
  gpsDeniedFallback: "No problem. Please tell me your State, District, and area.",
  askProblem: "Please describe the civic, consumer, or government service problem you are facing.",
  draftReady: (portal, extra) =>
    `Your formal official draft is ready and matched to ${portal}.${extra} Do you also need to visit the department office in person and hear the nearest office address near your location, or should I open Gmail, WhatsApp, or download the PDF for you?`,
  gmailPrompt: "I have prepared the Gmail draft on screen with subject and letter. Say 'Yes' or 'Allow' by voice and I will open Gmail automatically.",
  gmailOpening: "Opening Gmail automatically with your subject and complaint letter filled in.",
  whatsappPrompt: "I have prepared the WhatsApp complaint preview. Say 'Yes' or 'Allow' by voice and I will open WhatsApp automatically.",
  whatsappOpening: "Opening Official WhatsApp automatically with your complaint pre-filled.",
  pdfDownloading: "Downloading your formal complaint as an A4 PDF.",
  printOpening: "Opening print view for your complaint letter.",
  savedTracker: "Saved your complaint to My Saved Complaints tracker.",
  farewell: "Thank you for using MakkalVoice. Have a good day!",
  nearestOffice: (name, dist, addr) =>
    `The nearest relevant department office is ${name}${dist}, located at ${addr}. You can also say "Open Gmail", "Open WhatsApp", or "Download PDF".`,
};

const PACKS: Record<string, LocalizedPromptPack> = {
  English: PACK_EN,
  Tamil: {
    askLocation: "இந்தப் பிரச்சனை நடக்கும் சரியான பகுதி, தெரு அல்லது அருகிலுள்ள அடையாளம் எது?",
    askStreet: "அதிகாரிகள் இடத்தை எளிதாகக் கண்டறிய தெரு பெயர், வார்டு அல்லது அருகிலுள்ள அடையாளத்தைச் சொல்லுங்கள்.",
    askDuration: "இந்தப் பிரச்சனை எத்தனை நாட்களாக உள்ளது, மற்றும் இதனால் பொதுமக்களுக்கு என்ன சிரமம் ஏற்படுகிறது?",
    askReference: "இதில் சேர்க்க மின்கட்டண எண், நுகர்வோர் எண், பில் எண் அல்லது முந்தைய புகார் எண் உள்ளதா? இல்லை என்றால் 'இல்லை' எனச் சொல்லுங்கள்.",
    askRtiRecord: "தகவல் அறியும் உரிமைச் சட்டத்தின் கீழ் எந்தத் துறை அலுவலகம் அல்லது எந்தக் கால அளவு தகவல்கள் வேண்டும்?",
    askEscalationInfo: "முந்தைய புகாரை எப்போது அளித்தீர்கள், இதுவரை அதிகாரிகள் என்ன நடவடிக்கை எடுத்தார்கள்?",
    askRemedy: "அரசுத் துறை உடனடியாக என்ன தீர்வு அல்லது நடவடிக்கை எடுக்க வேண்டும் என விரும்புகிறீர்கள்?",
    askName: "நன்றி. புகார் கடிதத்தில் சேர்க்க உங்கள் முழுப் பெயரைச் சொல்லுங்கள்.",
    askPhone: "கடைசியாக, உங்கள் பத்து இலக்க கைபேசி எண்ணைச் சொல்லுங்கள். இது உங்கள் சாதனத்தில் மட்டுமே பாதுகாப்பாக இருக்கும்.",
    askGpsPermission: "உங்கள் மாநிலம், மாவட்டம் மற்றும் பகுதியைத் தானாகவே நிரப்ப, உங்கள் சாதனத்தின் தற்போதைய இருப்பிடத்தைப் பார்க்கலாமா? அனுமதி தருகிறீர்களா?",
    askManualStateDistrict: "சரி, உங்கள் மாநிலம் மற்றும் மாவட்டம் எது என்று சொல்லுங்கள்.",
    confirmGps: (s) => `உங்கள் தற்போதைய இருப்பிடம்: ${s}. இது சரியா?`,
    gpsDeniedFallback: "பரவாயில்லை. உங்கள் மாநிலம், மாவட்டம் மற்றும் பகுதியைச் சொல்லுங்கள்.",
    askProblem: "தயவுசெய்து உங்கள் பிரச்சனையைப் பற்றித் தெளிவாகச் சொல்லுங்கள்.",
    draftReady: (portal, extra) =>
      `உங்கள் அதிகாரப்பூர்வ புகார் கடிதம் தயாராகி, ${portal} இணையதளத்துடன் இணைக்கப்பட்டுள்ளது.${extra} நீங்கள் நேரில் அரசு அலுவலகத்திற்குச் செல்ல விரும்புகிறீர்களா? உங்கள் இருப்பிடத்திற்கு அருகிலுள்ள துறை அலுவலகத்தின் முகவரியைச் சொல்லட்டுமா, அல்லது மின்னஞ்சல், வாட்ஸ்அப் அல்லது PDF திறக்கட்டுமா?`,
    gmailPrompt: "மின்னஞ்சல் கடிதம் தயாராக உள்ளது. தானாகவே திறக்க குரல் மூலம் 'ஆமாம்' அல்லது 'அனுமதி' என்று சொல்லுங்கள்.",
    gmailOpening: "உங்கள் புகார் கடிதத்துடன் மின்னஞ்சல் தானாகவே திறக்கப்படுகிறது.",
    whatsappPrompt: "அதிகாரப்பூர்வ வாட்ஸ்அப் செய்தி தயாராக உள்ளது. தானாகவே திறக்க 'ஆமாம்' என்று சொல்லுங்கள்.",
    whatsappOpening: "உங்கள் புகார் செய்தியுடன் வாட்ஸ்அப் தானாகவே திறக்கப்படுகிறது.",
    pdfDownloading: "உங்கள் புகார் கடிதம் PDF கோப்பாகப் பதிவிறக்கப்படுகிறது.",
    printOpening: "உங்கள் கடிதத்தை அச்சிடும் திரை திறக்கப்படுகிறது.",
    savedTracker: "உங்கள் புகார் கண்காணிப்புப் பட்டியலில் சேமிக்கப்பட்டது.",
    farewell: "மக்கள் வாய்ஸ் பயன்படுத்தியதற்கு நன்றி. வணக்கம்!",
    nearestOffice: (name, dist, addr) =>
      `உங்கள் இருப்பிடத்திற்கு அருகிலுள்ள துறை அலுவலகம்: ${name}${dist}, முகவரி: ${addr}.`,
  },
  Hindi: {
    askLocation: "कृपया बताएं यह समस्या किस इलाके, गली या ज़िले में हो रही है?",
    askStreet: "अधिकारियों के लिए सटीक स्थान खोजने हेतु गली, मोहल्ला, वार्ड या नज़दीकी पहचान बताइए।",
    askDuration: "यह समस्या कितने दिनों से है और इससे आम लोगों को क्या परेशानी हो रही है?",
    askReference: "क्या आपके पास कोई बिल नंबर, उपभोक्ता नंबर, ऑर्डर आईडी या पुराना शिकायत नंबर है? न हो तो 'नहीं' बोलें।",
    askRtiRecord: "सूचना के अधिकार के तहत आपको किस विभाग कार्यालय, तारीख या किस रिकॉर्ड की जानकारी चाहिए?",
    askEscalationInfo: "आपने पिछली शिकायत कब दर्ज की थी और तब से अब तक क्या कार्रवाई हुई?",
    askRemedy: "आप विभाग से तुरंत किस समाधान या कार्रवाई की मांग कर रहे हैं?",
    askName: "धन्यवाद। शिकायत पत्र के लिए कृपया अपना पूरा नाम बताइए।",
    askPhone: "अंत में, कृपया अपना दस अंकों का मोबाइल नंबर बताइए। यह केवल आपके डिवाइस पर सुरक्षित रहेगा।",
    askGpsPermission: "क्या मैं आपका राज्य, ज़िला और इलाका अपने-आप भरने के लिए आपके फ़ोन का वर्तमान स्थान देख सकता हूँ? क्या आप अनुमति देते हैं?",
    askManualStateDistrict: "ठीक है, कृपया बताइए यह समस्या किस राज्य और ज़िले में है?",
    confirmGps: (s) => `आपका वर्तमान स्थान मिला है: ${s}। क्या यह सही है?`,
    gpsDeniedFallback: "कोई बात नहीं। कृपया अपना राज्य, ज़िला और इलाका बताइए।",
    askProblem: "कृपया अपनी समस्या के बारे में विस्तार से बताइए।",
    draftReady: (portal, extra) =>
      `आपका आधिकारिक शिकायत पत्र तैयार हो गया है और ${portal} पोर्टल से जुड़ गया है।${extra} क्या आप सीधे सरकारी कार्यालय जाना चाहते हैं और अपने स्थान के नजदीकी कार्यालय का पता जानना चाहते हैं, या मैं Gmail / WhatsApp खोलूँ?`,
    gmailPrompt: "ईमेल का ड्राफ्ट तैयार है। अपने-आप खोलने के लिए कृपया 'हाँ' या 'अनुमति' बोलें।",
    gmailOpening: "आपके पत्र के साथ Gmail अपने-आप खोला जा रहा है।",
    whatsappPrompt: "आधिकारिक व्हाट्सएप संदेश तैयार है। अपने-आप खोलने के लिए 'हाँ' कहें।",
    whatsappOpening: "आपकी शिकायत के साथ व्हाट्सएप खोला जा रहा है।",
    pdfDownloading: "आपका आधिकारिक शिकायत पत्र PDF के रूप में डाउनलोड हो रहा है।",
    printOpening: "आपके पत्र का प्रिंट व्यू खोला जा रहा है।",
    savedTracker: "आपकी शिकायत ट्रैकर में सेव कर ली गई है।",
    farewell: "मक्कल वॉइस का उपयोग करने के लिए धन्यवाद। नमस्ते!",
    nearestOffice: (name, dist, addr) =>
      `आपके स्थान के सबसे नजदीकी संबंधित कार्यालय ${name}${dist} है, पता: ${addr}।`,
  },
  Telugu: {
    askLocation: "ఈ సమస్య ఏ ప్రాంతం, వీధి లేదా జిల్లాలో జరుగుతుందో దయచేసి చెప్పండి?",
    askStreet: "అధికారులు సరైన స్థలాన్ని గుర్తించడానికి వీధి పేరు, వార్డు లేదా దగ్గరలోని గుర్తును చెప్పండి.",
    askDuration: "ఈ సమస్య ఎన్ని రోజులుగా ఉంది మరియు దీని వల్ల ప్రజలకు ఏమి ఇబ్బంది కలుగుతోంది?",
    askReference: "దీనికి సంబంధించిన బిల్లు నంబర్, కన్జ్యూమర్ నంబర్ లేదా పాత ఫిర్యాదు సంఖ్య ఏదైనా ఉందా? లేకపోతే 'లేదు' అని చెప్పండి.",
    askRtiRecord: "సమాచార హక్కు చట్టం కింద ఏ శాఖ కార్యాలయం లేదా ఏ కాలానికి సంబంధించిన సమాచారం కావాలి?",
    askEscalationInfo: "మీరు మునుపటి ఫిర్యాదు ఎప్పుడు చేశారు మరియు ఇప్పటివరకు ఏ చర్య తీసుకోబడింది?",
    askRemedy: "సంబంధిత శాఖ నుండి మీరు తక్షణమే ఏ చర్యను కోరుకుంటున్నారు?",
    askName: "ధన్యవాదాలు. అధికారిక లేఖ కోసం దయచేసి మీ పూర్తి పేరు చెప్పండి.",
    askPhone: "చివరగా, దయచేసి మీ పది అంకెల మొబైల్ నంబర్ చెప్పండి. ఇది మీ ఫోన్‌లోనే సురక్షితంగా ఉంటుంది.",
    askGpsPermission: "మీ రాష్ట్రం, జిల్లా మరియు ప్రాంతాన్ని స్వయంగా నింపడానికి మీ పరికరం యొక్క ప్రస్తుత స్థానాన్ని తనిఖీ చేయవచ్చా? అనుమతి ఇస్తారా?",
    askManualStateDistrict: "సరే, ఈ సమస్య ఏ రాష్ట్రం మరియు జిల్లాలో ఉందో చెప్పండి.",
    confirmGps: (s) => `మీ ప్రస్తుత స్థానం: ${s}. ఇది సరైనదేనా?`,
    gpsDeniedFallback: "పర్వాలేదు. దయచేసి మీ రాష్ట్రం, జిల్లా మరియు ప్రాంతం చెప్పండి.",
    askProblem: "దయచేసి మీ సమస్యను స్పష్టంగా వివరించండి.",
    draftReady: (portal, extra) =>
      `మీ అధికారిక ఫిర్యాదు లేఖ సిద్ధంగా ఉంది మరియు ${portal} పోర్టల్‌కు జతచేయబడింది.${extra} మీరు నేరుగా ప్రభుత్వ కార్యాలయానికి వెళ్లాలనుకుంటున్నారా? మీ సమీప కార్యాలయ చిరునామా చెప్పమంటారా, లేదా జీమెయిల్ తెరవమంటారా?`,
    gmailPrompt: "జీమెయిల్ డ్రాఫ్ట్ సిద్ధంగా ఉంది. తెరవడానికి దయచేసి 'అవును' అని చెప్పండి.",
    gmailOpening: "మీ లేఖతో జీమెయిల్ తెరవబడుతోంది.",
    whatsappPrompt: "వాట్సాప్ సందేశం సిద్ధంగా ఉంది. కొనసాగడానికి 'అవును' అని చెప్పండి.",
    whatsappOpening: "మీ ఫిర్యాదుతో వాట్సాప్ తెరవబడుతోంది.",
    pdfDownloading: "మీ లేఖ PDF గా డౌన్‌లోడ్ అవుతోంది.",
    printOpening: "మీ లేఖ ప్రింಟ್ పేజీ తెరవబడుతోంది.",
    savedTracker: "మీ ఫిర్యాదు ట్రాకర్‌లో సేవ్ చేయబడింది.",
    farewell: "మక్కల్ వాయిస్ ఉపయోగించినందుకు ధన్యవాదాలు!",
    nearestOffice: (name, dist, addr) => `సమీప కార్యాలయం ${name}${dist}, చిరునామా: ${addr}.`,
  },
  Kannada: {
    askLocation: "ಈ ಸಮಸ್ಯೆ ಯಾವ ಪ್ರದೇಶ, ರಸ್ತೆ ಅಥವಾ ಜಿಲ್ಲೆಯಲ್ಲಿ ನಡೆಯುತ್ತಿದೆ?",
    askStreet: "ಅಧಿಕಾರಿಗಳು ಸ್ಥಳವನ್ನು ಗುರುತಿಸಲು ರಸ್ತೆ ಹೆಸರು, ವಾರ್ಡ್ ಅಥವಾ ಹತ್ತಿರದ ಗುರುತು ತಿಳಿಸಿ.",
    askDuration: "ಈ ಸಮಸ್ಯೆ ಎಷ್ಟು ದಿನಗಳಿಂದ ಇದೆ ಮತ್ತು ಇದರಿಂದ ಸಾರ್ವಜನಿಕರಿಗೆ ಏನು ತೊಂದರೆಯಾಗುತ್ತಿದೆ?",
    askReference: "ಬಿಲ್ ಸಂಖ್ಯೆ, ಗ್ರಾಹಕ ಸಂಖ್ಯೆ ಅಥವಾ ಹಳೆಯ ದೂರು ಸಂಖ್ಯೆ ಇದೆಯೇ? ಇಲ್ಲದಿದ್ದರೆ 'ಇಲ್ಲ' ಎನ್ನಿ.",
    askRtiRecord: "ಮಾಹಿತಿ ಹಕ್ಕು ಕಾಯ್ದೆಯಡಿ ಯಾವ ಇಲಾಖೆ ಅಥವಾ ಅವಧಿಯ ದಾಖಲೆ ಮಾಹಿತಿ ಬೇಕು?",
    askEscalationInfo: "ಹಿಂದಿನ ದೂರನ್ನು ಯಾವಾಗ ಸಲ್ಲಿಸಲಾಗಿತ್ತು ಮತ್ತು ಇದುವರೆಗೆ ಏನು ಕ್ರಮ ಕೈಗೊಳ್ಳಲಾಗಿದೆ?",
    askRemedy: "ಸಂಬಂಧಿತ ಇಲಾಖೆಯಿಂದ ತಕ್ಷಣ ಯಾವ ಕ್ರಮವನ್ನು ನಿರೀಕ್ಷಿಸುತ್ತೀರಿ?",
    askName: "ಧನ್ಯವಾದಗಳು. ಅಧಿಕೃತ ಪತ್ರಕ್ಕಾಗಿ ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರನ್ನು ಹೇಳಿ.",
    askPhone: "ಕೊನೆಯದಾಗಿ, ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹತ್ತು ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ಹೇಳಿ.",
    askGpsPermission: "ನಿಮ್ಮ ರಾಜ್ಯ, ಜಿಲ್ಲೆ ಮತ್ತು ಪ್ರದೇಶವನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ತುಂಬಲು ಪ್ರಸ್ತುತ ಸ್ಥಳವನ್ನು ಪರಿಶೀಲಿಸಲೇ? ಅನುಮತಿ ಇದೆಯೇ?",
    askManualStateDistrict: "ಸರಿ, ಇದು ಯಾವ ರಾಜ್ಯ ಮತ್ತು ಜಿಲ್ಲೆಯಲ್ಲಿದೆ ಎಂದು ತಿಳಿಸಿ.",
    confirmGps: (s) => `ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ${s} ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ. ಇದು ಸರಿಯಾಗಿದೆಯೇ?`,
    gpsDeniedFallback: "ತೊಂದರೆಯಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ರಾಜ್ಯ, ಜಿಲ್ಲೆ ಮತ್ತು ಪ್ರದೇಶವನ್ನು ಹೇಳಿ.",
    askProblem: "ದಯವಿಟ್ಟು ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ವಿವರವಾಗಿ ಹೇಳಿ.",
    draftReady: (portal, extra) =>
      `ನಿಮ್ಮ ಅಧಿಕೃತ ದೂರು ಪತ್ರ ಸಿದ್ಧವಾಗಿದೆ ಮತ್ತು ${portal} ಗೆ ಹೊಂದಿಸಲಾಗಿದೆ.${extra} ನೀವು ನೇರವಾಗಿ ಸರ್ಕಾರಿ ಕಚೇರಿಗೆ ಭೇಟಿ ನೀಡಲು ಬಯಸುತ್ತೀರಾ? ಹತ್ತಿರದ ಕಚೇರಿ ವಿಳಾಸವನ್ನು ಹೇಳಲೇ, ಅಥವಾ ಜಿಮೇಲ್ ತೆರೆಯಲೇ?`,
    gmailPrompt: "ಜಿಮೇಲ್ ಕರಡು ಸಿದ್ಧವಾಗಿದೆ. ತೆರೆಯಲು 'ಹೌದು' ಎಂದು ಹೇಳಿ.",
    gmailOpening: "ನಿಮ್ಮ ದೂರು ಪತ್ರದೊಂದಿಗೆ ಜಿಮೇಲ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.",
    whatsappPrompt: "ವಾಟ್ಸಾಪ್ ಸಂದೇಶ ಸಿದ್ಧವಾಗಿದೆ. ತೆರೆಯಲು 'ಹೌದು' ಎಂದು ಹೇಳಿ.",
    whatsappOpening: "ನಿಮ್ಮ ದೂರಿನೊಂದಿಗೆ ವಾಟ್ಸಾಪ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.",
    pdfDownloading: "ನಿಮ್ಮ ದೂರು ಪತ್ರವನ್ನು PDF ಆಗಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ.",
    printOpening: "ಮುದ್ರಣ ವೀಕ್ಷಣೆಯನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.",
    savedTracker: "ನಿಮ್ಮ ದೂರನ್ನು ಟ್ರ್ಯಾಕರ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.",
    farewell: "ಮಕ್ಕಳ್ ವಾಯ್ಸ್ ಬಳಸಿದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು!",
    nearestOffice: (name, dist, addr) => `ಹತ್ತಿರದ ಕಚೇರಿ ${name}${dist}, ವಿಳಾಸ: ${addr}.`,
  },
  Malayalam: {
    askLocation: "ഈ പ്രശ്നം നടക്കുന്ന സ്ഥലം, തെരുവ് അല്ലെങ്കിൽ ജില്ല ഏതാണ്?",
    askStreet: "ഉദ്യോഗസ്ഥർക്ക് സ്ഥലം കണ്ടെത്താൻ തെരുവിന്റെ പേര്, വാർഡ് അല്ലെങ്കിൽ അടുത്തുള്ള അടയാളം പറയുക.",
    askDuration: "ഈ പ്രശ്നം എത്ര ദിവസമായി തുടരുന്നു, പൊതുജനങ്ങൾക്ക് എന്തൊക്കെ ബുദ്ധിമുട്ടുകൾ ഉണ്ടാകുന്നു?",
    askReference: "ബിൽ നമ്പറോ കൺസ്യൂമർ നമ്പറോ പഴയ പരാതി നമ്പറോ ചേർക്കാനുണ്ടോ? ഇല്ലെങ്കിൽ 'ഇല്ല' എന്ന് പറയുക.",
    askRtiRecord: "വിവരാവകാശ നിയമപ്രകാരം ഏത് ഓഫീസിൽ നിന്നുള്ള, ഏത് കാലയളവിലെ വിവരമാണ് ആവശ്യം?",
    askEscalationInfo: "മുൻ പരാതി എന്നാണ് നൽകിയത്, ഇതുവരെ എന്ത് നടപടിയാണ് ഉണ്ടായത്?",
    askRemedy: "ബന്ധപ്പെട്ട വകുപ്പിൽ നിന്ന് ഉടൻ എന്ത് നടപടിയാണ് പ്രതീക്ഷിക്കുന്നത്?",
    askName: "നന്ദി. ഔദ്യോഗിക കത്തിനായി നിങ്ങളുടെ മുഴുവൻ പേര് പറയുക.",
    askPhone: "അവസാനമായി, നിങ്ങളുടെ പത്ത് അക്ക മൊബൈൽ നമ്പർ പറയുക.",
    askGpsPermission: "നിങ്ങളുടെ സംസ്ഥാനം, ജില്ല, സ്ഥലം എന്നിവ സ്വയം ചേർക്കാൻ ഇപ്പോഴത്തെ സ്ഥാനം പരിശോധിക്കട്ടെ? അനുമതി നൽകുന്നുണ്ടോ?",
    askManualStateDistrict: "ശരി, നിങ്ങളുടെ സംസ്ഥാനവും ജില്ലയും ഏതാണെന്ന് പറയുക.",
    confirmGps: (s) => `നിങ്ങളുടെ സ്ഥാനം ${s} എന്ന് കണ്ടെത്തി. ഇത് ശരിയാണോ?`,
    gpsDeniedFallback: "കുഴപ്പമില്ല. നിങ്ങളുടെ സംസ്ഥാനം, ജില്ല, പ്രദേശം എന്നിവ പറയുക.",
    askProblem: "ദയവായി നിങ്ങളുടെ പ്രശ്നം വ്യക്തമായി പറയുക.",
    draftReady: (portal, extra) =>
      `നിങ്ങളുടെ ഔദ്യോഗിക പരാതി തയ്യാറായി, ${portal} പോർട്ടലുമായി ബന്ധിപ്പിച്ചിരിക്കുന്നു.${extra} നിങ്ങൾ നേരിട്ട് ഓഫീസിൽ പോകാൻ ആഗ്രഹിക്കുന്നുണ്ടോ? ഏറ്റവും അടുത്തുള്ള ഓഫീസ് വിലാസം പറയട്ടെ, അതോ ജിമെയിൽ തുറക്കട്ടെ?`,
    gmailPrompt: "ജിമെയിൽ സന്ദേശം തയ്യാറാണ്. തുറക്കാൻ 'അതെ' എന്ന് പറയുക.",
    gmailOpening: "നിങ്ങളുടെ കത്തുമായി ജിമെയിൽ തുറക്കുന്നു.",
    whatsappPrompt: "വാട്ട്‌സ്ആപ്പ് സന്ദേശം തയ്യാറാണ്. തുറക്കാൻ 'അതെ' എന്ന് പറയുക.",
    whatsappOpening: "നിങ്ങളുടെ പരാതിയുമായി വാട്ട്‌സ്ആപ്പ് തുറക്കുന്നു.",
    pdfDownloading: "നിങ്ങളുടെ പരാതി PDF ആയി ഡൗൺലോഡ് ചെയ്യുന്നു.",
    printOpening: "പ്രിന്റ് പേജ് തുറക്കുന്നു.",
    savedTracker: "പരാതി ട്രാക്കറിൽ സേവ് ചെയ്തു.",
    farewell: "മക്കൾ വോയ്‌സ് ഉപയോഗിച്ചതിന് നന്ദി!",
    nearestOffice: (name, dist, addr) => `ഏറ്റവും അടുത്തുള്ള ഓഫീസ് ${name}${dist}, വിലാസം: ${addr}.`,
  },
  Bengali: {
    askLocation: "এই সমস্যাটি ঠিক কোন এলাকা, রাস্তা বা জেলায় হচ্ছে দয়া করে বলুন?",
    askStreet: "কর্মকর্তাদের স্থান খুঁজে পেতে রাস্তার নাম, ওয়ার্ড নম্বর বা কাছের পরিচিত স্থানের নাম বলুন।",
    askDuration: "সমস্যাটি কত দিন ধরে চলছে এবং এতে সাধারণ মানুষের কী অসুবিধা হচ্ছে?",
    askReference: "কোনো বিল নম্বর, গ্রাহক নম্বর, অর্ডার আইডি বা আগের অভিযোগ নম্বর থাকলে বলুন; না থাকলে 'নেই' বলুন।",
    askRtiRecord: "তথ্য অধিকার আইনে কোন দপ্তর বা কোন সময়ের নথির তথ্য প্রয়োজন?",
    askEscalationInfo: "আগের অভিযোগটি কবে করা হয়েছিল এবং এখনও পর্যন্ত কী পদক্ষেপ নেওয়া হয়েছে?",
    askRemedy: "সংশ্লিষ্ট দপ্তরের কাছে অবিলম্বে কী সমাধান চাইছেন?",
    askName: "ধন্যবাদ। সরকারি চিঠির জন্য আপনার সম্পূর্ণ নাম বলুন।",
    askPhone: "শেষে, আপনার ১০ সংখ্যার মোবাইল নম্বর বলুন। এটি শুধু আপনার ফোনেই সুরক্ষিত থাকবে।",
    askGpsPermission: "আপনার রাজ্য, জেলা এবং এলাকা স্বয়ংক্রিয়ভাবে পূরণ করতে আপনার বর্তমান অবস্থান পরীক্ষা করতে পারি কি?",
    askManualStateDistrict: "ঠিক আছে, সমস্যাটি কোন রাজ্য ও জেলায় তা বলুন।",
    confirmGps: (s) => `আপনার বর্তমান অবস্থান: ${s}। এটি কি সঠিক?`,
    gpsDeniedFallback: "কোনো সমস্যা নেই। আপনার রাজ্য, জেলা এবং এলাকার নাম বলুন।",
    askProblem: "দয়া করে আপনার সমস্যাটি বিস্তারিতভাবে বলুন।",
    draftReady: (portal, extra) =>
      `আপনার আনুষ্ঠানিক অভিযোগপত্র তৈরি হয়েছে এবং ${portal}-এর সাথে যুক্ত করা হয়েছে।${extra} আপনি কি সরাসরি দপ্তরে যেতে চান এবং নিকটস্থ অফিসের ঠিকানা জানতে চান, নাকি আমি Gmail খুলব?`,
    gmailPrompt: "ইমেল খসড়া তৈরি আছে। খুলতে চাইলে 'হ্যাঁ' বলুন।",
    gmailOpening: "আপনার চিঠিসহ Gmail খোলা হচ্ছে।",
    whatsappPrompt: "হোয়াটসঅ্যাপ বার্তা তৈরি আছে। খুলতে 'হ্যাঁ' বলুন।",
    whatsappOpening: "আপনার অভিযোগসহ WhatsApp খোলা হচ্ছে।",
    pdfDownloading: "আপনার চিঠি PDF হিসেবে ডাউনলোড হচ্ছে।",
    printOpening: "প্রিন্ট ভিউ খোলা হচ্ছে।",
    savedTracker: "অভিযোগটি ট্র্যাকারে সংরক্ষণ করা হয়েছে।",
    farewell: "মক্কাল ভয়েস ব্যবহার করার জন্য ধন্যবাদ। নমস্কার!",
    nearestOffice: (name, dist, addr) => `নিকটস্থ অফিস: ${name}${dist}, ঠিকানা: ${addr}।`,
  },
  Marathi: {
    askLocation: "ही समस्या नेमक्या कोणत्या भागात, रस्त्यावर किंवा जिल्ह्यात आहे ते सांगा?",
    askStreet: "अधिकाऱ्यांना अचूक ठिकाण सापडण्यासाठी रस्त्याचे नाव, प्रभाग किंवा जवळची खूण सांगा.",
    askDuration: "ही समस्या किती दिवसांपासून आहे आणि यामुळे नागरिकांची काय गैरसोय होत आहे?",
    askReference: "तुमच्याकडे काही बिल क्रमांक, ग्राहक क्रमांक किंवा मागील तक्रार क्रमांक आहे का? नसल्यास 'नाही' म्हणा.",
    askRtiRecord: "माहिती अधिकार कायद्यांतर्गत कोणत्या कार्यालयाची किंवा कालावधीची माहिती हवी आहे?",
    askEscalationInfo: "मागील तक्रार कधी नोंदवली होती आणि आतापर्यंत काय कारवाई झाली?",
    askRemedy: "संबंधित विभागाने तात्काळ कोणती कार्यवाही करावी अशी तुमची अपेक्षा आहे?",
    askName: "धन्यवाद. अधिकृत पत्रासाठी कृपया तुमचे पूर्ण नाव सांगा.",
    askPhone: "शेवटी, कृपया तुमचा दहा अंकी मोबाईल क्रमांक सांगा.",
    askGpsPermission: "तुमचे राज्य, जिल्हा आणि भाग आपोआप भरण्यासाठी तुमचे सध्याचे स्थान तपासू का?",
    askManualStateDistrict: "ठीक आहे, हे कोणत्या राज्य आणि जिल्ह्यात आहे ते सांगा.",
    confirmGps: (s) => `तुमचे सध्याचे स्थान ${s} असे मिळाले आहे. हे बरोबर आहे का?`,
    gpsDeniedFallback: "हरकत नाही. कृपया तुमचे राज्य, जिल्हा आणि भाग सांगा.",
    askProblem: "कृपया तुमची समस्या सविस्तर सांगा.",
    draftReady: (portal, extra) =>
      `तुमचे अधिकृत तक्रार पत्र तयार आहे आणि ${portal} पोर्टलशी जोडले आहे.${extra} तुम्हाला थेट सरकारी कार्यालयात जायचे आहे का आणि जवळच्या कार्यालयाचा पत्ता हवा आहे का, की मी Gmail उघडू?`,
    gmailPrompt: "ईमेल मसुदा तयार आहे. उघडण्यासाठी 'हो' म्हणा.",
    gmailOpening: "तुमच्या पत्रासह Gmail उघडत आहे.",
    whatsappPrompt: "व्हॉट्सॲप संदेश तयार आहे. पुढे जाण्यासाठी 'हो' म्हणा.",
    whatsappOpening: "तुमच्या तक्रारीसह WhatsApp उघडत आहे.",
    pdfDownloading: "तुमचे पत्र PDF म्हणून डाउनलोड होत आहे.",
    printOpening: "प्रिंट दृश्य उघडत आहे.",
    savedTracker: "तक्रार ट्रॅकरमध्ये जतन केली आहे.",
    farewell: "मक्कल व्हॉइस वापरल्याबद्दल धन्यवाद. नमस्कार!",
    nearestOffice: (name, dist, addr) => `जवळचे कार्यालय: ${name}${dist}, पत्ता: ${addr}.`,
  },
  Gujarati: {
    askLocation: "આ સમસ્યા કયા વિસ્તાર, શેરી અથવા જિલ્લામાં થઈ રહી છે તે જણાવો?",
    askStreet: "અધિકારીઓને ચોક્કસ સ્થળ મળે તે માટે શેરીનું નામ, વોર્ડ અથવા નજીકની ઓળખ જણાવો.",
    askDuration: "આ સમસ્યા કેટલા દિવસથી છે અને તેનાથી લોકોને શું મુશ્કેલી પડી રહી છે?",
    askReference: "શું તમારી પાસે બિલ નંબર, ગ્રાહક નંબર અથવા જૂનો ફરિયાદ નંબર છે? ન હોય તો 'ના' કહો.",
    askRtiRecord: "માહિતી અધિકાર હેઠળ કઈ કચેરી કે સમયગાળાની માહિતી જોઈએ છે?",
    askEscalationInfo: "અગાઉની ફરિયાદ ક્યારે કરી હતી અને અત્યાર સુધી શું પગલાં લેવાયા?",
    askRemedy: "સંબંધિત વિભાગ પાસેથી તાત્કાલિક કયા ઉકેલની અપેક્ષા છે?",
    askName: "આભાર. સત્તાવાર પત્ર માટે કૃપા કરીને તમારું પૂરું નામ જણાવો.",
    askPhone: "અંતે, કૃપા કરીને તમારો દસ અંકનો મોબાઇલ નંબર જણાવો.",
    askGpsPermission: "તમારું રાજ્ય, જિલ્લો અને વિસ્તાર આપમેળે ભરવા માટે તમારું હાલનું સ્થાન તપાસી શકું?",
    askManualStateDistrict: "સારું, કયું રાજ્ય અને જિલ્લો છે તે જણાવો.",
    confirmGps: (s) => `તમારું હાલનું સ્થાન ${s} મળ્યું છે. શું આ સાચું છે?`,
    gpsDeniedFallback: "વાંધો નહીં. તમારું રાજ્ય, જિલ્લો અને વિસ્તાર જણાવો.",
    askProblem: "કૃપા કરીને તમારી સમસ્યા વિગતવાર જણાવો.",
    draftReady: (portal, extra) =>
      `તમારો સત્તાવાર ફરિયાદ પત્ર તૈયાર છે અને ${portal} સાથે જોડાયેલ છે.${extra} શું તમારે સીધા સરકારી કચેરીએ જવું છે અને નજીકની કચેરીનું સરનામું જાણવું છે, કે હું Gmail ખોલું?`,
    gmailPrompt: "ઈમેઈલ ડ્રાફ્ટ તૈયાર છે. ખોલવા માટે 'હા' કહો.",
    gmailOpening: "તમારા પત્ર સાથે Gmail ખૂલી રહ્યું છે.",
    whatsappPrompt: "વોટ્સએપ સંદેશ તૈયાર છે. ખોલવા માટે 'હા' કહો.",
    whatsappOpening: "તમારી ફરિયાદ સાથે WhatsApp ખૂલી રહ્યું છે.",
    pdfDownloading: "તમારો પત્ર PDF તરીકે ડાઉનલોડ થઈ રહ્યો છે.",
    printOpening: "પ્રિન્ટ વ્યૂ ખૂલી રહ્યું છે.",
    savedTracker: "ફરિયાદ ટ્રેકરમાં સેવ થઈ ગઈ છે.",
    farewell: "મક્કલ વોઇસ વાપરવા બદલ આભાર. નમસ્તે!",
    nearestOffice: (name, dist, addr) => `નજીકની કચેરી: ${name}${dist}, સરનામું: ${addr}.`,
  },
  Punjabi: {
    askLocation: "ਕਿਰਪਾ ਕਰਕੇ ਦੱਸੋ ਇਹ ਸਮੱਸਿਆ ਕਿਸ ਇਲਾਕੇ, ਗਲੀ ਜਾਂ ਜ਼ਿਲ੍ਹੇ ਵਿੱਚ ਆ ਰਹੀ ਹੈ?",
    askStreet: "ਅਧਿਕਾਰੀਆਂ ਨੂੰ ਸਹੀ ਥਾਂ ਲੱਭਣ ਲਈ ਗਲੀ, ਵਾਰਡ ਜਾਂ ਨੇੜਲੀ ਪਛਾਣ ਦੱਸੋ।",
    askDuration: "ਇਹ ਸਮੱਸਿਆ ਕਿੰਨੇ ਦਿਨਾਂ ਤੋਂ ਹੈ ਅਤੇ ਇਸ ਨਾਲ ਲੋਕਾਂ ਨੂੰ ਕੀ ਪਰੇਸ਼ਾਨੀ ਹੋ ਰਹੀ ਹੈ?",
    askReference: "ਕੀ ਤੁਹਾਡੇ ਕੋਲ ਬਿੱਲ ਨੰਬਰ, ਖਪਤਕਾਰ ਨੰਬਰ ਜਾਂ ਪੁਰਾਣਾ ਸ਼ਿਕਾਇਤ ਨੰਬਰ ਹੈ? ਜੇ ਨਹੀਂ ਤਾਂ 'ਨਹੀਂ' ਕਹੋ।",
    askRtiRecord: "RTI ਹੇਠ ਤੁਹਾਨੂੰ ਕਿਸ ਵਿਭਾਗ ਜਾਂ ਕਿਸ ਸਮੇਂ ਦੇ ਰਿਕਾਰਡ ਦੀ ਜਾਣਕਾਰੀ ਚਾਹੀਦੀ ਹੈ?",
    askEscalationInfo: "ਪਿਛਲੀ ਸ਼ਿਕਾਇਤ ਕਦੋਂ ਦਰਜ ਕੀਤੀ ਸੀ ਅਤੇ ਹੁਣ ਤੱਕ ਕੀ ਕਾਰਵਾਈ ਹੋਈ?",
    askRemedy: "ਤੁਸੀਂ ਵਿਭਾਗ ਤੋਂ ਤੁਰੰਤ ਕਿਹੜੀ ਕਾਰਵਾਈ ਦੀ ਮੰਗ ਕਰ ਰਹੇ ਹੋ?",
    askName: "ਧੰਨਵਾਦ। ਅਧਿਕਾਰਤ ਪੱਤਰ ਲਈ ਆਪਣਾ ਪੂਰਾ ਨਾਮ ਦੱਸੋ।",
    askPhone: "ਅੰਤ ਵਿੱਚ, ਆਪਣਾ ਦਸ ਅੰਕਾਂ ਦਾ ਮੋਬਾਈਲ ਨੰਬਰ ਦੱਸੋ।",
    askGpsPermission: "ਤੁਹਾਡਾ ਰਾਜ, ਜ਼ਿਲ੍ਹਾ ਅਤੇ ਇਲਾਕਾ ਆਪਣੇ-ਆਪ ਭਰਨ ਲਈ ਕੀ ਮੈਂ ਤੁਹਾਡਾ ਮੌਜੂਦਾ ਟਿਕਾਣਾ ਦੇਖ ਸਕਦਾ ਹਾਂ?",
    askManualStateDistrict: "ਠੀਕ ਹੈ, ਇਹ ਕਿਸ ਰਾਜ ਅਤੇ ਜ਼ਿਲ੍ਹੇ ਵਿੱਚ ਹੈ?",
    confirmGps: (s) => `ਤੁਹਾਡਾ ਮੌਜੂਦਾ ਟਿਕਾਣਾ ${s} ਮਿਲਿਆ ਹੈ। ਕੀ ਇਹ ਸਹੀ ਹੈ?`,
    gpsDeniedFallback: "ਕੋਈ ਗੱਲ ਨਹੀਂ। ਆਪਣਾ ਰਾਜ, ਜ਼ਿਲ੍ਹਾ ਅਤੇ ਇਲਾਕਾ ਦੱਸੋ।",
    askProblem: "ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੀ ਸਮੱਸਿਆ ਵਿਸਥਾਰ ਨਾਲ ਦੱਸੋ।",
    draftReady: (portal, extra) =>
      `ਤੁਹਾਡਾ ਅਧਿਕਾਰਤ ਸ਼ਿਕਾਇਤ ਪੱਤਰ ਤਿਆਰ ਹੈ ਅਤੇ ${portal} ਨਾਲ ਜੁੜਿਆ ਹੋਇਆ ਹੈ।${extra} ਕੀ ਤੁਸੀਂ ਸਿੱਧੇ ਦਫ਼ਤਰ ਜਾਣਾ ਚਾਹੁੰਦੇ ਹੋ ਅਤੇ ਨੇੜਲੇ ਦਫ਼ਤਰ ਦਾ ਪਤਾ ਜਾਣਨਾ ਚਾਹੁੰਦੇ ਹੋ, ਜਾਂ ਮੈਂ Gmail ਖੋਲ੍ਹਾਂ?`,
    gmailPrompt: "ਈਮੇਲ ਖਰੜਾ ਤਿਆਰ ਹੈ। ਖੋਲ੍ਹਣ ਲਈ 'ਹਾਂ' ਕਹੋ।",
    gmailOpening: "ਤੁਹਾਡੇ ਪੱਤਰ ਨਾਲ Gmail ਖੁੱਲ੍ਹ ਰਿਹਾ ਹੈ।",
    whatsappPrompt: "ਵਟਸਐਪ ਸੁਨੇਹਾ ਤਿਆਰ ਹੈ। ਖੋਲ੍ਹਣ ਲਈ 'ਹਾਂ' ਕਹੋ।",
    whatsappOpening: "ਤੁਹਾਡੀ ਸ਼ਿਕਾਇਤ ਨਾਲ WhatsApp ਖੁੱਲ੍ਹ ਰਿਹਾ ਹੈ।",
    pdfDownloading: "ਤੁਹਾਡਾ ਪੱਤਰ PDF ਵਜੋਂ ਡਾਊਨਲੋਡ ਹੋ ਰਿਹਾ ਹੈ।",
    printOpening: "ਪ੍ਰਿੰਟ ਵਿਊ ਖੁੱਲ੍ਹ ਰਿਹਾ ਹੈ।",
    savedTracker: "ਤੁਹਾਡੀ ਸ਼ਿਕਾਇਤ ਟਰੈਕਰ ਵਿੱਚ ਸੁਰੱਖਿਅਤ ਹੋ ਗਈ ਹੈ।",
    farewell: "ਮੱਕਲ ਵਾਇਸ ਵਰਤਣ ਲਈ ਧੰਨਵਾਦ। ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ!",
    nearestOffice: (name, dist, addr) => `ਨੇੜਲਾ ਦਫ਼ਤਰ: ${name}${dist}, ਪਤਾ: ${addr}।`,
  },
  Odia: {
    askLocation: "ଏହି ସମସ୍ୟା କେଉଁ ଅଞ୍ଚଳ, ରାସ୍ତା କିମ୍ବା ଜିଲ୍ଲାରେ ହେଉଛି ଦୟାକରି କୁହନ୍ତୁ?",
    askStreet: "ଅଧିକାରୀମାନେ ସଠିକ୍ ସ୍ଥାନ ପାଇବା ପାଇଁ ରାସ୍ତା ନାମ, ୱାର୍ଡ କିମ୍ବା ନିକଟସ୍ଥ ଚିହ୍ନ କୁହନ୍ତୁ।",
    askDuration: "ଏହି ସମସ୍ୟା କେତେ ଦିନ ଧରି ଚାଲିଛି ଏବଂ ଜନସାଧାରଣଙ୍କୁ କ'ଣ ଅସୁବିଧା ହେଉଛି?",
    askReference: "ବିଲ୍ ନମ୍ବର, ଉପଭୋକ୍ତା ନମ୍ବର କିମ୍ବା ପୂର୍ବ ଅଭିଯୋଗ ନମ୍ବର ଅଛି କି? ନଥିଲେ 'ନା' କୁହନ୍ତୁ।",
    askRtiRecord: "ସୂଚନା ଅଧିକାର ଆଇନ ଅଧୀନରେ କେଉଁ ବିଭାଗ କିମ୍ବା କେଉଁ ସମୟର ତଥ୍ୟ ଦରକାର?",
    askEscalationInfo: "ପୂର୍ବ ଅଭିଯୋଗ କେବେ କରିଥିଲେ ଏବଂ ଏପର୍ଯ୍ୟନ୍ତ କ'ଣ ପଦକ୍ଷେପ ନିଆଯାଇଛି?",
    askRemedy: "ସମ୍ପୃକ୍ତ ବିଭାଗରୁ ଆପଣ ତୁରନ୍ତ କ'ଣ ସମାଧାନ ଚାହୁଁଛନ୍ତି?",
    askName: "ଧନ୍ୟବାଦ। ସରକାରୀ ପତ୍ର ପାଇଁ ଆପଣଙ୍କ ପୂରା ନାମ କୁହନ୍ତୁ।",
    askPhone: "ଶେଷରେ, ଆପଣଙ୍କ ଦଶ ଅଙ୍କ ବିଶିଷ୍ଟ ମୋବାଇଲ୍ ନମ୍ବର କୁହନ୍ତୁ।",
    askGpsPermission: "ଆପଣଙ୍କ ରାଜ୍ୟ, ଜିଲ୍ଲା ଓ ଅଞ୍ଚଳ ସ୍ୱୟଂଚାଳିତ ଭାବେ ପୂରଣ କରିବାକୁ ବର୍ତ୍ତମାନର ସ୍ଥାନ ଦେଖିପାରିବି କି?",
    askManualStateDistrict: "ଠିକ୍ ଅଛି, କେଉଁ ରାଜ୍ୟ ଏବଂ ଜିଲ୍ଲା କୁହନ୍ତୁ।",
    confirmGps: (s) => `ଆପଣଙ୍କ ସ୍ଥାନ ${s} ଭାବେ ଚିହ୍ନଟ ହୋଇଛି। ଏହା ଠିକ୍ କି?`,
    gpsDeniedFallback: "ଅସୁବିଧା ନାହିଁ। ଆପଣଙ୍କ ରାଜ୍ୟ, ଜିଲ୍ଲା ଓ ଅଞ୍ଚଳ କୁହନ୍ତୁ।",
    askProblem: "ଦୟାକରି ଆପଣଙ୍କ ସମସ୍ୟା ବିସ୍ତୃତ ଭାବେ କୁହନ୍ତୁ।",
    draftReady: (portal, extra) =>
      `ଆପଣଙ୍କ ସରକାରୀ ଅଭିଯୋଗ ପତ୍ର ପ୍ରସ୍ତୁତ ହୋଇ ${portal} ସହ ଯୋଡ଼ାଯାଇଛି।${extra} ଆପଣ ସିଧାସଳଖ କାର୍ଯ୍ୟାଳୟକୁ ଯିବାକୁ ଚାହୁଁଛନ୍ତି କି ଏବଂ ନିକଟସ୍ଥ କାର୍ଯ୍ୟାଳୟର ଠିକଣା ଜାଣିବାକୁ ଚାହୁଁଛନ୍ତି କି?`,
    gmailPrompt: "ଇମେଲ୍ ପ୍ରସ୍ତୁତ ଅଛି। ଖୋଲିବାକୁ 'ହଁ' କୁହନ୍ତୁ।",
    gmailOpening: "ଆପଣଙ୍କ ପତ୍ର ସହ Gmail ଖୋଲୁଛି।",
    whatsappPrompt: "ହ୍ୱାଟସ୍ଆପ୍ ବାର୍ତ୍ତା ପ୍ରସ୍ତୁତ ଅଛି। ଖୋଲିବାକୁ 'ହଁ' କୁହନ୍ତୁ।",
    whatsappOpening: "ଆପଣଙ୍କ ଅଭିଯୋଗ ସହ WhatsApp ଖୋଲୁଛି।",
    pdfDownloading: "ଆପଣଙ୍କ ପତ୍ର PDF ଭାବେ ଡାଉନଲୋଡ୍ ହେଉଛି।",
    printOpening: "ପ୍ରିଣ୍ଟ ପୃଷ୍ଠା ଖୋଲୁଛି।",
    savedTracker: "ଆପଣଙ୍କ ଅଭିଯୋଗ ଟ୍ରାକରରେ ସେଭ୍ ହେଲା।",
    farewell: "ମକ୍କଲ ଭଏସ୍ ବ୍ୟବହାର କରିଥିବାରୁ ଧନ୍ୟବାଦ। ନମସ୍କାର!",
    nearestOffice: (name, dist, addr) => `ନିକଟସ୍ଥ କାର୍ଯ୍ୟାଳୟ: ${name}${dist}, ଠିକଣା: ${addr}।`,
  },
  Assamese: {
    askLocation: "এই সমস্যাটো কোন অঞ্চল, ৰাস্তা বা জিলাত হৈছে অনুগ্ৰহ কৰি কওক?",
    askStreet: "বিষয়াসকলে সঠিক ঠাই চিনি পাবলৈ ৰাস্তাৰ নাম, ৱাৰ্ড বা ওচৰৰ চিনাকি স্থান কওক।",
    askDuration: "এই সমস্যাটো কিমান দিন ধৰি চলি আছে আৰু ৰাইজৰ কি অসুবিধা হৈছে?",
    askReference: "কোনো বিল নম্বৰ, গ্ৰাহক নম্বৰ বা পূৰ্বৰ অভিযোগ নম্বৰ আছে নেকি? নাথাকিলে 'নাই' কওক।",
    askRtiRecord: "তথ্য জনাৰ অধিকাৰ আইনৰ অধীনত কোন বিভাগৰ বা কোন সময়ৰ তথ্য বিচাৰে?",
    askEscalationInfo: "পূৰ্বৰ অভিযোগ কেতিয়া দিছিল আৰু এতিয়ালৈকে কি ব্যৱস্থা লোৱা হ'ল?",
    askRemedy: "বিভাগৰ পৰা তৎক্ষণাৎ কি ব্যৱস্থা গ্ৰহণ কৰাটো বিচাৰে?",
    askName: "ধন্যবাদ। চৰকাৰী পত্ৰৰ বাবে আপোনাৰ সম্পূৰ্ণ নাম কওক।",
    askPhone: "শেষত, আপোনাৰ দহ অংকৰ মোবাইল নম্বৰটো কওক।",
    askGpsPermission: "আপোনাৰ ৰাজ্য, জিলা আৰু অঞ্চল স্বয়ংক্ৰিয়ভাৱে পূৰণ কৰিবলৈ বৰ্তমানৰ অৱস্থান চাব পাৰোঁ নেকি?",
    askManualStateDistrict: "ঠিক আছে, কোন ৰাজ্য আৰু জিলাত এই সমস্যা হৈছে কওক।",
    confirmGps: (s) => `আপোনাৰ অৱস্থান ${s} পোৱা গৈছে। এইটো শুদ্ধনে?`,
    gpsDeniedFallback: "একো কথা নাই। আপোনাৰ ৰাজ্য, জিলা আৰু অঞ্চল কওক।",
    askProblem: "অনুগ্ৰহ কৰি আপোনাৰ সমস্যাটো স্পষ্টকৈ কওক।",
    draftReady: (portal, extra) =>
      `আপোনাৰ চৰকাৰী অভিযোগ পত্ৰ প্ৰস্তুত হৈছে আৰু ${portal}-ৰ সৈতে সংযুক্ত হৈছে।${extra} আপুনি পোনপটীয়াকৈ কাৰ্যালয়লৈ যাব বিচাৰে নেকি আৰু ওচৰৰ কাৰ্যালয়ৰ ঠিকনা জানিব বিচাৰে নেকি?`,
    gmailPrompt: "ইমেইল খচৰা প্ৰস্তুত। খুলিবলৈ 'হয়' কওক।",
    gmailOpening: "আপোনাৰ পত্ৰৰ সৈতে Gmail খোলা হৈছে।",
    whatsappPrompt: "হোৱাটছএপ বাৰ্তা প্ৰস্তুত। খুলিবলৈ 'হয়' কওক।",
    whatsappOpening: "আপোনাৰ অভিযোগৰ সৈতে WhatsApp খোলা হৈছে।",
    pdfDownloading: "আপোনাৰ পত্ৰ PDF হিচাপে ডাউনলোড হৈ আছে।",
    printOpening: "প্ৰিণ্ট ভিউ খোলা হৈছে।",
    savedTracker: "অভিযোগটো ট্ৰেকাৰত সংৰক্ষণ কৰা হ'ল।",
    farewell: "মক্কল ভইচ ব্যৱহাৰ কৰাৰ বাবে ধন্যবাদ। নমস্কাৰ!",
    nearestOffice: (name, dist, addr) => `ওচৰৰ কাৰ্যালয়: ${name}${dist}, ঠিকনা: ${addr}।`,
  },
  Urdu: {
    askLocation: "براہِ کرم بتائیں یہ مسئلہ کس علاقے، گلی یا ضلع میں پیش آ رہا ہے؟",
    askStreet: "افسران کی آسانی کے لیے گلی کا نام، وارڈ یا قریبی مشہور جگہ بتائیں۔",
    askDuration: "یہ مسئلہ کتنے دنوں سے ہے اور اس سے عوام کو کیا پریشانی ہو رہی ہے؟",
    askReference: "کیا آپ کے پاس کوئی بل نمبر، صارف نمبر یا پرانا شکایت نمبر ہے؟ اگر نہیں تو 'نہیں' کہیں۔",
    askRtiRecord: "حقِ معلومات (RTI) کے تحت آپ کو کس محکمے یا کس مدت کے ریکارڈ کی تفصیل چاہیے؟",
    askEscalationInfo: "آپ نے پہلی شکایت کب درج کرائی تھی اور اب تک کیا کارروائی ہوئی؟",
    askRemedy: "متعلقہ محکمے سے آپ فوری طور پر کیا کارروائی چاہتے ہیں؟",
    askName: "شکریہ۔ سرکاری درخواست کے لیے براہِ کرم اپنا پورا نام بتائیں۔",
    askPhone: "آخر میں، براہِ کرم اپنا دس ہندسوں کا موبائل نمبر بتائیں۔",
    askGpsPermission: "کیا میں آپ کی ریاست، ضلع اور علاقہ خودکار طریقے سے بھرنے کے لیے آپ کا موجودہ مقام دیکھ سکتا ہوں؟",
    askManualStateDistrict: "ٹھیک ہے، یہ کس ریاست اور ضلع میں ہے؟",
    confirmGps: (s) => `آپ کا موجودہ مقام ${s} ملا ہے۔ کیا یہ درست ہے؟`,
    gpsDeniedFallback: "کوئی بات نہیں۔ براہِ کرم اپنی ریاست، ضلع اور علاقہ بتائیں۔",
    askProblem: "براہِ کرم اپنا مسئلہ تفصیل سے بیان فرمائیں۔",
    draftReady: (portal, extra) =>
      `آپ کی سرکاری شکایت تیار ہے اور ${portal} پورٹل سے منسلک ہو چکی ہے۔${extra} کیا آپ براہِ راست سرکاری دفتر جانا چاہتے ہیں اور قریبی دفتر کا پتہ جاننا چاہتے ہیں، یا میں Gmail کھولوں؟`,
    gmailPrompt: "ای میل مسودہ تیار ہے۔ کھولنے کے لیے براہِ کرم 'ہاں' کہیں۔",
    gmailOpening: "آپ کے خط کے ساتھ Gmail کھولا جا رہا ہے۔",
    whatsappPrompt: "واٹس ایپ پیغام تیار ہے۔ کھولنے کے لیے 'ہاں' کہیں۔",
    whatsappOpening: "آپ کی شکایت کے ساتھ WhatsApp کھولا جا رہا ہے۔",
    pdfDownloading: "آپ کا خط PDF کے طور پر ڈاؤن لوڈ ہو رہا ہے۔",
    printOpening: "پرنٹ ویو کھولا جا رہا ہے۔",
    savedTracker: "آپ کی شکایت ٹریکر میں محفوظ کر لی گئی ہے۔",
    farewell: "مکل وائس استعمال کرنے کا شکریہ۔ آداب!",
    nearestOffice: (name, dist, addr) => `قریبی دفتر: ${name}${dist}، پتہ: ${addr}۔`,
  },
};

function getPack(lang: string): LocalizedPromptPack {
  return PACKS[lang] ?? PACK_EN;
}

export function demoFollowupQuestion(params: {
  complaint: string;
  language: string;
  state: string;
  district: string;
  town: string;
  street?: string;
  pincode?: string;
  referenceNumber?: string;
  previousTicketId?: string;
  mode?: SubmissionMode;
  answersCount: number;
  askedQuestions: string[];
}): { complete: boolean; question: string; reason: string } {
  const pack = getPack(params.language);

  if (params.answersCount >= 3) {
    return {
      complete: true,
      question: "",
      reason: "Key factual details collected to prepare your formal complaint draft.",
    };
  }

  const alreadyAsked = (needle: string) =>
    params.askedQuestions.some((q) => q.toLowerCase().includes(needle.toLowerCase()));

  const missingStreet = !params.town.trim() && !(params.street ?? "").trim();
  const missingFullLoc = !params.state.trim() && !params.district.trim() && missingStreet;

  if (missingFullLoc && !alreadyAsked(pack.askLocation.slice(0, 12))) {
    return {
      complete: false,
      question: pack.askLocation,
      reason: "Location helps route to the exact municipal or state department.",
    };
  }

  if (missingStreet && !alreadyAsked(pack.askStreet.slice(0, 12))) {
    return {
      complete: false,
      question: pack.askStreet,
      reason: "Exact street or ward landmark ensures field teams inspect the right spot.",
    };
  }

  if (params.mode === "rti" && !alreadyAsked(pack.askRtiRecord.slice(0, 12))) {
    return {
      complete: false,
      question: pack.askRtiRecord,
      reason: "Section 6(1) RTI requests require naming the specific record or period.",
    };
  }

  if (
    params.mode === "escalation" &&
    !(params.previousTicketId ?? "").trim() &&
    !alreadyAsked(pack.askEscalationInfo.slice(0, 12))
  ) {
    return {
      complete: false,
      question: pack.askEscalationInfo,
      reason: "Previous filing timeline strengthens an appellate escalation notice.",
    };
  }

  const hasDurationInText = /\b(\d+\s*(day|days|week|weeks|month|months|year|hr|hour)|नाट|நாள்|வாரம்|महीने|दिनों)\b/i.test(
    params.complaint,
  );
  if (!hasDurationInText && !alreadyAsked(pack.askDuration.slice(0, 12))) {
    return {
      complete: false,
      question: pack.askDuration,
      reason: "Duration and public impact strengthen your official complaint.",
    };
  }

  const needsRefPrompt =
    !(params.referenceNumber ?? "").trim() &&
    /(bill|consumer|order|refund|pnr|train|bank|upi|atm|ration|pension|eb|electricity|পেনশন|ரேஷன்|பில்|बिल|बैंक)/i.test(
      params.complaint,
    );
  if (needsRefPrompt && !alreadyAsked(pack.askReference.slice(0, 12))) {
    return {
      complete: false,
      question: pack.askReference,
      reason: "Consumer, bill, or order ID speeds up verification.",
    };
  }

  if (params.answersCount === 0 && params.complaint.trim().length < 60 && !alreadyAsked(pack.askRemedy.slice(0, 12))) {
    return {
      complete: false,
      question: pack.askRemedy,
      reason: "Clear expected action helps officers resolve your request faster.",
    };
  }

  return {
    complete: true,
    question: "",
    reason: "Sufficient details are ready for drafting.",
  };
}

function inferSpecificCivicDetail(params: {
  complaint: string;
  category: ComplaintCategory;
  state: string;
  district: string;
  town: string;
  defaultAuthority: string;
}): {
  topicTitle: string;
  recipientOfficer: string;
  remedyClause: string;
  checklist: DocumentChecklistItem[];
} {
  const lower = params.complaint.toLowerCase();
  const area = params.town || params.district || "our locality";
  const isChennai = /chennai/i.test(params.district) || /chennai/i.test(params.town);
  const isTN = params.state === "Tamil Nadu";

  if (/(drain|drainage|sewage|sewer|gutter|manhole|கழிவுநீர்|சாக்கடை|नाली|गटर|ಡ್ರೈನೇಜ್|డ్రైనేజీ)/.test(lower)) {
    return {
      topicTitle: `Blocked Drainage / Sewage Overflow at ${area}`,
      recipientOfficer: isChennai
        ? `The Area Engineer / Executive Engineer,\nChennai Metropolitan Water Supply and Sewerage Board (CMWSSB), ${area}`
        : `The Municipal Commissioner / Health & Sanitation Engineer,\n${params.district || area} Municipal Office`,
      remedyClause:
        "This overflowing drainage is causing foul odour, unsanitary conditions, and mosquito-breeding health hazards for nearby households. I kindly request immediate field inspection, desilting and repair of the blocked drain line, and anti-larval disinfection at the earliest.",
      checklist: [
        { id: "doc-drain-photo", title: "Clear Photo of Overflowing Drain", detail: "Shows exact spot & severity for sanitation engineers.", mandatory: false },
        { id: "doc-drain-loc", title: "Landmark / Street Name", detail: "Helps maintenance crew locate the manhole quickly.", mandatory: true },
      ],
    };
  }

  if (/(water supply|drinking water|pipe leak|water leak|borewell|குடிநீர்|தண்ணீர்|पानी|जल|నీరు|നീര്)/.test(lower)) {
    return {
      topicTitle: `Irregular Water Supply / Pipeline Issue at ${area}`,
      recipientOfficer: isChennai
        ? `The Area Engineer,\nChennai Metropolitan Water Supply and Sewerage Board (CMWSSB), ${area}`
        : `The Executive Engineer (Water Supply),\n${params.district || area} Municipal / Water Board`,
      remedyClause:
        "Residents are facing acute hardship due to disrupted or contaminated water supply. I kindly request urgent pipeline inspection, repair of any leakage or contamination, and restoration of clean drinking water supply.",
      checklist: [
        { id: "doc-water-photo", title: "Photo / Video of Pipe Leak or Tap", detail: "Helpful proof of disrupted or muddy water supply.", mandatory: false },
        { id: "doc-water-bill", title: "Water Tax / Metro Water Connection No.", detail: "Speeds up account & street verification.", mandatory: false },
      ],
    };
  }

  if (/(electric|power|eb|current|voltage|transformer|wire|pole|tangedco|மின்|கரண்ட்|बिजली|కరెంట్|ವಿದ್ಯುತ್)/.test(lower)) {
    return {
      topicTitle: `Electricity Supply / Hazardous Pole or Line Fault at ${area}`,
      recipientOfficer: isTN
        ? `The Assistant Engineer (O&M),\nTANGEDCO (Tamil Nadu Electricity Board), ${area} Section`
        : `The Assistant Engineer (Distribution),\nState Electricity Board, ${area} Sub-Division`,
      remedyClause:
        "This electrical fault poses a serious safety risk and disrupts essential daily power supply. I kindly request immediate field inspection, safety isolation/repair of lines or transformer equipment, and restoration of stable electricity.",
      checklist: [
        { id: "doc-eb-num", title: "Consumer / Service Connection Number", detail: "Required for billing or supply restoration complaints.", mandatory: true },
        { id: "doc-eb-photo", title: "Safe Distance Photo of Pole / Meter / Bill", detail: "Never approach fallen live wires closely.", mandatory: false },
      ],
    };
  }

  if (/(pothole|road|footpath|bridge|speed breaker|சாலை|குழி|सड़क|गड्ढा|రోడ్డు|ರಸ್ತೆ)/.test(lower)) {
    return {
      topicTitle: `Damaged Road / Pothole Safety Hazard at ${area}`,
      recipientOfficer: isChennai
        ? `The Zonal Executive Engineer (Roads),\nGreater Chennai Corporation, ${area}`
        : `The Municipal Commissioner / Divisional Engineer (Highways),\n${params.district || area}`,
      remedyClause:
        "The damaged road surface poses a serious accident risk to commuters, two-wheelers, and pedestrians. I kindly request urgent site inspection and resurfacing/repair of the affected stretch.",
      checklist: [
        { id: "doc-road-photo", title: "Daylight Photo of Road Damage", detail: "Shows width/depth of pothole and nearby shop/landmark.", mandatory: false },
      ],
    };
  }

  if (/(streetlight|street light|lamp|dark|தெருவிளக்கு|स्ट्रीट लाइट)/.test(lower)) {
    return {
      topicTitle: `Non-Functional Streetlights at ${area}`,
      recipientOfficer: `The Executive Engineer (Electrical),\n${params.district || area} Municipal Corporation / Town Panchayat`,
      remedyClause:
        "The unlit street creates serious night-time safety concerns for pedestrians, elderly citizens, and women. I kindly request urgent repair or replacement of the faulty streetlights.",
      checklist: [
        { id: "doc-pole-no", title: "Pole Number / Nearby House Number", detail: "Helps electrical team replace the exact LED fitting.", mandatory: false },
      ],
    };
  }

  if (/(garbage|waste|dustbin|trash|sanitation|குப்பை|कचरा|చెత్త|ಕಸ)/.test(lower)) {
    return {
      topicTitle: `Uncollected Garbage & Sanitation Hazard at ${area}`,
      recipientOfficer: `The Sanitary Inspector / Health Officer,\n${params.district || area} Municipal Corporation`,
      remedyClause:
        "The accumulated waste is creating foul odour and public health risks. I kindly request immediate clearance of the garbage dump and resumption of regular daily waste collection.",
      checklist: [
        { id: "doc-waste-photo", title: "Timestamped Photo of Garbage Pile", detail: "Helps municipal sanitary inspector dispatch a vehicle.", mandatory: false },
      ],
    };
  }

  if (/(cyber|scam|fraud|upi|otp|bank|atm|credit card|loan|சைபர்|धोखाधड़ी|बैंक)/.test(lower)) {
    return {
      topicTitle: `Urgent Financial / Cyber Fraud Grievance`,
      recipientOfficer: /bank|upi|atm|loan|credit card|बैंक/.test(lower)
        ? `The Nodal Grievance Officer / Banking Ombudsman,\nReserve Bank of India (CMS)`
        : `The Inspector of Police,\nCyber Crime Police Station, ${params.district || params.state || "District HQ"}`,
      remedyClause:
        "I kindly request immediate registration of this grievance, transaction freeze/reversal inquiry where applicable, and written confirmation of action taken.",
      checklist: [
        { id: "doc-txn-utr", title: "UTR / Transaction ID & Bank Statement", detail: "Crucial for freezing disputed funds (Call 1930 immediately for cyber fraud).", mandatory: true },
        { id: "doc-txn-shot", title: "SMS Alert / Payment Screenshot", detail: "Shows date, time, and amount debited.", mandatory: true },
      ],
    };
  }

  if (/(refund|overcharge|defective|ecommerce|order|warranty|consumer|bill|நுகர்வோர்|उपभोक्ता|रिफंड)/.test(lower)) {
    return {
      topicTitle: `Consumer Grievance: Billing / Refund / Service Deficiency`,
      recipientOfficer: `The Grievance Redressal Officer / Consumer Helpline Authority,\n${params.defaultAuthority}`,
      remedyClause:
        "I kindly request immediate resolution of this service/billing discrepancy, full refund or correction within 15 days, and a written acknowledgement reference.",
      checklist: [
        { id: "doc-con-inv", title: "Tax Invoice / Order Receipt", detail: "Proof of payment and seller/provider name.", mandatory: true },
        { id: "doc-con-chat", title: "Company Ticket / Email Screenshot", detail: "Shows prior attempt to resolve with customer support.", mandatory: false },
      ],
    };
  }

  if (/(college|university|school|education|teaching|faculty|lecturer|professor|syllabus|exam|hostel|tuition|scholarship|aicte|ugc|கல்லூரி|பள்ளி|கல்வி|ஆசிரியர்|कॉलेज|विश्वविद्यालय|स्कूल|शिक्षा)/.test(lower)) {
    return {
      topicTitle: `Academic & Educational Quality Grievance Regarding Institution in ${area}`,
      recipientOfficer: `The Regional Joint Director of Collegiate Education / Higher Education Grievance Cell,\nUGC / AICTE / State Higher Education Department, ${params.district || params.state || area}`,
      remedyClause:
        "Students are facing severe academic hardship due to inadequate teaching and lack of proper educational facilities. I kindly request an urgent departmental inspection of academic standards, faculty availability, and immediate corrective action.",
      checklist: [
        { id: "doc-edu-id", title: "College / Student ID or Admission Receipt", detail: "Verifies enrollment at the concerned institution.", mandatory: true },
        { id: "doc-edu-proof", title: "Timetable / Fee Receipt / Written Notice (if any)", detail: "Supports academic deficiency or fee grievance review.", mandatory: false },
      ],
    };
  }

  if (/(ration|pension|aadhaar|certificate|patta|revenue|taluk|ரேஷன்|राशन|पेंशन)/.test(lower) || params.category === "Government Services") {
    return {
      topicTitle: `Pending Citizen Public Service / Document Request at ${area}`,
      recipientOfficer: `The Tahsildar / Taluk Supply Officer / Grievance Officer,\n${params.district || area} Taluk Office`,
      remedyClause:
        "I kindly request verification of my pending application/records and time-bound completion of the service with a tracking acknowledgement.",
      checklist: [
        { id: "doc-gov-ack", title: "Application / Acknowledgement Slip", detail: "Shows submission date and reference number.", mandatory: true },
      ],
    };
  }

  return {
    topicTitle: `${params.category} Grievance Regarding ${area}`,
    recipientOfficer: `The Concerned Grievance Redressal Officer,\n${params.defaultAuthority}`,
    remedyClause:
      "This issue is causing significant hardship and inconvenience to residents in the area. I kindly request the concerned department to inspect the site, take necessary corrective action at the earliest, and issue a grievance tracking reference.",
    checklist: [],
  };
}

const LOCALIZED_LETTER_HEADERS: Record<
  string,
  {
    date: string;
    to: string;
    subject: string;
    salutation: string;
    signoff: string;
    locationLabel: string;
    gpsLabel: string;
    refLabel: string;
    detailsLabel: string;
    noteTip: string;
  }
> = {
  English: {
    date: "Date",
    to: "To",
    subject: "Subject",
    salutation: "Respected Sir / Madam,",
    signoff: "Yours faithfully,",
    locationLabel: "Location",
    gpsLabel: "Verified GPS Coordinates",
    refLabel: "Reference / Consumer / Bill No.",
    detailsLabel: "Additional Details",
    noteTip: "You can submit this formal draft directly on the official portal and save your tracking ID.",
  },
  Tamil: {
    date: "தேதி",
    to: "பெறுநர்",
    subject: "பொருள்",
    salutation: "மதிப்பிற்குரிய ஐயா / அம்மா அவர்களுக்கு,",
    signoff: "இப்படிக்கு தங்கள் உண்மையுள்ள,",
    locationLabel: "இடம்",
    gpsLabel: "சரிபார்க்கப்பட்ட GPS ஆயத்தொலைவுகள்",
    refLabel: "குறிப்பு / நுகர்வோர் / பில் எண்",
    detailsLabel: "கூடுதல் விவரங்கள்",
    noteTip: "இந்தக் கடிதத்தை நீங்கள் தேர்ந்தெடுத்த மொழியில் பதிவிறக்கலாம் அல்லது ஆங்கிலத்தில் மாற்றலாம்.",
  },
  Hindi: {
    date: "दिनांक",
    to: "सेवा में",
    subject: "विषय",
    salutation: "महोदय / महोदया,",
    signoff: "भवदीय,",
    locationLabel: "स्थान",
    gpsLabel: "सत्यापित GPS निर्देशांक",
    refLabel: "संदर्भ / उपभोक्ता / बिल संख्या",
    detailsLabel: "अतिरिक्त विवरण",
    noteTip: "आप इस पत्र को डाउनलोड कर सकते हैं या सभी पोर्टल पर आसान अपलोड के लिए अंग्रेज़ी में बदल सकते हैं।",
  },
};

export function demoGenerateComplaintDraft(params: {
  mode: SubmissionMode;
  previousTicketId?: string;
  complaint: string;
  category: ComplaintCategory;
  state: string;
  district: string;
  town: string;
  street: string;
  pincode: string;
  gpsLat?: number;
  gpsLng?: number;
  referenceNumber: string;
  answers: Array<{ question: string; answer: string }>;
  draftLanguage: string;
  uiLanguage: string;
}) {
  const portals = selectFallbackPortalIds(
    params.category,
    params.state,
    params.district,
    params.complaint,
  );
  const primaryPortalId =
    params.mode === "rti"
      ? "rti_online"
      : portals.primaryId;
  const secondaryPortalId =
    params.mode === "rti"
      ? "cpgrams"
      : portals.secondaryId !== primaryPortalId
        ? portals.secondaryId
        : "cpgrams";

  const portal = VERIFIED_PORTALS[primaryPortalId] ?? VERIFIED_PORTALS.cpgrams;
  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const locParts = [params.street, params.town, params.district, params.state, params.pincode]
    .map((s) => s.trim())
    .filter(Boolean);
  const fullLocation = locParts.length > 0 ? locParts.join(", ") : "Concerned Locality / Ward";

  const hdr = LOCALIZED_LETTER_HEADERS[params.draftLanguage] ?? LOCALIZED_LETTER_HEADERS.English;

  const extraDetails =
    params.answers.length > 0
      ? `\n\n${hdr.detailsLabel}:\n` +
        params.answers.map((a) => `- ${a.answer}`).join("\n")
      : "";

  const gpsLine =
    typeof params.gpsLat === "number" && typeof params.gpsLng === "number"
      ? `\n${hdr.gpsLabel}: ${params.gpsLat.toFixed(5)}, ${params.gpsLng.toFixed(5)}`
      : "";

  const refLine = params.referenceNumber
    ? `\n${hdr.refLabel}: ${params.referenceNumber}`
    : "";

  const specific = inferSpecificCivicDetail({
    complaint: params.complaint,
    category: params.category,
    state: params.state,
    district: params.district,
    town: params.town,
    defaultAuthority: portal.authorityScope || "The Concerned Grievance Redressal Officer",
  });

  let subject = specific.topicTitle;
  const authority = specific.recipientOfficer.replace(/\n/g, ", ");
  let resolvedAuthority = authority;
  let draft = "";

  if (params.mode === "rti") {
    subject = `Application under Section 6(1) of the RTI Act, 2005 — ${specific.topicTitle}`;
    resolvedAuthority = `Public Information Officer (PIO), ${authority}`;
    draft = `${hdr.date}: ${today}

${hdr.to}:
The Public Information Officer (PIO),
${specific.recipientOfficer}
${params.district ? `${params.district}, ` : ""}${params.state || "India"}

${hdr.subject}: ${subject}

${hdr.salutation}

Under Section 6(1) of the Right to Information Act, 2005, I respectfully request the following official information regarding: ${params.complaint.trim()}

${hdr.locationLabel}: ${fullLocation}${gpsLine}${refLine}${extraDetails}

Information Requested:
1. Kindly provide the current action-taken status, inspection records, file/work order details, and the name and designation of the officer responsible for resolving this matter.
2. Kindly provide the expected timeline for completion or redressal as per departmental norms.

I am ready to pay any prescribed RTI fee if applicable. Kindly send the reply within the statutory period of 30 days.

${hdr.signoff}
[COMPLAINANT_NAME]
Contact: [CONTACT_DETAILS]`;
  } else if (params.mode === "escalation") {
    subject = `Reminder & Escalation Notice (${params.previousTicketId || "Pending Grievance"}) — ${specific.topicTitle}`;
    resolvedAuthority = `Senior Appellate Authority / District Collector, ${params.district || params.state || portal.authorityScope}`;
    draft = `${hdr.date}: ${today}

${hdr.to}:
The Senior Appellate Authority / District Collector,
${specific.recipientOfficer}
${params.district ? `${params.district}, ` : ""}${params.state || "India"}

${hdr.subject}: ${subject}

${hdr.salutation}

I am writing to escalate an unresolved grievance${params.previousTicketId ? ` (Previous Ticket/Reference ID: ${params.previousTicketId})` : ""} concerning the following issue at ${fullLocation}:

${params.complaint.trim()}${gpsLine}${refLine}${extraDetails}

Despite earlier submission, this matter remains unresolved. ${specific.remedyClause}

${hdr.signoff}
[COMPLAINANT_NAME]
Contact: [CONTACT_DETAILS]`;
  } else {
    draft = `${hdr.date}: ${today}

${hdr.to}:
${specific.recipientOfficer}
${params.district ? `${params.district}, ` : ""}${params.state || "India"}

${hdr.subject}: ${subject}

${hdr.salutation}

I wish to bring the following urgent matter to your kind attention for immediate redressal:

${hdr.locationLabel}: ${fullLocation}${gpsLine}${refLine}

Details of Grievance:
${params.complaint.trim()}${extraDetails}

${specific.remedyClause}

${hdr.signoff}
[COMPLAINANT_NAME]
Contact: [CONTACT_DETAILS]`;
  }

  return {
    subject,
    draft,
    suggestedAuthority: resolvedAuthority,
    summaryPoints: [
      `Issue: ${params.complaint.trim().slice(0, 120)}${params.complaint.length > 120 ? "..." : ""}`,
      `Location: ${fullLocation}`,
      `Matched Official Portal: ${portal.name}`,
    ],
    draftLanguage: params.draftLanguage || "English",
    primaryPortalId,
    secondaryPortalId,
    whyThisPortal: `${portal.name} is the official verified portal handling ${params.category.toLowerCase()} for this region.`,
    portalLanguageTip: hdr.noteTip,
    filingSteps: [
      `Open ${portal.name} (${portal.url}) or use pre-filled Gmail / Official WhatsApp if available.`,
      "Paste or upload your MakkalVoice draft and attach any photo/bill proof.",
      "Submit the form directly on the official portal and note down the acknowledgement number.",
      "Save the official tracking number in MakkalVoice's My Saved Complaints tracker.",
    ],
    requiredDocuments: specific.checklist,
    englishButtonGuide: [],
  };
}

export function demoGenerateEscalationDraft(params: {
  subject: string;
  originalDraft: string;
  category: ComplaintCategory;
  state: string;
  district: string;
  portalName: string;
  trackingId: string;
  filedDate: string;
  draftLanguage: string;
}) {
  const fallback = selectFallbackPortalIds(
    params.category,
    params.state,
    params.district,
    `${params.subject} ${params.originalDraft}`,
  );
  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const subject = `Escalation & Reminder: ${params.subject || "Pending Citizen Grievance"}`;
  const draft = `Date: ${today}

To,
The Senior Appellate Grievance Officer / District Collector,
${[params.district, params.state].filter(Boolean).join(", ") || "Concerned Jurisdiction"}

Subject: ${subject}

Respected Sir / Madam,

With reference to my earlier complaint filed on ${params.filedDate || "an earlier date"} via ${params.portalName || "the official grievance portal"} (Tracking ID: ${params.trackingId || "[OFFICIAL_TRACKING_ID]"}), I respectfully submit this follow-up escalation as the grievance remains unresolved.

Original Complaint Summary:
${params.originalDraft.slice(0, 700)}

I kindly request urgent review and time-bound resolution by the higher authority.

Yours faithfully,
[COMPLAINANT_NAME]
Contact: [CONTACT_DETAILS]`;

  return {
    subject,
    draft,
    suggestedAuthority: "Senior Appellate Grievance Officer / District Collector",
    summaryPoints: [
      `Follow-up for Tracking ID: ${params.trackingId || "Pending ID"}`,
      `Originally submitted via: ${params.portalName || "Official Portal"}`,
      "Requests priority intervention from senior appellate authority.",
    ],
    draftLanguage: params.draftLanguage || "English",
    primaryPortalId: "cpgrams",
    secondaryPortalId: fallback.primaryId !== "cpgrams" ? fallback.primaryId : "rti_online",
    whyThisPortal: "CPGRAMS enables formal escalation to central/state nodal officers when initial complaints remain unresolved.",
    portalLanguageTip: "Include your previous acknowledgement number when submitting.",
    filingSteps: [],
    requiredDocuments: [],
    englishButtonGuide: [],
  };
}

export function demoPortalAssistantReply(params: {
  message: string;
  uiLanguage?: string;
  portalName?: string;
  portalUrl?: string;
  portalHelpline?: string;
  suggestedAuthority?: string;
  documentTitles?: string[];
}): string {
  const portal = params.portalName || "the matched official portal";
  const url = params.portalUrl ? ` (${params.portalUrl})` : "";
  const helpline = params.portalHelpline ? ` Helpline: ${params.portalHelpline}.` : "";
  const docs =
    params.documentTitles && params.documentTitles.length > 0
      ? ` Keep ready: ${params.documentTitles.slice(0, 3).join(", ")}.`
      : "";

  if (params.uiLanguage === "Tamil") {
    return [
      `${portal}${url} இணையதளத்தில் புகார் சமர்ப்பிக்க எளிய படிகள்:`,
      `1. உங்கள் MakkalVoice கடிதத்தை நகலெடுக்கவும் அல்லது PDF ஆகப் பதிவிறக்கவும்.${docs}`,
      `2. "அதிகாரப்பூர்வ இணையதளம்" (அல்லது மின்னஞ்சல் / வாட்ஸ்அப்) பொத்தானைத் தட்டி படிவத்தைச் சமர்ப்பிக்கவும்.`,
      `3. கிடைக்கும் ஒப்புகை/கண்காணிப்பு எண்ணை "எனது சேமித்த புகார்கள்" பகுதியில் சேமிக்கவும்.${helpline}`,
    ].join("\n");
  }

  if (params.uiLanguage === "Hindi") {
    return [
      `${portal}${url} पर शिकायत दर्ज करने के आसान चरण:`,
      `1. अपना MakkalVoice ड्राफ्ट कॉपी करें या PDF के रूप में डाउनलोड करें।${docs}`,
      `2. "आधिकारिक पोर्टल खोलें" (या Gmail / आधिकारिक WhatsApp) पर क्लिक कर विवरण जमा करें।`,
      `3. प्राप्त रसीद/ट्रैकिंग नंबर को "मेरी सहेजी गई शिकायतें" ट्रैकर में सुरक्षित रखें।${helpline}`,
    ].join("\n");
  }

  return [
    `To submit your complaint on ${portal}${url}:`,
    `1. Copy or download your MakkalVoice draft (PDF/TXT) and verify your location details.`,
    `2. Click "Open Official Portal" (or use pre-filled Gmail / Official WhatsApp if available) and paste your draft.${docs}`,
    `3. Save the generated grievance/tracking number in MakkalVoice's "My Saved Complaints" tracker so you can follow up or escalate later.${helpline}`,
  ].join("\n");
}

function getTraditionalGreeting(hintLanguage: string): string {
  switch (hintLanguage) {
    case "Tamil":
      return "வணக்கம்! நான் மக்கள் வாய்ஸ் (MakkalVoice). உங்கள் பிரச்சனையைப் பற்றித் தெளிவாகச் சொல்லுங்கள், நான் உதவுகிறேன்.";
    case "Hindi":
      return "नमस्ते! मैं मक्कल वॉइस (MakkalVoice) हूँ। कृपया अपनी समस्या बताएं, मैं आपकी मदद करूँगा।";
    case "Telugu":
      return "నమస్కారం! నేను మక్కల్ వాయిస్ (MakkalVoice). దయచేసి మీ సమస్యను చెప్పండి, నేను సహాయం చేస్తాను.";
    case "Kannada":
      return "ನಮಸ್ಕಾರ! ನಾನು ಮಕ್ಕಳ್ ವಾಯ್ಸ್ (MakkalVoice). ದಯವಿಟ್ಟು ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ಹೇಳಿ, ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ.";
    case "Malayalam":
      return "നമസ്കാരം! ഞാൻ മക്കൾ വോയ്‌സ് (MakkalVoice) ആണ്. ദയവായി നിങ്ങളുടെ പ്രശ്നം പറയൂ, ഞാൻ സഹായിക്കാം.";
    case "Bengali":
      return "নমস্কার! আমি মক্কাল ভয়েস (MakkalVoice)। দয়া করে আপনার সমস্যার কথা বলুন, আমি সাহায্য করব।";
    case "Marathi":
      return "नमस्कार! मी मक्कल व्हॉइस (MakkalVoice) आहे. कृपया तुमची समस्या सांगा, मी मदत करेन.";
    case "Gujarati":
      return "નમસ્તે! હું મક્કલ વોઇસ (MakkalVoice) છું. કૃપા કરીને તમારી સમસ્યા જણાવો, હું મદદ કરીશ.";
    case "Punjabi":
      return "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ! ਮੈਂ ਮੱਕਲ ਵਾਇਸ (MakkalVoice) ਹਾਂ। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੀ ਸਮੱਸਿਆ ਦੱਸੋ, ਮੈਂ ਮਦਦ ਕਰਾਂਗਾ।";
    case "Odia":
      return "ନମସ୍କାର! ମୁଁ ମକ୍କଲ ଭଏସ୍ (MakkalVoice)। ଦୟାକରି ଆପଣଙ୍କ ସମସ୍ୟା କୁହନ୍ତୁ, ମୁଁ ସାହାଯ୍ୟ କରିବି।";
    case "Assamese":
      return "নমস্কাৰ! মই মক্কল ভইচ (MakkalVoice)। অনুগ্ৰহ কৰি আপোনাৰ সমস্যাটো কওক, মই সহায় কৰিম।";
    case "Urdu":
      return "آداب! میں مکل وائس (MakkalVoice) ہوں۔ براہِ کرم اپنا مسئلہ بتائیں، میں آپ کی مدد کروں گا۔";
    default:
      return "Namaste! I am MakkalVoice. Please tell me your civic problem and area, and I will help you draft and file your complaint.";
  }
}

function detectScriptLanguage(text: string): string | null {
  if (/[\u0B80-\u0BFF]/.test(text)) return "Tamil";
  if (/[\u0C00-\u0C7F]/.test(text)) return "Telugu";
  if (/[\u0C80-\u0CFF]/.test(text)) return "Kannada";
  if (/[\u0D00-\u0D7F]/.test(text)) return "Malayalam";
  if (/[\u0980-\u09FF]/.test(text)) return "Bengali";
  if (/[\u0A80-\u0AFF]/.test(text)) return "Gujarati";
  if (/[\u0A00-\u0A7F]/.test(text)) return "Punjabi";
  if (/[\u0B00-\u0B7F]/.test(text)) return "Odia";
  if (/[\u0600-\u06FF]/.test(text)) return "Urdu";
  if (/[\u0900-\u097F]/.test(text)) return "Hindi";
  return null;
}

const LANGUAGE_NAME_TOKENS: Array<{ pattern: RegExp; lang: string }> = [
  { pattern: /\b(tamil|tamizh)\b|தமிழ்|தமிழில்/i, lang: "Tamil" },
  { pattern: /\b(hindi)\b|हिन्दी|हिंदी/i, lang: "Hindi" },
  { pattern: /\b(telugu)\b|తెలుగు/i, lang: "Telugu" },
  { pattern: /\b(kannada)\b|ಕನ್ನಡ/i, lang: "Kannada" },
  { pattern: /\b(malayalam)\b|മലയാളം/i, lang: "Malayalam" },
  { pattern: /\b(bengali|bangla)\b|বাংলা/i, lang: "Bengali" },
  { pattern: /\b(marathi)\b|मराठी/i, lang: "Marathi" },
  { pattern: /\b(gujarati)\b|ગુજરાતી/i, lang: "Gujarati" },
  { pattern: /\b(punjabi)\b|ਪੰਜਾਬੀ/i, lang: "Punjabi" },
  { pattern: /\b(odia|oriya)\b|ଓଡ଼ିଆ/i, lang: "Odia" },
  { pattern: /\b(assamese)\b|অসমীয়া/i, lang: "Assamese" },
  { pattern: /\b(urdu)\b|اردو/i, lang: "Urdu" },
];

function detectExplicitLanguageRequest(text: string): { lang: string; isPureCommand: boolean } | null {
  const trimmed = text.trim();
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;

  const englishSwitchMatch = trimmed.match(
    /^(?:please\s+)?(?:can you\s+|could you\s+)?(?:talk|speak|switch|change|reply|respond|continue)?\s*(?:in|to)?\s*english(?:\s+please)?[.!?]*$/i,
  );
  if (englishSwitchMatch) {
    return { lang: "English", isPureCommand: true };
  }

  for (const { pattern, lang } of LANGUAGE_NAME_TOKENS) {
    if (!pattern.test(trimmed)) continue;
    const isCommandPhrase =
      /\b(talk|speak|switch|change|reply|respond|continue|use|convert|prefer)\b|பேசு|பேசவும்|பேசலாம்|मातृभाषा|बोलिए|बोलो|बात|మాట్లాడు|ಮಾತನಾಡಿ|സംസാരിക്കൂ/i.test(
        trimmed,
      );
    const isPureCommand = isCommandPhrase || wordCount <= 4;
    if (isCommandPhrase || wordCount <= 5) {
      return { lang, isPureCommand };
    }
  }

  // Romanized Tamil / Hindi civic speech fallback when browser starts in en-IN
  if (/\b(vanakkam|saakkadai|saakadai|kuppai|thanni|theru|pesunga|tamizh)\b/i.test(trimmed)) {
    return { lang: "Tamil", isPureCommand: false };
  }
  if (/\b(namaskar|bijli|naali|kachra|paani|sadak|mohalla|boliye)\b/i.test(trimmed)) {
    return { lang: "Hindi", isPureCommand: false };
  }

  return null;
}

function extractIndianPhone(text: string): string | null {
  const digits = text.replace(/\D/g, "");
  const tenMatch = digits.match(/(?:91|0)?([6-9]\d{9})/);
  return tenMatch ? tenMatch[1] : null;
}

export function attachDemoLiveVoiceSession(
  clientWs: WebSocket,
  hintLanguage: string,
  safeSendWs: (ws: WebSocket, payload: Record<string, unknown>) => void,
  options?: { apiKeyConfigured?: boolean },
): void {
  const apiKeyConfigured = options?.apiKeyConfigured !== false;
  const englishOnlyVoice = !apiKeyConfigured;
  let spokenComplaint = "";
  let extractedState = "";
  let extractedDistrict = "";
  let extractedTown = "";
  let extractedStreet = "";
  let extractedRef = "";
  let citizenName = "";
  let citizenPhone = "";
  let currentLang = englishOnlyVoice ? "English" : PACKS[hintLanguage] ? hintLanguage : "English";
  let askedDuration = false;
  let durationAnswered = false;
  let pendingChannel: "gmail" | "whatsapp" | null = null;
  let awaitingOfficeInquiry = false;
  let gpsConsentStage: "idle" | "asked" | "resolved_awaiting_confirm" | "confirmed" | "declined" = "idle";
  let draftCreated = false;
  let callCounter = 1;

  const sendReply = (text: string) => {
    const clean = text.replace(/\s+/g, " ").trim();
    safeSendWs(clientWs, { type: "output_transcript", text: clean });
    safeSendWs(clientWs, { type: "turn_complete" });
  };

  const hasSpokenDuration = () =>
    durationAnswered ||
    /\b\d+\s*(day|days|week|weeks|month|months|year|years|hr|hrs|hour|hours)\b/i.test(spokenComplaint) ||
    /(நாள்|நாட்களாக|நாளாக|வாரம்|வாரமாக|மாதம்|மாதமாக|வருடம்|நேற்று|இன்று|दिन|दिनों|हफ्ते|सप्ताह|महीने|महीनों|साल|రోజు|రోజులు|రోజులుగా|వారం|నెల|దిన|ದಿನ|ದಿನಗಳು|വാരം|ദിവസം|ദിവസമായി|দিন|মাস|दिवस|आठवडे|દિવસ|ਦਿਨ|ଦିନ|দিনধৰি|دن|ہفتے)/.test(
      spokenComplaint,
    );

  const getCurrentNextPrompt = (lang: string): string => {
    const p = getPack(lang);

    if (!spokenComplaint || spokenComplaint.length < 4) {
      return getTraditionalGreeting(lang);
    }
    if (gpsConsentStage === "asked") {
      return p.askGpsPermission;
    }
    if (gpsConsentStage === "resolved_awaiting_confirm") {
      const summary = [extractedStreet, extractedTown, extractedDistrict, extractedState]
        .filter(Boolean)
        .join(", ");
      return p.confirmGps(summary || lang);
    }
    if (!extractedState || !extractedDistrict) {
      return p.askManualStateDistrict;
    }
    if (!extractedTown && !extractedStreet) {
      return p.askStreet;
    }
    if (!hasSpokenDuration()) {
      askedDuration = true;
      return p.askDuration;
    }
    if (!citizenName) {
      return p.askName;
    }
    if (!citizenPhone) {
      return p.askPhone;
    }
    return p.askProblem;
  };

  // Mark WebSocket ready in zero-key local fallback mode and deliver greeting immediately
  safeSendWs(clientWs, { type: "ready", demoMode: true, apiKeyConfigured });
  setTimeout(() => {
    if (englishOnlyVoice) {
      sendReply(
        "Namaste! I am MakkalVoice. Notice: GEMINI_API_KEY is not configured on this server, so Hands-Free Live Voice detects English only right now. Please describe your problem and area in English.",
      );
    } else {
      sendReply(getTraditionalGreeting(currentLang));
    }
  }, 200);

  clientWs.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as {
        type?: string;
        text?: string;
        language?: string;
        callId?: string;
        name?: string;
        response?: Record<string, unknown>;
      };

      const pack = getPack(currentLang);

      if (msg.type === "set_language" && typeof msg.language === "string") {
        if (englishOnlyVoice) {
          sendReply(
            "GEMINI_API_KEY is required in the server .env file for regional voice recognition. In this localhost mode without an API key, Live Voice detects English only, while typing works in all 13 languages on the dashboard. Please continue in English.",
          );
          return;
        }
        const requested = msg.language.trim();
        if (PACKS[requested]) {
          currentLang = requested;
          safeSendWs(clientWs, {
            type: "intake_update",
            data: { detectedSpokenLanguage: currentLang },
          });
          sendReply(getCurrentNextPrompt(currentLang));
        }
        return;
      }

      if (msg.type === "tool_response" && msg.response) {
        if (msg.name === "request_gps_location") {
          if (msg.response.success) {
            extractedState = String(msg.response.state ?? extractedState);
            extractedDistrict = String(msg.response.district ?? extractedDistrict);
            extractedTown = String(msg.response.town ?? extractedTown);
            extractedStreet = String(msg.response.street ?? extractedStreet);
            gpsConsentStage = "resolved_awaiting_confirm";
            const summary = [extractedStreet, extractedTown, extractedDistrict, extractedState]
              .filter(Boolean)
              .join(", ");
            sendReply(pack.confirmGps(summary));
          } else {
            gpsConsentStage = "declined";
            sendReply(pack.gpsDeniedFallback);
          }
          return;
        }

        if (msg.name === "find_nearby_offices" && msg.response.success) {
          const offices = Array.isArray(msg.response.offices)
            ? (msg.response.offices as Array<{ name?: string; address?: string; distanceKm?: number }>)
            : [];
          if (offices.length > 0) {
            const top = offices[0];
            const distNote = typeof top.distanceKm === "number" ? ` (${top.distanceKm} km)` : "";
            sendReply(pack.nearestOffice(top.name ?? "Department Office", distNote, top.address ?? ""));
          }
          return;
        }

        if (msg.response.success && !draftCreated && typeof msg.response.portalName === "string") {
          draftCreated = true;
          awaitingOfficeInquiry = true;
          const portalName = msg.response.portalName;
          const portalHelpline =
            typeof msg.response.portalHelpline === "string" && msg.response.portalHelpline.trim()
              ? ` (${msg.response.portalHelpline.trim()})`
              : "";
          const officialEmail = typeof msg.response.officialEmail === "string" ? msg.response.officialEmail : "";
          const officialWa = typeof msg.response.officialWhatsApp === "string" ? msg.response.officialWhatsApp : "";
          let extra = "";
          if (officialEmail) {
            extra += ` (${officialEmail})`;
          }
          if (officialWa) {
            extra += ` WhatsApp ready.`;
          }
          sendReply(pack.draftReady(`${portalName}${portalHelpline}`, extra));
        }
        return;
      }

      if (msg.type !== "text" || typeof msg.text !== "string") return;
      const text = msg.text.trim();
      if (!text) return;

      safeSendWs(clientWs, { type: "input_transcript", text });
      const lower = text.toLowerCase();

      const explicitLangReq = detectExplicitLanguageRequest(text);
      const detectedScript = detectScriptLanguage(text);
      const previousLang = currentLang;

      if (englishOnlyVoice) {
        currentLang = "English";
        if (explicitLangReq && explicitLangReq.lang !== "English" && explicitLangReq.isPureCommand) {
          sendReply(
            "GEMINI_API_KEY is not configured on this server, so Hands-Free Live Voice detects English only right now. You can still type in any of the 13 languages on the dashboard. Please continue in English and tell me your issue or location.",
          );
          return;
        }
      } else {
        if (explicitLangReq && PACKS[explicitLangReq.lang]) {
          currentLang = explicitLangReq.lang;
        } else if (detectedScript && PACKS[detectedScript]) {
          currentLang = detectedScript;
        }

        if (currentLang !== previousLang) {
          safeSendWs(clientWs, {
            type: "intake_update",
            data: { detectedSpokenLanguage: currentLang },
          });
        }
      }

      const activePack = getPack(currentLang);

      // If citizen explicitly asked to switch language ("talk in Tamil", "speak Hindi", etc.),
      // switch immediately and repeat/ask the next prompt in the chosen language WITHOUT polluting complaint text.
      if (!englishOnlyVoice && explicitLangReq?.isPureCommand) {
        sendReply(getCurrentNextPrompt(currentLang));
        return;
      }

      // Voice commands (English + regional words)
      if (
        /\b(end|close|exit|bye|stop session|finish)\b/.test(lower) ||
        /(நிறுத்து|முடி|போதும்|बंद करो|समाप्त|బంద్)/.test(text)
      ) {
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "execute_voice_action",
          args: { action: "end_voice_flow" },
        });
        sendReply(activePack.farewell);
        return;
      }

      if (
        /\b(nearby office|department office|nearest office|where is the office|office address|visit office|go to office)\b/i.test(lower) ||
        /(அலுவலகம்|முகவரி|कार्यालय|ऑफिस|पता|కార్యాలయం|చిరునామా|ಕಚೇರಿ|ഓഫീസ്|অফিস)/.test(text)
      ) {
        awaitingOfficeInquiry = false;
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "find_nearby_offices",
          args: {},
        });
        return;
      }

      const affirmative =
        /\b(yes|yeah|yep|allow|open|ok|okay|sure|correct|right|proceed|confirm|sari|aama|aamam|haan|han|ji|avunu|houdu|athe)\b/i.test(lower) ||
        /(ஆமாம்|சரி|ஆம்|அனுமதி|திற|हाँ|जी|सही|अनुमति|खोलें|అవును|ಹೌದು|അതെ|হ্যাঁ|हो|હા|ਹਾਂ|ହଁ|হয়|ہاں)/.test(text);
      const negative =
        /\b(no|nope|deny|decline|manual|wrong|illa|illai|nahi|nahin|kadu)\b/i.test(lower) ||
        /(இல்லை|வேண்டாம்|नहीं|ना|కాదు|ಇಲ್ಲ|ഇല്ല|না|नाही|નહીં|ਨਹੀਂ|ନା|নাই|نہیں)/.test(text);

      // If we just asked whether the citizen wants the nearest office address after drafting and they answered Yes
      if (
        awaitingOfficeInquiry &&
        !pendingChannel &&
        affirmative &&
        !/\b(gmail|email|mail|whatsapp|pdf|print|save)\b/i.test(lower)
      ) {
        awaitingOfficeInquiry = false;
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "find_nearby_offices",
          args: {},
        });
        return;
      }
      if (awaitingOfficeInquiry && negative) {
        awaitingOfficeInquiry = false;
      }

      if (gpsConsentStage === "asked") {
        if (affirmative) {
          safeSendWs(clientWs, {
            type: "voice_command",
            callId: `demo-${callCounter++}`,
            name: "request_gps_location",
            args: { consentConfirmed: true },
          });
          return;
        }
        if (negative) {
          gpsConsentStage = "declined";
          sendReply(activePack.gpsDeniedFallback);
          return;
        }
      }

      if (gpsConsentStage === "resolved_awaiting_confirm" && affirmative) {
        gpsConsentStage = "confirmed";
        if (!hasSpokenDuration() && !askedDuration) {
          askedDuration = true;
          sendReply(activePack.askDuration);
        } else if (!citizenName) {
          sendReply(activePack.askName);
        } else {
          sendReply(activePack.askPhone);
        }
        return;
      }

      if (pendingChannel === "gmail" && affirmative) {
        pendingChannel = null;
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "execute_voice_action",
          args: { action: "open_gmail_compose" },
        });
        sendReply(activePack.gmailOpening);
        return;
      }

      if (pendingChannel === "whatsapp" && affirmative) {
        pendingChannel = null;
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "execute_voice_action",
          args: { action: "open_whatsapp_compose" },
        });
        sendReply(activePack.whatsappOpening);
        return;
      }

      if (/\b(gmail|email|mail)\b/i.test(lower) || /(மின்னஞ்சல்|ईमेल|జీమెయిల్|ಜಿಮೇಲ್|ജിമെയിൽ)/.test(text)) {
        const emailMatch = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
        const directOpen =
          /\b(open|allow|send|yes|launch)\b/i.test(lower) ||
          /(திற|அனுப்பு|ஆமாம்|அனுமதி|खोलो|खोलें|भेजो|हाँ|తెరువు|ತೆರೆ|തുറക്കുക)/.test(text);
        if (directOpen) {
          pendingChannel = null;
          safeSendWs(clientWs, {
            type: "voice_command",
            callId: `demo-${callCounter++}`,
            name: "execute_voice_action",
            args: {
              action: "open_gmail_compose",
              ...(emailMatch ? { recipientEmail: emailMatch[0] } : {}),
            },
          });
          sendReply(activePack.gmailOpening);
          return;
        }
        pendingChannel = "gmail";
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "execute_voice_action",
          args: {
            action: "prepare_gmail_compose",
            ...(emailMatch ? { recipientEmail: emailMatch[0] } : {}),
          },
        });
        sendReply(activePack.gmailPrompt);
        return;
      }

      if (/\bwhatsapp\b/i.test(lower) || /(வாட்ஸ்அப்|व्हाट्सएप|వాట్సాప్|ವಾಟ್ಸಾಪ್|വാട്ട്‌സ്ആപ്പ്)/.test(text)) {
        const directOpen =
          /\b(open|allow|send|yes|launch)\b/i.test(lower) ||
          /(திற|அனுப்பு|ஆமாம்|அனுமதி|खोलो|खोलें|भेजो|हाँ|తెరువు|ತೆರೆ|തുറക്കുക)/.test(text);
        if (directOpen) {
          pendingChannel = null;
          safeSendWs(clientWs, {
            type: "voice_command",
            callId: `demo-${callCounter++}`,
            name: "execute_voice_action",
            args: { action: "open_whatsapp_compose" },
          });
          sendReply(activePack.whatsappOpening);
          return;
        }
        pendingChannel = "whatsapp";
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "execute_voice_action",
          args: { action: "prepare_whatsapp_compose" },
        });
        sendReply(activePack.whatsappPrompt);
        return;
      }

      if (/\b(pdf|download)\b/i.test(lower) || /(பதிவிறக்கு|डाउनलोड)/.test(text)) {
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "execute_voice_action",
          args: { action: "download_pdf" },
        });
        sendReply(activePack.pdfDownloading);
        return;
      }

      if (/\bprint\b/i.test(lower) || /(அச்சிடு|प्रिंट)/.test(text)) {
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "execute_voice_action",
          args: { action: "print_letter" },
        });
        sendReply(activePack.printOpening);
        return;
      }

      if (/\b(save|tracker|track)\b/i.test(lower) || /(சேமி|सेव)/.test(text)) {
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "execute_voice_action",
          args: { action: "save_tracker" },
        });
        sendReply(activePack.savedTracker);
        return;
      }

      // Extract phone, name, duration, reference, & location
      const phoneMatch = extractIndianPhone(text);
      if (phoneMatch) citizenPhone = phoneMatch;

      const nameMatch = text.match(
        /(?:my name is|i am|name[:\s]+|என் பெயர்|பெயர்|मेरा नाम|నా పేరు|ನನ್ನ ಹೆಸರು|എന്റെ പേര്)\s*([A-Za-z\u0900-\u0DFF][A-Za-z\u0900-\u0DFF\s.]{1,40})/i,
      );
      if (nameMatch) {
        citizenName = nameMatch[1].trim();
      } else if (
        !citizenName &&
        spokenComplaint &&
        (extractedState || extractedDistrict) &&
        (extractedTown || extractedStreet) &&
        !phoneMatch &&
        text.split(/\s+/).length <= 4 &&
        !/\d/.test(text) &&
        !affirmative &&
        !negative
      ) {
        citizenName = text;
      }

      if (askedDuration && !durationAnswered) {
        durationAnswered = true;
      }

      const refMatch = text.match(/\b(?:bill|order|ticket|pnr|consumer|ref(?:erence)?)\s*(?:no|number|id)?[:\s#-]*([A-Z0-9-]{5,24})\b/i);
      if (refMatch) extractedRef = refMatch[1];

      const extracted = demoExtractFromComplaint(text);
      if (extracted.state) extractedState = extracted.state;
      if (extracted.district) extractedDistrict = extracted.district;
      if (extracted.town) extractedTown = extracted.town;
      if (extracted.street) extractedStreet = extracted.street;

      if (
        !extractedStreet &&
        spokenComplaint &&
        (extractedState || extractedDistrict) &&
        !extractedTown &&
        !phoneMatch &&
        !nameMatch &&
        text.length >= 3 &&
        !affirmative &&
        !negative
      ) {
        extractedTown = text.slice(0, 100);
      }

      if (text.length >= 4 && !phoneMatch && !nameMatch && citizenName !== text && !affirmative && !negative) {
        spokenComplaint = spokenComplaint ? `${spokenComplaint} ${text}` : text;
      }

      const patch: Record<string, string> = {};
      patch.detectedSpokenLanguage = currentLang;
      if (spokenComplaint) patch.complaint = spokenComplaint;
      patch.category = extracted.category;
      if (extractedState) patch.state = extractedState;
      if (extractedDistrict) patch.district = extractedDistrict;
      if (extractedTown) patch.town = extractedTown;
      if (extractedStreet) patch.street = extractedStreet;
      if (extracted.pincode) patch.pincode = extracted.pincode;
      if (extractedRef) patch.referenceNumber = extractedRef;
      if (citizenName) patch.name = citizenName;
      if (citizenPhone) patch.contact = citizenPhone;

      safeSendWs(clientWs, { type: "intake_update", data: patch });

      const isPhysicalStreetIssue = (txt: string): boolean => {
        const l = txt.toLowerCase();
        if (
          /(college|university|school|education|teaching|faculty|cyber|scam|fraud|upi|bank|ecommerce|online order|refund|airline|train|irctc|pension|scholarship|கல்லூரி|பள்ளி|கல்வி|कॉलेज|शिक्षा)/.test(
            l,
          )
        ) {
          return false;
        }
        return true;
      };

      const hasDuration = hasSpokenDuration();

      if (!spokenComplaint || spokenComplaint.length < 4) {
        sendReply(activePack.askProblem);
      } else if (
        (!extractedState || !extractedDistrict) &&
        gpsConsentStage === "idle" &&
        isPhysicalStreetIssue(spokenComplaint)
      ) {
        gpsConsentStage = "asked";
        sendReply(activePack.askGpsPermission);
      } else if (!hasDuration && !askedDuration && !isPhysicalStreetIssue(spokenComplaint)) {
        askedDuration = true;
        sendReply(activePack.askDuration);
      } else if (!extractedState || !extractedDistrict) {
        sendReply(activePack.askManualStateDistrict);
      } else if (!extractedTown && !extractedStreet) {
        sendReply(activePack.askStreet);
      } else if (!hasDuration && !askedDuration) {
        askedDuration = true;
        sendReply(activePack.askDuration);
      } else if (!citizenName) {
        sendReply(activePack.askName);
      } else if (!citizenPhone) {
        sendReply(activePack.askPhone);
      } else {
        safeSendWs(clientWs, {
          type: "voice_command",
          callId: `demo-${callCounter++}`,
          name: "generate_official_draft",
          args: { draftLanguage: "English" },
        });
      }
    } catch {
      // Ignore malformed frame
    }
  });
}
