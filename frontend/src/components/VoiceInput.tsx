import React, { useState, useEffect, useRef } from 'react';
import { Mic, Check, AlertCircle, Sparkles, Volume2, Activity } from 'lucide-react';
import { GlassCard } from './ui/GlassCard';
import { GlowButton } from './ui/GlowButton';

interface VoiceInputProps {
  language: 'en' | 'hi' | 'bn';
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
            setErrorMsg(
              language === 'hi'
                ? 'माइक्रोफ़ोन अनुमति नहीं मिली। कृपया नीचे लिखकर या सैंपल चुनें।'
                : 'Microphone access denied. Grant permission or type/select sample notes below.'
            );
          } else if (e.error === 'no-speech') {
            setErrorMsg(
              language === 'hi'
                ? 'कोई आवाज नहीं सुनी गई। पुनः प्रयास करें या नीचे टाइप करें।'
                : 'No speech detected. Try speaking clearly or use text input.'
            );
          } else {
            setErrorMsg(
              language === 'hi'
                ? 'वॉइस इनपुट त्रुटि। आप नीचे दिए गए फ़ील्ड में टाइप कर सकते हैं।'
                : 'Voice error. You can type notes directly into the box below.'
            );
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
              ? '🔒 माइक्रोफ़ोन अनुमति अस्वीकृत। ब्राउज़र बार में अनुमति दें या नीचे टाइप करें।'
              : '🔒 Microphone access denied. Allow mic permission in browser or type below.'
          );
        } else if (e.error === 'no-speech') {
          setErrorMsg(
            language === 'hi'
              ? 'कोई आवाज़ नहीं मिली। कृपया स्पष्ट बोलें या नीचे टाइप करें।'
              : 'No speech detected. Speak clearly into your mic or type below.'
          );
        } else {
          setErrorMsg(
            language === 'hi'
              ? `वॉइस त्रुटि (${e.error || 'अज्ञात'})। नीचे टाइप करें।`
              : `Voice error (${e.error || 'unknown'}). You can type notes directly below.`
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
      console.error('Error starting SpeechRecognition:', e);
      setIsListening(false);
      setErrorMsg(
        language === 'hi'
          ? 'माइक्रोफ़ोन शुरू करने में समस्या। नीचे टाइप करें।'
          : 'Could not start microphone. Type your notes directly below.'
      );
    }
  };

  const parseTranscript = (text: string) => {
    const lowercaseText = text.toLowerCase();
    const vitals: any = {};
    const labValues: any = {};
    const syms: string[] = [];
    const famHis: any = {};

    // BP Pair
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

    if (vitals.systolic_bp === undefined) {
      const sysMatch = lowercaseText.match(/(?:systolic|सिस्टोलिक)\s*(\d{2,3})/i);
      if (sysMatch) vitals.systolic_bp = Number(sysMatch[1]);
    }
    if (vitals.diastolic_bp === undefined) {
      const diaMatch = lowercaseText.match(/(?:diastolic|डायस्टोलिक)\s*(\d{2,3})/i);
      if (diaMatch) vitals.diastolic_bp = Number(diaMatch[1]);
    }

    const pulseMatch = lowercaseText.match(/(?:pulse|heart\s*rate|धड़कन|पल्स)\s*(?:rate|रेट)?\s*(\d{2,3})/i);
    if (pulseMatch) vitals.heart_rate = Number(pulseMatch[1]);

    const spo2Match = lowercaseText.match(/(?:spo2|oxygen|ऑक्सीजन)\s*(\d{2,3})/i);
    if (spo2Match) vitals.spo2 = Number(spo2Match[1]);

    const tempMatch = lowercaseText.match(/(?:temp|temperature|बुखार|तापमान)\s*(\d{2,3}(?:\.\d)?)/i);
    if (tempMatch) vitals.temperature = Number(tempMatch[1]);

    const weightMatch = lowercaseText.match(/(?:weight|वजन)\s*(\d{2,3})/i);
    if (weightMatch) vitals.weight = Number(weightMatch[1]);

    const heightMatch = lowercaseText.match(/(?:height|लंबाई|ऊंचाई)\s*(\d{2,3})/i);
    if (heightMatch) vitals.height = Number(heightMatch[1]);

    const sugarMatch = lowercaseText.match(/(?:sugar|glucose|fasting|शुगर|ग्लूकोज)\s*(\d{2,3})/i);
    if (sugarMatch) labValues.fasting_blood_sugar = Number(sugarMatch[1]);

    const hbMatch = lowercaseText.match(/(?:hemoglobin|hb|हीमोग्लोबिन)\s*(\d{1,2}(?:\.\d)?)/i);
    if (hbMatch) labValues.hemoglobin = Number(hbMatch[1]);

    if (lowercaseText.includes('fatigue') || lowercaseText.includes('weakness') || lowercaseText.includes('कमजोरी') || lowercaseText.includes('थकान')) {
      syms.push('Fatigue');
    }
    if (lowercaseText.includes('urination') || lowercaseText.includes('urine') || lowercaseText.includes('पेशाब')) {
      syms.push('Frequent Urination');
    }
    if (lowercaseText.includes('thirst') || lowercaseText.includes('प्यास')) {
      syms.push('Excessive Thirst');
    }
    if (lowercaseText.includes('dizziness') || lowercaseText.includes('chackar') || lowercaseText.includes('चक्कर')) {
      syms.push('Mild Dizziness');
    }
    if (lowercaseText.includes('chest pain') || lowercaseText.includes('छाती में दर्द')) {
      syms.push('Chest Pain');
    }
    if (lowercaseText.includes('breath') || lowercaseText.includes('सांस')) {
      syms.push('Shortness of Breath');
    }

    if (lowercaseText.includes('family') || lowercaseText.includes('परिवार') || lowercaseText.includes('parents')) {
      if (lowercaseText.includes('diabet') || lowercaseText.includes('sugar') || lowercaseText.includes('मधुमेह')) {
        famHis.diabetes = true;
      }
      if (lowercaseText.includes('hyper') || lowercaseText.includes('bp') || lowercaseText.includes('रक्तचाप')) {
        famHis.hypertension = true;
      }
    }

    const data: any = {};
    if (Object.keys(vitals).length > 0) data.vitals = vitals;
    if (Object.keys(labValues).length > 0) data.labValues = labValues;
    if (syms.length > 0) data.symptoms = syms;
    if (Object.keys(famHis).length > 0) data.familyHistory = famHis;

    setExtractedData(Object.keys(data).length > 0 ? data : null);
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
    <GlassCard glow style={{ marginBottom: '1.5rem', borderColor: 'rgba(0, 220, 230, 0.3)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: isListening ? 'rgba(255, 180, 171, 0.2)' : 'rgba(0, 220, 230, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isListening ? '#FFB4AB' : '#00DCE6',
              boxShadow: isListening ? '0 0 15px rgba(255, 180, 171, 0.5)' : 'none',
            }}
          >
            <Mic size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF' }}>
              {language === 'hi' ? 'AI आवाज़ सहायक (Voice Copilot)' : 'AI Voice Copilot'}
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#798A8B' }}>
              Speak or paste dictation to auto-fill clinical fields
            </span>
          </div>
        </div>

        <GlowButton
          variant={isListening ? 'danger' : 'cyan'}
          onClick={toggleListening}
          style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem' }}
        >
          {isListening ? 'Stop Listening' : 'Start Voice Dictation'}
        </GlowButton>
      </div>

      {errorMsg && (
        <div style={{ padding: '0.625rem 1rem', background: 'rgba(255, 183, 77, 0.12)', border: '1px solid rgba(255, 183, 77, 0.35)', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.8125rem', color: '#FFB74D', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Quick Demo Case Trigger */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
        <span style={{ fontSize: '0.75rem', color: '#798A8B', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Sparkles size={12} color="#00DCE6" /> Quick Preset:
        </span>
        <button
          type="button"
          onClick={() => applySample('BP 158 over 96, sugar 148, pulse 88, temp 98.4, fatigue, frequent urination, family history diabetes')}
          style={{ fontSize: '0.75rem', background: 'rgba(0, 220, 230, 0.15)', border: '1px solid rgba(0, 220, 230, 0.3)', color: '#00F2FE', padding: '3px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
        >
          ⚡ Gita Devi Demo Case
        </button>
      </div>

      {/* Live Voice Activity Banner */}
      {isListening && (
        <div style={{ padding: '0.75rem 1rem', background: 'rgba(0, 220, 230, 0.1)', border: '1px dashed #00DCE6', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.875rem', color: '#00F2FE', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Volume2 size={18} className="spin" />
          <span>Listening for vitals & symptoms... Speak clearly into your mic...</span>
        </div>
      )}

      {/* Dictation Textarea */}
      <textarea
        rows={2}
        className="form-input"
        value={transcript}
        onChange={(e) => {
          setTranscript(e.target.value);
          parseTranscript(e.target.value);
        }}
        placeholder={language === 'hi' ? 'यहाँ टाइप करें या बोलें... (जैसे: BP 158/96, sugar 148, थकान...)' : 'Dictate or paste notes... (e.g., BP 158/96, sugar 148, fatigue...)'}
        style={{ marginBottom: extractedData ? '1rem' : 0 }}
      />

      {/* Extracted Parameters Preview */}
      {extractedData && (
        <div style={{ background: 'rgba(0, 220, 230, 0.08)', border: '1px solid rgba(0, 220, 230, 0.25)', padding: '1rem', borderRadius: '12px' }}>
          <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#00F2FE', marginBottom: '0.625rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Activity size={14} /> AI EXTRACTED PARAMETERS
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.5rem', fontSize: '0.8125rem', marginBottom: '0.875rem' }}>
            {extractedData.vitals && Object.entries(extractedData.vitals).map(([k, v]) => (
              <div key={k} style={{ color: '#B9CACB' }}>🔹 {k.replace('_', ' ')}: <strong style={{ color: '#FFFFFF' }} className="font-mono">{String(v)}</strong></div>
            ))}
            {extractedData.labValues && Object.entries(extractedData.labValues).map(([k, v]) => (
              <div key={k} style={{ color: '#B9CACB' }}>🩸 {k.replace('_', ' ')}: <strong style={{ color: '#FFFFFF' }} className="font-mono">{String(v)}</strong></div>
            ))}
            {extractedData.symptoms && extractedData.symptoms.length > 0 && (
              <div style={{ gridColumn: '1 / -1', color: '#B9CACB' }}>🩺 Symptoms: <strong style={{ color: '#FFFFFF' }}>{extractedData.symptoms.join(', ')}</strong></div>
            )}
          </div>

          <GlowButton
            variant="cyan"
            fullWidth
            onClick={handleApply}
            icon={<Check size={16} />}
            style={{ padding: '0.6rem', fontSize: '0.875rem' }}
          >
            Confirm & Auto-Fill Screening Form
          </GlowButton>
        </div>
      )}
    </GlassCard>
  );
};
