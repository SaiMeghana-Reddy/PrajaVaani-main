import type { Category, ComplaintStatus, LanguageCode } from '../utils/i18n';
import { UI_STRINGS } from '../utils/i18n';

export function spellIdForSpeech(id: string): string {
  return id.split('').join(' ');
}

export const VOICE_PROMPTS = {
  welcome(lang: LanguageCode): string {
    if (lang === 'te') {
      return 'నమస్తే! ప్రజావాణికి స్వాగతం. మీ సమస్యను మీ సొంత మాటల్లో చెప్పండి.';
    }
    if (lang === 'hi') {
      return 'नमस्ते! प्रजावाणी में आपका स्वागत है। अपनी समस्या अपने शब्दों में बताइए।';
    }
    return 'Namaste! Welcome to PrajaVaani. Tell me your problem in your own words.';
  },

  askIssue(lang: LanguageCode): string {
    if (lang === 'te') return 'దయచేసి మీ ప్రాంతంలోని సమస్య ఏమిటో చెప్పండి.';
    if (lang === 'hi') return 'कृपया बताइए कि आपके इलाके में क्या समस्या है।';
    return 'Please tell me what problem you are facing.';
  },

  askMoreDetail(lang: LanguageCode): string {
    if (lang === 'te') return 'దయచేసి సమస్య గురించి ఇంకొంచెం వివరంగా చెప్పగలరా?';
    if (lang === 'hi') return 'क्या आप समस्या के बारे में थोड़ा और विस्तार से बता सकते हैं?';
    return 'Can you tell me a little more about the problem?';
  },

  categoryAck(lang: LanguageCode, category: Category): string {
    const label = UI_STRINGS[lang].categories[category];
    if (lang === 'te') return `నేను దీనిని ${label} సమస్యగా గుర్తించాను.`;
    if (lang === 'hi') return `मैंने इसे ${label} की समस्या के रूप में समझा है।`;
    return `I understood this as a ${label} problem.`;
  },

  clarifyCategory(lang: LanguageCode): string {
    if (lang === 'te') return 'ఇది రోడ్లు, నీరు, లేక మరేదైనా సమస్యనా? దయచేసి ఎంచుకోండి.';
    if (lang === 'hi') return 'क्या यह सड़क, पानी, या किसी और चीज़ की समस्या है? कृपया चुनें।';
    return 'Is this about roads, water, or something else?';
  },

  askLocation(lang: LanguageCode): string {
    if (lang === 'te') return 'ఈ సమస్య ఎక్కడ ఉంది? మీ గ్రామం, వీధి లేదా సమీప గుర్తు చెప్పండి.';
    if (lang === 'hi') return 'यह समस्या कहाँ है? अपने गाँव, गली या किसी पहचान चिह्न का नाम बताइए।';
    return 'Where is this? Tell me your village, street, or a landmark.';
  },

  askExactLocation(lang: LanguageCode): string {
    if (lang === 'te') return 'దయచేసి ఖచ్చితమైన స్థలం లేదా వీధి పేరు చెప్పగలరా?';
    if (lang === 'hi') return 'कृपया सही जगह या गली का नाम बताइए।';
    return 'Can you tell me the exact place?';
  },

  confirmSummary(lang: LanguageCode, transcript: string, location: string): string {
    if (lang === 'te') {
      return `మీరు "${location}" వద్ద "${transcript}" అని నివేదించారు. ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.`;
    }
    if (lang === 'hi') {
      return `आपने "${location}" पर "${transcript}" की शिकायत बताई है। क्या यह सही है? हाँ या नहीं बोलिए।`;
    }
    return `You reported "${transcript}" at "${location}". Is that right? Say yes or no.`;
  },

  askWhichWrong(lang: LanguageCode): string {
    if (lang === 'te') return 'ఏ భాగం తప్పుగా ఉంది? సమస్య లేదా స్థలం అని చెప్పండి.';
    if (lang === 'hi') return 'कौन सा हिस्सा गलत है? समस्या या जगह बोलिए।';
    return 'Which part is wrong? Say problem or place.';
  },

  lowConfidence(lang: LanguageCode, text: string): string {
    if (lang === 'te') return `మీరు "${text}" అని చెప్పారా? నిర్ధారించండి లేదా మళ్లీ చెప్పండి.`;
    if (lang === 'hi') return `क्या आपने "${text}" कहा? पुष्टि करें या फिर से बोलें।`;
    return `Did you say "${text}"? Please confirm or re-record.`;
  },

  registered(lang: LanguageCode, id: string, department: string): string {
    const spaced = spellIdForSpeech(id);
    if (lang === 'te') {
      return `మీ ఫిర్యాదు నమోదైంది. మీ ఫిర్యాదు ఐడీ ${spaced}. ఇది ${department} విభాగానికి వెళుతుంది.`;
    }
    if (lang === 'hi') {
      return `आपकी शिकायत दर्ज हो गई है। आपकी आईडी है ${spaced}। यह ${department} विभाग को जाएगी।`;
    }
    return `Your complaint is registered. Your ID is ${spaced}. It will go to the ${department} department.`;
  },

  duplicateMerged(lang: LanguageCode, id: string, count: number): string {
    const spaced = spellIdForSpeech(id);
    if (lang === 'te') {
      return `${count - 1} మంది పొరుగువారు దీనిని ఇప్పటికే నివేదించారు. మీ గొంతును ఫిర్యాదు ${spaced} కు జోడించాము.`;
    }
    if (lang === 'hi') {
      return `${count - 1} पड़ोसियों ने इसकी पहले ही रिपोर्ट की है। मैंने आपकी आवाज़ शिकायत ${spaced} में जोड़ दी है।`;
    }
    return `${count - 1} neighbours have already reported this. I have added your voice to complaint ${spaced}.`;
  },

  statusAsk(lang: LanguageCode): string {
    if (lang === 'te') return 'దయచేసి మీ ఫిర్యాదు ఐడీ చెప్పండి లేదా ఫోన్ నంబర్ ఇవ్వండి.';
    if (lang === 'hi') return 'कृपया अपनी शिकायत आईडी बताइए या फ़ोन नंबर दर्ज करें।';
    return 'Say your complaint ID or tap it to check status.';
  },

  statusFound(lang: LanguageCode, id: string, status: ComplaintStatus): string {
    const spaced = spellIdForSpeech(id);
    const statusLabel = UI_STRINGS[lang].statuses[status];
    if (lang === 'te') return `ఫిర్యాదు ${spaced} ప్రస్తుత స్థితి: ${statusLabel}.`;
    if (lang === 'hi') return `शिकायत ${spaced} की स्थिति है: ${statusLabel}।`;
    return `Complaint ${spaced} is ${statusLabel}.`;
  },

  statusNotFound(lang: LanguageCode): string {
    if (lang === 'te') return 'ఆ ఐడీతో ఫిర్యాదు కనుగొనబడలేదు. దయచేసి మీ ఐడీని అంకె అంకెగా చెప్పండి.';
    if (lang === 'hi') return 'इस आईडी की शिकायत नहीं मिली। कृपया अपनी आईडी एक-एक अंक बोलकर बताएं।';
    return 'I could not find that ID. Please say your ID digit by digit.';
  },

  errNoSpeechOnce(lang: LanguageCode): string {
    if (lang === 'te') return 'నాకు మాట వినిపించలేదు. దయచేసి మైక్ దగ్గర మళ్లీ మాట్లాడండి.';
    if (lang === 'hi') return 'मुझे आवाज़ नहीं सुनाई दी। कृपया फिर से बोलिए।';
    return "I didn't hear anything. Please speak again.";
  },

  errNoSpeechFallback(lang: LanguageCode): string {
    if (lang === 'te') return 'మాట వినిపించలేదు. మీరు కింద టైప్ చేసి పంపవచ్చు.';
    if (lang === 'hi') return 'आवाज़ नहीं मिली। आप नीचे लिखकर भी भेज सकते हैं।';
    return 'Still no speech detected. You can type your answer below.';
  },

  errMicDenied(lang: LanguageCode): string {
    if (lang === 'te') return 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి కింద టైప్ చేయండి.';
    if (lang === 'hi') return 'माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया नीचे लिखकर बताएं।';
    return 'Microphone permission denied. Please type your response below.';
  },

  errNetwork(lang: LanguageCode): string {
    if (lang === 'te') return 'వాయిస్ కోసం ఇంటర్నెట్ అవసరం. మీరు బదులుగా టైప్ చేయవచ్చు.';
    if (lang === 'hi') return 'आवाज़ के लिए इंटरनेट ज़रूरी है। आप लिखकर भी बता सकते हैं।';
    return 'Voice needs internet. You can type instead.';
  },
};
