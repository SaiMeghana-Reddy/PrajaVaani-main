import { describe, expect, it } from 'vitest';
import { classifyComplaint } from '../server/nlp/classifier.js';
import type { Category, LanguageCode } from '../server/nlp/lexicon.js';

interface SampleUtterance {
  text: string;
  lang: LanguageCode;
  expected: Category;
}

const TEST_SET: SampleUtterance[] = [
  // Roads (en, te, hi, code-mixed)
  { text: 'pothole on main road near school', lang: 'en', expected: 'roads' },
  { text: 'The highway asphalt is broken with deep craters', lang: 'en', expected: 'roads' },
  { text: 'రోడ్డు మీద పెద్ద గుంతలు పడ్డాయి', lang: 'te', expected: 'roads' },
  { text: 'రహదారి మొత్తం పాడైంది, దారిలో బ్రిడ్జి కూలింది', lang: 'te', expected: 'roads' },
  { text: 'सड़क पर बहुत बड़ा गड्ढा है', lang: 'hi', expected: 'roads' },
  { text: 'main sadak par gaddhe hain aur raasta toot gaya', lang: 'hi', expected: 'roads' },
  { text: 'ee roddu meeda chala guntalu unnayi', lang: 'te', expected: 'roads' },

  // Water
  { text: 'community center tap leaking', lang: 'en', expected: 'water' },
  { text: 'No drinking water supply from borewell for 3 days', lang: 'en', expected: 'water' },
  { text: 'మా వీధిలో తాగునీరు రావడం లేదు నల్లా పైపు పగిలింది', lang: 'te', expected: 'water' },
  { text: 'బోరు నుండి నీళ్లు రావడం లేదు', lang: 'te', expected: 'water' },
  { text: 'हमारे घर में पीने का पानी नहीं आ रहा नल सूखा है', lang: 'hi', expected: 'water' },
  { text: 'टंकी से पानी की पाइपलाइन लीकेज हो रही है', lang: 'hi', expected: 'water' },
  { text: 'manchineellu pipeline leak avutondi', lang: 'te', expected: 'water' },

  // Electricity
  { text: 'Frequent power cut and transformer sparking', lang: 'en', expected: 'electricity' },
  { text: 'Live wire hanging dangerously near shop', lang: 'en', expected: 'electricity' },
  { text: 'ఉదయం నుండి కరెంటు లేదు ట్రాన్స్‌ఫార్మర్ కాలిపోయింది', lang: 'te', expected: 'electricity' },
  { text: 'కరెంట్ తీగలు తెగి రోడ్డు మీద పడ్డాయి', lang: 'te', expected: 'electricity' },
  { text: 'सुबह से बिजली नहीं है और तार में करंट आ रहा है', lang: 'hi', expected: 'electricity' },
  { text: 'ट्रांसफार्मर खराब होने से बत्ती गुल है', lang: 'hi', expected: 'electricity' },
  { text: 'maaku bijli nahi aa rahi transformer kharab hai', lang: 'hi', expected: 'electricity' },

  // Streetlights
  { text: 'streetlights on 5th lane not working for a week', lang: 'en', expected: 'streetlights' },
  { text: 'Street light pole bulb is dead at night', lang: 'en', expected: 'streetlights' },
  { text: 'మా వీధి దీపాలు వెలగడం లేదు రాత్రి చీకటిగా ఉంది', lang: 'te', expected: 'streetlights' },
  { text: 'వీధి లైటు స్తంభం పనిచేయడం లేదు', lang: 'te', expected: 'streetlights' },
  { text: 'गली की बत्ती और स्ट्रीट लाइट खराब है', lang: 'hi', expected: 'streetlights' },
  { text: 'खंभे की लाइट नहीं जल रही अंधेरा रहता है', lang: 'hi', expected: 'streetlights' },
  { text: 'veedhi deepam pani cheyadam ledu', lang: 'te', expected: 'streetlights' },

  // Sanitation
  { text: 'Garbage bin overflowing with foul smell', lang: 'en', expected: 'sanitation' },
  { text: 'Trash pile not swept near market dustbin', lang: 'en', expected: 'sanitation' },
  { text: 'చెత్తబుట్ట నిండిపోయి చెత్త రోడ్డుపై దుర్వాసన వస్తోంది', lang: 'te', expected: 'sanitation' },
  { text: 'వ్యర్థాలు పేరుకుపోయి మురికిగా ఉంది', lang: 'te', expected: 'sanitation' },
  { text: 'कूड़ा और कचरा डस्टबिन के बाहर पड़ा है बदबू आ रही है', lang: 'hi', expected: 'sanitation' },
  { text: 'गली में सफाई नहीं हो रही गंदगी फैली है', lang: 'hi', expected: 'sanitation' },
  { text: 'yahan kachra aur kooda jama hai safai nahi hui', lang: 'hi', expected: 'sanitation' },

  // Drainage
  { text: 'Sewage drain overflowing onto street with stagnant water', lang: 'en', expected: 'drainage' },
  { text: 'Blocked gutter and open manhole causing waterlogging', lang: 'en', expected: 'drainage' },
  { text: 'డ్రైనేజీ కాలువ పొంగి మురుగునీరు బయటకు వస్తోంది', lang: 'te', expected: 'drainage' },
  { text: 'మురుగు కాలువలు శుభ్రం చేయలేదు', lang: 'te', expected: 'drainage' },
  { text: 'नाली जाम है और सीवर का गंदा पानी सड़क पर बह रहा है', lang: 'hi', expected: 'drainage' },
  { text: 'गंदा पानी जलभराव से मेनहोल उबल रहा है', lang: 'hi', expected: 'drainage' },
  { text: 'naali overflow ho rahi hai muruguneellu road par hai', lang: 'hi', expected: 'drainage' },

  // Health
  { text: 'No doctor or medicine at primary health center', lang: 'en', expected: 'health' },
  { text: 'Mosquitoes breeding and dengue fever cases rising', lang: 'en', expected: 'health' },
  { text: 'ఆసుపత్రిలో డాక్టర్ మరియు మందులు లేవు', lang: 'te', expected: 'health' },
  { text: 'దోమలు ఎక్కువై జ్వరం వస్తోంది', lang: 'te', expected: 'health' },
  { text: 'अस्पताल में डॉक्टर नहीं हैं और दवा भी नहीं मिल रही', lang: 'hi', expected: 'health' },
  { text: 'मच्छर बहुत बढ़ गए हैं डेंगू फैल रहा है', lang: 'hi', expected: 'health' },
  { text: 'asupatri lo mandulu levu domalu ekkuva unnayi', lang: 'te', expected: 'health' },

  // Education
  { text: 'Government school classroom benches broken and no teacher', lang: 'en', expected: 'education' },
  { text: 'Toilet in school is locked for students', lang: 'en', expected: 'education' },
  { text: 'ప్రభుత్వ పాఠశాల బడిలో టీచర్ లేరు తరగతి గది కూలింది', lang: 'te', expected: 'education' },
  { text: 'అంగన్‌వాడీ విద్యార్థులకు సౌకర్యాలు లేవు', lang: 'te', expected: 'education' },
  { text: 'सरकारी स्कूल में शिक्षक नहीं आते और कक्षा टूटी है', lang: 'hi', expected: 'education' },
  { text: 'विद्यालय और आंगनवाड़ी में बच्चों के लिए सुविधा नहीं है', lang: 'hi', expected: 'education' },
  { text: 'badi lo teacher leru school toilet kharab hai', lang: 'te', expected: 'education' },
];

describe('Trilingual civic complaint classifier', () => {
  it('classifies the entire trilingual & code-mixed test suite accurately', () => {
    let correct = 0;
    const failures: string[] = [];

    for (const item of TEST_SET) {
      const res = classifyComplaint(item.text, item.lang);
      if (res.category === item.expected) {
        correct++;
      } else {
        failures.push(`"${item.text}" -> got ${res.category}, expected ${item.expected}`);
      }
    }

    const accuracy = correct / TEST_SET.length;
    expect(failures).toEqual([]);
    expect(accuracy).toBeGreaterThanOrEqual(0.95);
  });

  it('disambiguates water + drainage as drainage and street + light as streetlights', () => {
    expect(classifyComplaint('Dirty water overflowing from blocked drain').category).toBe('drainage');
    expect(classifyComplaint('Street light not working on main road pole').category).toBe('streetlights');
    expect(classifyComplaint('No current in house since morning').category).toBe('electricity');
  });

  it('returns low confidence and other for empty or unrecognizable input', () => {
    const emptyRes = classifyComplaint('');
    expect(emptyRes.category).toBe('other');
    expect(emptyRes.confidence).toBe(0);

    const unknownRes = classifyComplaint('hello please help me quickly');
    expect(unknownRes.category).toBe('other');
    expect(unknownRes.confidence).toBeLessThan(0.5);
  });
});
