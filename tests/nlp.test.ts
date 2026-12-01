import { describe, expect, it } from 'vitest';
import { findDuplicateComplaint } from '../server/nlp/dedupe.js';
import { detectIntent } from '../server/nlp/intent.js';
import { parsePhoneNumber, parseSpokenId } from '../server/nlp/numbers.js';
import { computeSeverity } from '../server/nlp/severity.js';
import { correctIndianSpeech, pickBestAlternative } from '../src/voice/speechCorrection.js';

describe('Intent detection (te/hi/en)', () => {
  it('detects yes across English, Telugu, Hindi, and transliterations', () => {
    expect(detectIntent('Yes that is right')).toBe('yes');
    expect(detectIntent('అవును సరే')).toBe('yes');
    expect(detectIntent('avunu')).toBe('yes');
    expect(detectIntent('हाँ सही है')).toBe('yes');
    expect(detectIntent('haan theek hai')).toBe('yes');
  });

  it('detects no across English, Telugu, Hindi, and transliterations', () => {
    expect(detectIntent('No that is wrong')).toBe('no');
    expect(detectIntent('కాదు తప్పు')).toBe('no');
    expect(detectIntent('kaadu')).toBe('no');
    expect(detectIntent('नहीं गलत है')).toBe('no');
    expect(detectIntent('nahi')).toBe('no');
  });

  it('detects status, repeat, problem, and place intents', () => {
    expect(detectIntent('Check complaint status')).toBe('status');
    expect(detectIntent('నా ఫిర్యాదు స్థితి ఏమైంది')).toBe('status');
    expect(detectIntent('शिकायत की स्थिति बताओ')).toBe('status');
    expect(detectIntent('repeat please')).toBe('repeat');
    expect(detectIntent('problem is wrong')).toBe('problem');
    expect(detectIntent('जगह गलत है')).toBe('place');
  });
});

describe('Spoken ID & phone parser', () => {
  it('parses canonical, spaced, spoken-word, and regional-digit IDs', () => {
    expect(parseSpokenId('PV1024')).toBe('PV1024');
    expect(parseSpokenId('P V 1 0 2 4')).toBe('PV1024');
    expect(parseSpokenId('pee vee ten twenty four')).toBe('PV1024');
    expect(parseSpokenId('P V one zero two four')).toBe('PV1024');
    expect(parseSpokenId('పి వి ఒకటి సున్నా రెండు నాలుగు')).toBe('PV1024');
    expect(parseSpokenId('पी वी एक शून्य दो चार')).toBe('PV1024');
    expect(parseSpokenId('PV౧౦౨౪')).toBe('PV1024');
    expect(parseSpokenId('PV१०२४')).toBe('PV1024');
  });

  it('extracts 10-digit phone numbers', () => {
    expect(parsePhoneNumber('my number is 9848022338')).toBe('9848022338');
    expect(parsePhoneNumber('98480 22338')).toBe('9848022338');
  });
});

describe('Severity scoring', () => {
  it('increases severity for urgency, duration, safety categories, and duplicate counts', () => {
    const minor = computeSeverity('Small pothole on side street', 'roads', 1);
    expect(minor.score).toBe(1);

    const urgent = computeSeverity(
      'Live wire sparking causing accident danger near school for 5 days',
      'electricity',
      6,
    );
    expect(urgent.score).toBe(5);
    expect(urgent.level).toBe('Critical');
    expect(urgent.reasons.length).toBeGreaterThanOrEqual(3);
  });
});

describe('Duplicate detection', () => {
  it('matches similar open complaints in the same category and location', () => {
    const match = findDuplicateComplaint(
      'Big potholes on main road near school',
      'Benz Circle Vijayawada',
      'roads',
      [
        {
          id: 'PV1001',
          category: 'roads',
          transcript: 'Large potholes on main road near school causing traffic',
          location: 'Benz Circle, Vijayawada',
          status: 'Submitted',
          reportCount: 4,
        },
        {
          id: 'PV1002',
          category: 'roads',
          transcript: 'Large potholes on main road near school',
          location: 'Benz Circle, Vijayawada',
          status: 'Resolved',
          reportCount: 2,
        },
      ],
    );

    expect(match).not.toBeNull();
    expect(match?.id).toBe('PV1001');
    expect(match?.sim).toBeGreaterThanOrEqual(0.55);
  });

  it('does not match complaints in different categories or far locations', () => {
    const match = findDuplicateComplaint(
      'Garbage overflowing near bus stand',
      'Tirupati RTC Bus Stand',
      'sanitation',
      [
        {
          id: 'PV1001',
          category: 'roads',
          transcript: 'Garbage overflowing near bus stand',
          location: 'Tirupati RTC Bus Stand',
          status: 'Submitted',
          reportCount: 1,
        },
        {
          id: 'PV1003',
          category: 'sanitation',
          transcript: 'Broken benches in classroom',
          location: 'Guntur Lakshmipuram',
          status: 'Submitted',
          reportCount: 1,
        },
      ],
    );

    expect(match).toBeNull();
  });
});

describe('Indian proper-noun speech correction', () => {
  it('corrects frequent English homophones for Indian town and personal names', () => {
    expect(correctIndianSpeech('palace', 'place')).toBe('Palasa');
    expect(correctIndianSpeech('i am from palace', 'place')).toBe('Palasa');
    expect(correctIndianSpeech('me gonna', 'name')).toBe('Meghana');
    expect(correctIndianSpeech('my name is sai me gonna', 'name')).toBe('Sai Meghana');
  });

  it('prefers matching Indian proper noun from speech alternatives', () => {
    const picked = pickBestAlternative(
      [
        { transcript: 'palace', confidence: 0.9 },
        { transcript: 'palasa', confidence: 0.7 },
      ],
      'place',
    );
    expect(picked.transcript).toBe('Palasa');
  });
});
