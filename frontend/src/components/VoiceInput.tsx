import React, { useState, useEffect, useRef } from 'react';
import { Mic, Check, AlertCircle, Sparkles, Volume2 } from 'lucide-react';

interface VoiceInputProps {
  language: 'en' | 'hi';
  onExtracted: (data: {
    vitals?: any;
    labValues?: any;
    symptoms?: string[];
    familyHistory?: any;
  }) => void;
}

export const VoiceInput: React.FC<VoiceInputProps> = ({ language, onExtracted }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<any>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = language === 'hi' ? 'hi-IN' : 'en-US';

        rec.onresult = (event: any) => {
          let currentTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript + ' ';
          }
          const text = currentTranscript.trim();
          if (text) {
            setTranscript(text);
            parseTranscript(text);
          }
        };

        rec.onerror = (e: any) => {
          console.warn('Speech recognition error/warning:', e);
          setIsListening(false);
          if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
            setErrorMsg(language === 'hi' ? 'माइक्रोफ़ोन अनुमति नहीं मिली। कृपया नीचे लिखकर या सैंपल चुनें।' : 'Microphone access denied. Grant permission or type/select sample notes below.');
          } else if (e.error === 'no-speech') {
            setErrorMsg(language === 'hi' ? 'कोई आवाज नहीं सुनी गई। पुनः प्रयास करें या नीचे टाइप करें।' : 'No speech detected. Try speaking clearly or use text input.');
          } else {
            setErrorMsg(language === 'hi' ? 'वॉइस इनपुट त्रुटि। आप नीचे दिए गए फ़ील्ड में टाइप कर सकते हैं।' : 'Voice error. You can type notes directly into the box below.');
          }
        };

        rec.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = rec;
      } catch (err) {
        console.error('Failed to initialize SpeechRecognition', err);
      }
    }
  }, [language]);

  const toggleListening = () => {
    setErrorMsg(null);

    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          console.warn('Error stopping recognition:', e);
        }
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMsg(
        language === 'hi'
          ? 'इस ब्राउज़र में स्पीच रिकग्निशन समर्थित नहीं है। नीचे दिए गए फ़ील्ड में टाइप करें या क्विक सैंपल चुनें।'
          : 'Speech recognition is not supported in this browser. Please use Chrome/Edge or type below.'
      );
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = language === 'hi' ? 'hi-IN' : 'en-US';

      rec.onstart = () => {
        setIsListening(true);
        setErrorMsg(null);
      };

      rec.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript + ' ';
        }
        const text = currentTranscript.trim();
        if (text) {
          setTranscript(text);
          parseTranscript(text);
        }
      };

      rec.onerror = (e: any) => {
        console.warn('Speech recognition error:', e);
        setIsListening(false);
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          setErrorMsg(
            language === 'hi'
              ? '🔒 माइक्रोफ़ोन अनुमति अस्वीकृत। ब्राउज़र बार में माइक्रोफ़ोन की अनुमति दें या नीचे टाइप करें।'
              : '🔒 Microphone access denied. Allow mic permission in browser URL bar or type below.'
          );
        } else if (e.error === 'no-speech') {
          setErrorMsg(
            language === 'hi'
              ? 'कोई आवाज़ नहीं मिली। कृपया स्पष्ट बोलें या नीचे टाइप करें।'
              : 'No speech detected. Please speak clearly into your mic or type below.'
          );
        } else if (e.error === 'network') {
          setErrorMsg(
            language === 'hi'
              ? 'नेटवर्क त्रुटि (गूगल स्पीच सेवा)। आप नीचे मेडिकल नोट्स टाइप कर सकते हैं।'
              : 'Network error connecting to Speech Service. You can type notes directly below.'
          );
        } else {
          setErrorMsg(
            language === 'hi'
              ? `वॉइस त्रुटि (${e.error || 'अज्ञात'})। आप नीचे टाइप कर सकते हैं।`
              : `Voice error (${e.error || 'unknown'}). You can type your notes directly below.`
          );
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
      setTranscript('');
      setExtractedData(null);
    } catch (e: any) {
      console.error('Error initializing fresh SpeechRecognition:', e);
      setIsListening(false);
      setErrorMsg(
        language === 'hi'
          ? 'माइक्रोफ़ोन शुरू करने में समस्या। कृपया नीचे लिखकर प्रयास करें।'
          : 'Could not start microphone. You can type your notes directly in the box below.'
      );
    }
  };

  const parseTranscript = (text: string) => {
    const lowercaseText = text.toLowerCase();
    const vitals: any = {};
    const labValues: any = {};
    const syms: string[] = [];
    const famHis: any = {};

    // 1. BP Pair: e.g. "bp 158/96" or "bp 158 over 96" or "बीपी 158 और 96"
    const bpRegexes = [
      /bp\s*(\d{2,3})[\s/]+(\d{2,3})/i,
      /bp\s*(\d{2,3})\s*over\s*(\d{2,3})/i,
      /blood\s*pressure\s*(\d{2,3})[\s/]+(\d{2,3})/i,
      /बीपी\s*(\d{2,3})[\s/और\s]+(\d{2,3})/i,
      /रक्तचाप\s*(\d{2,3})[\s/और\s]+(\d{2,3})/i,
    ];
    for (const r of bpRegexes) {
      const match = lowercaseText.match(r);
      if (match) {
        vitals.systolic_bp = Number(match[1]);
        vitals.diastolic_bp = Number(match[2]);
        break;
      }
    }

    // 2. Individual Systolic
    if (vitals.systolic_bp === undefined) {
      const sysMatch = lowercaseText.match(/(?:systolic|सिस्टोलिक)\s*(\d{2,3})/i);
      if (sysMatch) vitals.systolic_bp = Number(sysMatch[1]);
    }
    // 3. Individual Diastolic
    if (vitals.diastolic_bp === undefined) {
      const diaMatch = lowercaseText.match(/(?:diastolic|डायस्टोलिक)\s*(\d{2,3})/i);
      if (diaMatch) vitals.diastolic_bp = Number(diaMatch[1]);
    }

    // 4. Heart Rate / Pulse
    const pulseMatch = lowercaseText.match(/(?:pulse|heart\s*rate|धड़कन|पल्स)\s*(?:rate|रेट)?\s*(\d{2,3})/i);
    if (pulseMatch) vitals.heart_rate = Number(pulseMatch[1]);

    // 5. SpO2 / Oxygen
    const spo2Match = lowercaseText.match(/(?:spo2|oxygen|ऑक्सीजन)\s*(\d{2,3})/i);
    if (spo2Match) vitals.spo2 = Number(spo2Match[1]);

    // 6. Temperature
    const tempMatch = lowercaseText.match(/(?:temp|temperature|बुखार|तापमान)\s*(\d{2,3}(?:\.\d)?)/i);
    if (tempMatch) vitals.temperature = Number(tempMatch[1]);

    // 7. Weight
    const weightMatch = lowercaseText.match(/(?:weight|वजन)\s*(\d{2,3})/i);
    if (weightMatch) vitals.weight = Number(weightMatch[1]);

    // 8. Height
    const heightMatch = lowercaseText.match(/(?:height|लंबाई|ऊंचाई)\s*(\d{2,3})/i);
    if (heightMatch) vitals.height = Number(heightMatch[1]);

    // 9. Glucose / Sugar
    const sugarMatch = lowercaseText.match(/(?:sugar|glucose|fasting|शुगर|ग्लूकोज)\s*(\d{2,3})/i);
    if (sugarMatch) labValues.fasting_blood_sugar = Number(sugarMatch[1]);

    // 10. Hemoglobin / Hb
    const hbMatch = lowercaseText.match(/(?:hemoglobin|hb|हीमोग्लोबिन)\s*(\d{1,2}(?:\.\d)?)/i);
    if (hbMatch) labValues.hemoglobin = Number(hbMatch[1]);

    // 11. Symptoms
    if (lowercaseText.includes('fatigue') || lowercaseText.includes('weakness') || lowercaseText.includes('कमजोरी') || lowercaseText.includes('थकान') || lowercaseText.includes('थकावट')) {
      syms.push('Fatigue');
    }
    if (lowercaseText.includes('urination') || lowercaseText.includes('urine') || lowercaseText.includes('पेशाब')) {
      syms.push('Frequent Urination');
    }
    if (lowercaseText.includes('thirst') || lowercaseText.includes('प्यास')) {
      syms.push('Excessive Thirst');
    }
    if (lowercaseText.includes('dizziness') || lowercaseText.includes('giddy') || lowercaseText.includes('चक्कर')) {
      syms.push('Mild Dizziness');
    }
    if (lowercaseText.includes('chest pain') || lowercaseText.includes('छाती में दर्द')) {
      syms.push('Chest Pain');
    }
    if (lowercaseText.includes('breath') || lowercaseText.includes('सांस')) {
      syms.push('Shortness of Breath');
    }
    if (lowercaseText.includes('palpitations') || lowercaseText.includes('घबराहट')) {
      syms.push('Palpitations');
    }
    if (lowercaseText.includes('vision') || lowercaseText.includes('धुंधली')) {
      syms.push('Blurred Vision');
    }
    if (lowercaseText.includes('pale') || lowercaseText.includes('पीलापन')) {
      syms.push('Pale Skin');
    }

    // 12. Family History
    if (lowercaseText.includes('family') || lowercaseText.includes('परिवार') || lowercaseText.includes('माता') || lowercaseText.includes('पिता') || lowercaseText.includes('parents')) {
      if (lowercaseText.includes('diabet') || lowercaseText.includes('sugar') || lowercaseText.includes('मधुमेह') || lowercaseText.includes('शुगर')) {
        famHis.diabetes = true;
      }
      if (lowercaseText.includes('hyper') || lowercaseText.includes('bp') || lowercaseText.includes('बीपी') || lowercaseText.includes('रक्तचाप') || lowercaseText.includes('tension')) {
        famHis.hypertension = true;
      }
      if (lowercaseText.includes('anemia') || lowercaseText.includes('खून की कमी')) {
        famHis.anemia = true;
      }
      if (lowercaseText.includes('heart') || lowercaseText.includes('cardio') || lowercaseText.includes('दिल')) {
        famHis.cvd = true;
      }
    }

    const data: any = {};
    if (Object.keys(vitals).length > 0) data.vitals = vitals;
    if (Object.keys(labValues).length > 0) data.labValues = labValues;
    if (syms.length > 0) data.symptoms = syms;
    if (Object.keys(famHis).length > 0) data.familyHistory = famHis;

    if (Object.keys(data).length > 0) {
      setExtractedData(data);
    } else {
      setExtractedData(null);
    }
  };

  const applySample = (sampleText: string) => {
    setTranscript(sampleText);
    parseTranscript(sampleText);
  };

  const handleApply = () => {
    if (extractedData) {
      onExtracted(extractedData);
      setTranscript('');
      setExtractedData(null);
    }
  };

  return (
    <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Mic size={18} style={{ color: isListening ? '#ef4444' : '#14b8a6' }} />
          <span>{language === 'hi' ? 'आवाज सहायक (Voice Copilot)' : 'AI Voice Assistant'}</span>
        </h3>
        <button
          type="button"
          onClick={toggleListening}
          className="btn-secondary"
          style={{
            padding: '6px 14px',
            fontSize: '0.8rem',
            background: isListening ? 'rgba(239, 68, 68, 0.2)' : undefined,
            borderColor: isListening ? '#ef4444' : '#14b8a6',
            color: isListening ? '#fca5a5' : '#5eead4',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Mic size={14} className={isListening ? 'animate-pulse' : ''} />
          <span>{isListening ? (language === 'hi' ? 'रिकॉर्डिंग रोकें' : 'Stop Listening') : (language === 'hi' ? 'बोलना शुरू करें' : 'Start Speaking')}</span>
        </button>
      </div>

      {errorMsg && (
        <div style={{ padding: '8px 12px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '8px', marginBottom: '12px', fontSize: '0.8rem', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px', lineHeight: '1.4' }}>
        {language === 'hi' 
          ? 'बोलें या नीचे टाइप करें। जैसे: "BP 158 over 96, sugar 148, pulse 88, fatigue, family history diabetes"' 
          : 'Speak or type medical observations directly. E.g., "BP 158 over 96, sugar 148, pulse 88, fatigue, family history diabetes"'}
      </p>

      {/* Quick Demo Preset Buttons */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Sparkles size={12} style={{ color: '#14b8a6' }} /> Quick Preset:
        </span>
        <button
          type="button"
          onClick={() => applySample('BP 158 over 96, sugar 148, pulse 88, temp 98.4, fatigue, frequent urination, family history diabetes')}
          style={{ fontSize: '0.7rem', background: 'rgba(20,184,166,0.15)', border: '1px solid rgba(20,184,166,0.3)', color: '#5eead4', padding: '3px 8px', borderRadius: '4px', cursor: 'pointer' }}
        >
          ⚡ Gita Devi Demo Case
        </button>
        <button
          type="button"
          onClick={() => applySample('BP 138 over 88, sugar 140, pulse 80, family history diabetes')}
          style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', color: 'var(--text-muted)', padding: '3px 8px', borderRadius: '4px', cursor: 'pointer' }}
        >
          ⚡ Sample 2 (BP & Sugar)
        </button>
      </div>

      {isListening && (
        <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.08)', border: '1px dashed #ef4444', borderRadius: '8px', marginBottom: '12px', fontSize: '0.85rem', color: '#fca5a5', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Volume2 size={16} className="animate-pulse" />
          <span>{language === 'hi' ? 'सुन रहा हूँ... स्पष्ट बोलें...' : 'Listening... Speak clearly...'}</span>
        </div>
      )}

      {/* Editable Live Transcript / Input Box */}
      <div style={{ marginBottom: '12px' }}>
        <textarea
          rows={2}
          className="form-input"
          value={transcript}
          onChange={(e) => {
            setTranscript(e.target.value);
            parseTranscript(e.target.value);
          }}
          placeholder={language === 'hi' ? 'यहाँ टाइप करें या बोलें... (जैसे: BP 158/96, sugar 148, थकान...)' : 'Type or speak medical notes here... (e.g. BP 158/96, sugar 148, fatigue...)'}
          style={{ fontSize: '0.85rem', width: '100%', resize: 'vertical' }}
        />
      </div>

      {extractedData && (
        <div style={{ background: 'rgba(20,184,166,0.05)', border: '1px solid rgba(20,184,166,0.3)', padding: '12px', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#5eead4', marginBottom: '8px' }}>
            {language === 'hi' ? 'पहचाने गए मान (AI Extracted Data):' : 'AI Extracted Parameters:'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.8rem', marginBottom: '12px' }}>
            {extractedData.vitals && Object.entries(extractedData.vitals).map(([k, v]) => (
              <div key={k}>🔹 {k.replace('_', ' ')}: <strong style={{ color: 'white' }}>{String(v)}</strong></div>
            ))}
            {extractedData.labValues && Object.entries(extractedData.labValues).map(([k, v]) => (
              <div key={k}>🩸 {k.replace('_', ' ')}: <strong style={{ color: 'white' }}>{String(v)}</strong></div>
            ))}
            {extractedData.symptoms && extractedData.symptoms.length > 0 && (
              <div style={{ gridColumn: 'span 2' }}>🩺 Symptoms: <strong style={{ color: 'white' }}>{extractedData.symptoms.join(', ')}</strong></div>
            )}
            {extractedData.familyHistory && Object.keys(extractedData.familyHistory).length > 0 && (
              <div style={{ gridColumn: 'span 2' }}>👥 Family History: <strong style={{ color: 'white' }}>{Object.keys(extractedData.familyHistory).join(', ')}</strong></div>
            )}
          </div>
          <button
            type="button"
            onClick={handleApply}
            className="btn-primary"
            style={{ width: '100%', padding: '8px', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
          >
            <Check size={16} />
            <span>{language === 'hi' ? 'फॉर्म में डेटा भरें (Confirm & Populate)' : 'Confirm & Populate Form'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

