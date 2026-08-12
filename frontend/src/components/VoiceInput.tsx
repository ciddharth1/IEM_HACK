import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Check, Sparkles, Volume2, Activity, WifiOff } from 'lucide-react';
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

type VoiceState = 'idle' | 'listening' | 'unavailable' | 'denied';

export const VoiceInput: React.FC<VoiceInputProps> = ({ language, onExtracted }) => {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState('');
  const [extractedData, setExtractedData] = useState<any>(null);
  const recognitionRef = useRef<any>(null);
  const retryCountRef = useRef(0);

  // Check browser support on mount
  const isSupported = !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (_) {}
      }
    };
  }, []);

  const startRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) { setVoiceState('unavailable'); return; }

    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (_) {}
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = language === 'hi' ? 'hi-IN' : language === 'bn' ? 'bn-IN' : 'en-US';
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        setVoiceState('listening');
        retryCountRef.current = 0;
      };

      rec.onresult = (event: any) => {
        let current = '';
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript + ' ';
        }
        const text = current.trim();
        if (text) {
          setTranscript(prev => {
            const combined = prev ? `${prev} ${text}` : text;
            parseTranscript(combined);
            return combined;
          });
        }
      };

      rec.onerror = (e: any) => {
        setVoiceState('idle');
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          setVoiceState('denied');
        } else if (e.error === 'network') {
          // Graceful degradation: just mark unavailable, no alarming banner
          setVoiceState('unavailable');
        } else if (e.error === 'aborted') {
          setVoiceState('idle');
        }
        // no-speech and others: just go back to idle silently
      };

      rec.onend = () => {
        if (voiceState === 'listening') setVoiceState('idle');
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (_) {
      setVoiceState('unavailable');
    }
  };

  const toggleListening = () => {
    if (voiceState === 'listening') {
      if (recognitionRef.current) try { recognitionRef.current.stop(); } catch (_) {}
      setVoiceState('idle');
      return;
    }
    startRecognition();
  };

  const resetVoice = () => {
    setVoiceState('idle');
    retryCountRef.current = 0;
    startRecognition();
  };

  const parseTranscript = (text: string) => {
    const t = text.toLowerCase();
    const vitals: any = {};
    const labValues: any = {};
    const syms: string[] = [];
    const famHis: any = {};

    const bpRegexes = [
      /bp\s*(\d{2,3})[\s/]+(\d{2,3})/i,
      /bp\s*(\d{2,3})\s*over\s*(\d{2,3})/i,
      /blood\s*pressure\s*(\d{2,3})[\s/]+(\d{2,3})/i,
    ];
    for (const r of bpRegexes) {
      const m = t.match(r);
      if (m) { vitals.systolic_bp = Number(m[1]); vitals.diastolic_bp = Number(m[2]); break; }
    }
    if (!vitals.systolic_bp) { const m = t.match(/systolic\s*(\d{2,3})/i); if (m) vitals.systolic_bp = Number(m[1]); }
    if (!vitals.diastolic_bp) { const m = t.match(/diastolic\s*(\d{2,3})/i); if (m) vitals.diastolic_bp = Number(m[1]); }

    const pulseM = t.match(/(?:pulse|heart\s*rate)\s*(?:rate)?\s*(\d{2,3})/i);
    if (pulseM) vitals.heart_rate = Number(pulseM[1]);
    const spo2M = t.match(/(?:spo2|oxygen)\s*(\d{2,3})/i);
    if (spo2M) vitals.spo2 = Number(spo2M[1]);
    const tempM = t.match(/(?:temp|temperature)\s*(\d{2,3}(?:\.\d)?)/i);
    if (tempM) vitals.temperature = Number(tempM[1]);
    const wM = t.match(/weight\s*(\d{2,3})/i);
    if (wM) vitals.weight = Number(wM[1]);
    const hM = t.match(/height\s*(\d{2,3})/i);
    if (hM) vitals.height = Number(hM[1]);
    const sugar = t.match(/(?:sugar|glucose|fasting)\s*(\d{2,3})/i);
    if (sugar) labValues.fasting_blood_sugar = Number(sugar[1]);
    const hb = t.match(/(?:hemoglobin|hb)\s*(\d{1,2}(?:\.\d)?)/i);
    if (hb) labValues.hemoglobin = Number(hb[1]);

    if (t.includes('fatigue') || t.includes('weakness')) syms.push('Fatigue');
    if (t.includes('urination') || t.includes('urine')) syms.push('Frequent Urination');
    if (t.includes('thirst')) syms.push('Excessive Thirst');
    if (t.includes('dizziness')) syms.push('Mild Dizziness');
    if (t.includes('chest pain')) syms.push('Chest Pain');
    if (t.includes('breath')) syms.push('Shortness of Breath');

    if (t.includes('family') || t.includes('parents')) {
      if (t.includes('diabet') || t.includes('sugar')) famHis.diabetes = true;
      if (t.includes('hyper') || t.includes('bp')) famHis.hypertension = true;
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

  const isUnavailable = voiceState === 'unavailable' || voiceState === 'denied' || !isSupported;

  return (
    <GlassCard glow style={{ marginBottom: '1.5rem', borderColor: 'rgba(0, 220, 230, 0.3)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <div style={{
            width: '36px', height: '36px', borderRadius: '10px',
            background: voiceState === 'listening' ? 'rgba(255, 180, 171, 0.2)' : isUnavailable ? 'rgba(120,120,120,0.15)' : 'rgba(0, 220, 230, 0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: voiceState === 'listening' ? '#FFB4AB' : isUnavailable ? '#888' : '#00DCE6',
            boxShadow: voiceState === 'listening' ? '0 0 15px rgba(255, 180, 171, 0.5)' : 'none',
          }}>
            {isUnavailable ? <MicOff size={20} /> : <Mic size={20} />}
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF' }}>
              {language === 'hi' ? 'AI आवाज़ सहायक' : 'AI Voice Copilot'}
            </h3>
            <span style={{ fontSize: '0.75rem', color: '#798A8B' }}>
              {isUnavailable
                ? 'Type or use the preset below to auto-fill clinical fields'
                : 'Speak or type to auto-fill clinical fields'}
            </span>
          </div>
        </div>

        {/* Voice button — hidden when unavailable, show text mode badge instead */}
        {isUnavailable ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.75rem', color: '#798A8B', display: 'flex', alignItems: 'center', gap: '4px', padding: '5px 10px', border: '1px solid rgba(120,120,120,0.3)', borderRadius: '8px' }}>
              <WifiOff size={13} /> Voice unavailable
            </span>
            <button
              onClick={resetVoice}
              style={{ fontSize: '0.75rem', color: '#00DCE6', background: 'rgba(0,220,230,0.1)', border: '1px solid rgba(0,220,230,0.3)', borderRadius: '8px', padding: '5px 10px', cursor: 'pointer' }}
            >
              Retry
            </button>
          </div>
        ) : (
          <GlowButton
            variant={voiceState === 'listening' ? 'danger' : 'cyan'}
            onClick={toggleListening}
            style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem' }}
          >
            {voiceState === 'listening' ? 'Stop Listening' : 'Start Voice Dictation'}
          </GlowButton>
        )}
      </div>

      {/* Permission denied — only alarming case */}
      {voiceState === 'denied' && (
        <div style={{ padding: '0.5rem 0.875rem', background: 'rgba(255, 100, 100, 0.1)', border: '1px solid rgba(255,100,100,0.3)', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.8rem', color: '#FF8A8A' }}>
          🔒 Microphone access denied. Allow mic in browser settings, then click Retry above.
        </div>
      )}

      {/* Quick Preset */}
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

      {/* Listening Banner */}
      {voiceState === 'listening' && (
        <div style={{ padding: '0.75rem 1rem', background: 'rgba(0, 220, 230, 0.1)', border: '1px dashed #00DCE6', borderRadius: '10px', marginBottom: '1rem', fontSize: '0.875rem', color: '#00F2FE', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Volume2 size={18} className="spin" />
          <span>Listening for vitals &amp; symptoms... Speak clearly into your mic...</span>
        </div>
      )}

      {/* Dictation Textarea */}
      <textarea
        rows={2}
        className="form-input"
        value={transcript}
        onChange={(e) => { setTranscript(e.target.value); parseTranscript(e.target.value); }}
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
              <div key={k} style={{ color: '#B9CACB' }}>🔹 {k.replace(/_/g, ' ')}: <strong style={{ color: '#FFFFFF' }}>{String(v)}</strong></div>
            ))}
            {extractedData.labValues && Object.entries(extractedData.labValues).map(([k, v]) => (
              <div key={k} style={{ color: '#B9CACB' }}>🩸 {k.replace(/_/g, ' ')}: <strong style={{ color: '#FFFFFF' }}>{String(v)}</strong></div>
            ))}
            {extractedData.symptoms && extractedData.symptoms.length > 0 && (
              <div style={{ gridColumn: '1 / -1', color: '#B9CACB' }}>🩺 Symptoms: <strong style={{ color: '#FFFFFF' }}>{extractedData.symptoms.join(', ')}</strong></div>
            )}
          </div>
          <GlowButton variant="cyan" fullWidth onClick={handleApply} icon={<Check size={16} />} style={{ padding: '0.6rem', fontSize: '0.875rem' }}>
            Confirm &amp; Auto-Fill Screening Form
          </GlowButton>
        </div>
      )}
    </GlassCard>
  );
};
