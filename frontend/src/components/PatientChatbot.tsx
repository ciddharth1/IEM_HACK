import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  MessageCircle, X, Send, Mic, MicOff, Sparkles, Bot, User,
  AlertTriangle, Paperclip, RefreshCw, Wifi, WifiOff, CheckCircle2, ShieldAlert
} from 'lucide-react';
import { sendChatMessage, checkChatHealth, ChatMessage as ApiChatMessage } from '../api';

export type AiStatusState =
  | 'ONLINE'
  | 'OFFLINE'
  | 'BACKEND_UNAVAILABLE'
  | 'AI_UNAVAILABLE'
  | 'AI_ERROR'
  | 'AI_TIMEOUT'
  | 'AI_RATE_LIMIT'
  | 'CHECKING';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  attachmentUrl?: string;
  aiStatus?: AiStatusState;
  isError?: boolean;
  modelUsed?: string;
}

interface PatientChatbotProps {
  language: 'en' | 'hi';
}

// Local clinical guidance generator for genuine offline mode
function getLocalClinicalGuidance(userQuery: string, isHindi: boolean): string {
  const query = userQuery.toLowerCase();

  if (query.includes('sugar') || query.includes('diabet') || query.includes('मधुमेह') || query.includes('शुगर')) {
    return isHindi
      ? '🩺 [स्थानीय क्लिनिकल मार्गदर्शन]: सामान्य फास्टिंग ब्लड ग्लूकोज 70-100 mg/dL होता है। 126 mg/dL से अधिक होने पर मधुमेह का जोखिम रहता है। अत्यधिक प्यास लगना और बार-बार पेशाब आना मुख्य लक्षण हैं। आशा कार्यकर्ता मरीज को PHC जांच के लिए भेजें। (चिकित्सा निदान नहीं है)'
      : '🩺 [Local Clinical Guidance]: Normal fasting blood glucose is 70-100 mg/dL. Values above 126 mg/dL indicate diabetes risk. Symptoms include frequent urination & thirst. Please refer patient to PHC. (Not a medical diagnosis)';
  }

  if (query.includes('bp') || query.includes('hypertension') || query.includes('बीपी') || query.includes('रक्तचाप')) {
    return isHindi
      ? '🩺 [स्थानीय क्लिनिकल मार्गदर्शन]: सामान्य बीपी 120/80 mmHg होता है। सिस्टोलिक 140+ या डायस्टोलिक 90+ होने पर उच्च रक्तचाप का खतरा है। सिरदर्द और चक्कर आना इसके लक्षण हो सकते हैं। नजदीकी PHC में परामर्श लें।'
      : '🩺 [Local Clinical Guidance]: Normal Blood Pressure is 120/80 mmHg. Readings above 140/90 mmHg suggest hypertension. Symptoms include severe headaches or dizziness. Refer to PHC.';
  }

  if (query.includes('anemia') || query.includes('hb') || query.includes('खून') || query.includes('एनीमिया')) {
    return isHindi
      ? '🩺 [स्थानीय क्लिनिकल मार्गदर्शन]: महिलाओं में सामान्य Hb 12-15 g/dL होता है। 11 g/dL से कम एनीमिया है। थकान, कमजोरी और पीलापन इसके लक्षण हैं। आयरन-फॉलिक एसिड गोलियां और हरी पत्तेदार सब्जियां दें।'
      : '🩺 [Local Clinical Guidance]: Normal Hemoglobin for women is 12-15 g/dL. Hb below 11 g/dL indicates anemia. Provide Iron-Folic Acid (IFA) supplements & dietary advice.';
  }

  if (query.includes('screening') || query.includes('जांच') || query.includes('process')) {
    return isHindi
      ? '📋 [स्थानीय मार्गदर्शन] ASHA NCD जांच चरण:\n1. मरीज का नाम/ABHA दर्ज करें\n2. वाइटल्स मापें (BP, शुगर, BMI)\n3. लक्षण चेकलिस्ट भरें\n4. रिस्क स्कोर जांच कर आवश्यक होने पर PHC रेफर करें।'
      : '📋 [Local Guidance] ASHA Screening Process:\n1. Record Patient ABHA ID\n2. Measure Vitals (BP, Glucose, BMI)\n3. Complete Symptom Checklist\n4. Review Risk Score and refer to PHC.';
  }

  if (query.includes('phc') || query.includes('refer') || query.includes('रेफर')) {
    return isHindi
      ? '🚨 [स्थानीय मार्गदर्शन]: यदि बीपी > 140/90 mmHg, ग्लूकोज > 200 mg/dL, Hb < 10 g/dL या छाती में दर्द हो, तो तुरंत PHC (प्राथमिक स्वास्थ्य केंद्र) रेफरल जारी करें।'
      : '🚨 [Local Guidance]: Refer to PHC immediately if BP > 140/90 mmHg, Glucose > 200 mg/dL, Hb < 10 g/dL, or red-flag emergency symptoms are present.';
  }

  return isHindi
    ? '🩺 [स्थानीय क्लिनिकल मार्गदर्शन]: मैं स्वास्थ्यसेतु सहायक हूँ। इंटरनेट कनेक्ट न होने पर स्थानीय ज्ञानकोश से प्राथमिक स्वास्थ्य मार्गदर्शन प्रदान कर रहा हूँ। आपात स्थिति में 108 पर कॉल करें।'
    : '🩺 [Local Clinical Guidance]: SwasthyaSetu offline guidance mode active. For medical emergencies or severe symptoms, please call 108 or visit nearest PHC immediately.';
}

export const PatientChatbot: React.FC<PatientChatbotProps> = ({ language }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentAiStatus, setCurrentAiStatus] = useState<AiStatusState>('CHECKING');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: language === 'hi'
        ? 'नमस्ते! 🙏 मैं स्वास्थ्यसेतु AI स्वास्थ्य सहायिका हूँ। कोई भी स्वास्थ्य प्रश्न पूछें या लैब रिपोर्ट अपलोड करें।'
        : 'Hello! 🙏 I\'m SwasthyaSetu AI Assistant. Ask any health question or upload a lab report for quick analysis.',
      timestamp: new Date(),
      aiStatus: 'ONLINE',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isHindi = language === 'hi';

  // Real-time Connectivity & Health Verification
  const verifyHealth = useCallback(async () => {
    if (!navigator.onLine) {
      setCurrentAiStatus('OFFLINE');
      return;
    }

    setCurrentAiStatus('CHECKING');
    const health = await checkChatHealth();

    if (!health) {
      setCurrentAiStatus('BACKEND_UNAVAILABLE');
    } else if (!health.gemini_configured) {
      setCurrentAiStatus('AI_UNAVAILABLE');
    } else {
      setCurrentAiStatus('ONLINE');
    }
  }, []);

  useEffect(() => {
    verifyHealth();

    const handleOnline = () => {
      verifyHealth();
    };
    const handleOffline = () => {
      setCurrentAiStatus('OFFLINE');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [verifyHealth]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (textToSend: string, attachmentUrl?: string) => {
    const trimmedText = textToSend.trim();
    if ((!trimmedText && !attachmentUrl) || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmedText || (isHindi ? '📄 लैब रिपोर्ट अपलोड की गई' : '📄 Uploaded Lab Report'),
      timestamp: new Date(),
      attachmentUrl,
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    // If device is offline, route to local clinical guidance engine
    if (!navigator.onLine) {
      const offlineReply = getLocalClinicalGuidance(trimmedText, isHindi);
      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: offlineReply,
        timestamp: new Date(),
        aiStatus: 'OFFLINE',
      };
      setMessages([...updatedMessages, assistantMsg]);
      setIsLoading(false);
      return;
    }

    // Convert chat history for API
    const apiMessages: ApiChatMessage[] = updatedMessages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        content: m.content,
      }));

    const response = await sendChatMessage(apiMessages, isHindi ? 'hi' : 'en');

    let assistantMsg: ChatMessage;

    if (response.ai_status === 'ONLINE') {
      setCurrentAiStatus('ONLINE');
      assistantMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date(),
        aiStatus: 'ONLINE',
        modelUsed: response.model_used,
      };
    } else if (response.ai_status === 'AI_RATE_LIMIT') {
      setCurrentAiStatus('AI_RATE_LIMIT');
      assistantMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply || (isHindi ? 'एआई सेवा व्यस्त है। कृपया पुनः प्रयास करें।' : 'AI service busy. Please try again.'),
        timestamp: new Date(),
        aiStatus: 'AI_RATE_LIMIT',
        isError: true,
      };
    } else if (response.ai_status === 'AI_TIMEOUT') {
      setCurrentAiStatus('AI_TIMEOUT');
      assistantMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.reply || (isHindi ? 'एआई प्रतिक्रिया में देरी हो रही है।' : 'AI request timed out.'),
        timestamp: new Date(),
        aiStatus: 'AI_TIMEOUT',
        isError: true,
      };
    } else {
      // AI_UNAVAILABLE or AI_ERROR
      const isBackendDown = response.error_detail?.includes('fetch failed');
      const statusToSet = isBackendDown ? 'BACKEND_UNAVAILABLE' : 'AI_UNAVAILABLE';
      setCurrentAiStatus(statusToSet);

      const localFallback = getLocalClinicalGuidance(trimmedText, isHindi);
      assistantMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: `${response.reply}\n\n${localFallback}`,
        timestamp: new Date(),
        aiStatus: statusToSet,
        isError: true,
      };
    }

    setMessages([...updatedMessages, assistantMsg]);
    setIsLoading(false);
  };

  const handleRetry = (msgIndex: number) => {
    // Find previous user message
    let lastUserQuery = '';
    for (let i = msgIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserQuery = messages[i].content;
        break;
      }
    }
    if (!lastUserQuery) return;

    // Remove error message & retry
    const filteredMessages = messages.filter((_, idx) => idx !== msgIndex);
    setMessages(filteredMessages);
    handleSendMessage(lastUserQuery);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const ocrPrompt = isHindi
        ? `मैंने यह रिपोर्ट (${file.name}) अपलोड की है। कृपया इसके मुख्य परिणाम (BP, Sugar, Hb) और स्वास्थ्य जोखिम की व्याख्या करें।`
        : `I uploaded this report (${file.name}). Please summarize the key lab values (BP, Glucose, Hemoglobin) and health risk.`;

      handleSendMessage(ocrPrompt, dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const toggleVoice = () => {
    if (isListening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (_) {}
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setInput((prev) => prev + (isHindi ? ' (वॉइस इनपुट उपलब्ध नहीं)' : ' (Voice input unavailable)'));
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = isHindi ? 'hi-IN' : 'en-US';

      rec.onresult = (e: any) => {
        const transcript = e.results[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput((prev) => prev + (prev ? ' ' : '') + transcript);
        }
        setIsListening(false);
      };

      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch (_) {
      setIsListening(false);
    }
  };

  const quickActions = isHindi
    ? [
        { label: '🩺 मधुमेह लक्षण', text: 'मधुमेह और उच्च बीपी के क्या लक्षण हैं?' },
        { label: '📋 NCD जांच', text: 'ASHA के लिए NCD स्क्रीनिंग प्रक्रिया बताइए।' },
        { label: '📄 रिपोर्ट विश्लेषण', text: 'लैब रिपोर्ट की व्याख्या कैसे करें?' },
      ]
    : [
        { label: '🩺 Symptoms', text: 'What are common symptoms of diabetes and high BP?' },
        { label: '📋 Screening', text: 'Explain the NCD screening procedure for ASHA workers.' },
        { label: '📄 Report Guide', text: 'How to interpret patient lab reports?' },
      ];

  // Status Badge Rendering Helper
  const renderStatusBadge = () => {
    switch (currentAiStatus) {
      case 'ONLINE':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '12px', background: 'rgba(34, 197, 94, 0.15)', border: '1px solid rgba(34, 197, 94, 0.35)', color: '#4ADE80', fontSize: '0.65rem', fontWeight: 600 }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22C55E', boxShadow: '0 0 8px #22C55E' }} />
            ONLINE AI
          </span>
        );
      case 'OFFLINE':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '12px', background: 'rgba(249, 115, 22, 0.15)', border: '1px solid rgba(249, 115, 22, 0.35)', color: '#FB923C', fontSize: '0.65rem', fontWeight: 600 }}>
            <WifiOff size={10} color="#FB923C" />
            OFFLINE MODE
          </span>
        );
      case 'BACKEND_UNAVAILABLE':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '12px', background: 'rgba(234, 179, 8, 0.15)', border: '1px solid rgba(234, 179, 8, 0.35)', color: '#FACC15', fontSize: '0.65rem', fontWeight: 600 }}>
            <AlertTriangle size={10} color="#FACC15" />
            BACKEND OFFLINE
          </span>
        );
      case 'AI_UNAVAILABLE':
      case 'AI_RATE_LIMIT':
      case 'AI_TIMEOUT':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '12px', background: 'rgba(234, 179, 8, 0.15)', border: '1px solid rgba(234, 179, 8, 0.35)', color: '#FACC15', fontSize: '0.65rem', fontWeight: 600 }}>
            <ShieldAlert size={10} color="#FACC15" />
            AI UNAVAILABLE
          </span>
        );
      case 'CHECKING':
      default:
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '2px 8px', borderRadius: '12px', background: 'rgba(156, 163, 175, 0.15)', border: '1px solid rgba(156, 163, 175, 0.35)', color: '#9CA3AF', fontSize: '0.65rem', fontWeight: 600 }}>
            <RefreshCw size={10} className="animate-spin" color="#9CA3AF" />
            CHECKING...
          </span>
        );
    }
  };

  return (
    <>
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Health Assistant"
          style={{
            position: 'fixed',
            bottom: '5.5rem',
            right: '1.25rem',
            width: '58px',
            height: '58px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #00DCE6, #7B61FF)',
            border: 'none',
            color: '#FFFFFF',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 24px rgba(0, 220, 230, 0.45), 0 0 40px rgba(123, 97, 255, 0.2)',
            zIndex: 9999,
            transition: 'transform 0.2s ease',
          }}
        >
          <Sparkles size={26} />
        </button>
      )}

      {/* Chatbot Window */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: '5.5rem',
            right: '1.25rem',
            width: '400px',
            maxWidth: 'calc(100vw - 2rem)',
            height: '560px',
            maxHeight: 'calc(100vh - 7rem)',
            borderRadius: '20px',
            background: 'rgba(15, 23, 30, 0.96)',
            backdropFilter: 'blur(24px)',
            border: '1px solid rgba(0, 220, 230, 0.25)',
            boxShadow: '0 8px 48px rgba(0, 0, 0, 0.6), 0 0 60px rgba(0, 220, 230, 0.15)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            zIndex: 10000,
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '0.875rem 1rem',
              background: 'linear-gradient(135deg, rgba(0, 220, 230, 0.2), rgba(123, 97, 255, 0.15))',
              borderBottom: '1px solid rgba(0, 220, 230, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #00DCE6, #7B61FF)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bot size={22} color="#FFF" />
              </div>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {isHindi ? 'स्वास्थ्यसेतु AI' : 'SwasthyaSetu AI'}
                  {renderStatusBadge()}
                </div>
                <div style={{ fontSize: '0.7rem', color: '#00DCE6', fontWeight: 600 }}>
                  {isHindi ? 'स्वास्थ्य सहायिका + रिपोर्ट स्कैनर' : 'Health Copilot + Lab OCR'}
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: 'none',
                borderRadius: '10px',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#798A8B',
                cursor: 'pointer',
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Clinical Safety Banner */}
          <div
            style={{
              padding: '0.4rem 0.75rem',
              background: 'rgba(255, 183, 77, 0.08)',
              borderBottom: '1px solid rgba(255, 183, 77, 0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.675rem',
              color: '#FFB74D',
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={12} />
            {isHindi ? 'चिकित्सा सलाह नहीं है। गंभीर मामलों में PHC जाएं।' : 'Not a medical diagnosis. Visit nearest PHC for serious cases.'}
          </div>

          {/* Chat Messages */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '0.875rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
            }}
          >
            {messages.map((msg, index) => (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  gap: '0.5rem',
                  alignItems: 'flex-end',
                }}
              >
                {msg.role === 'assistant' && (
                  <div
                    style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: '8px',
                      background: msg.aiStatus === 'OFFLINE'
                        ? 'rgba(249, 115, 22, 0.2)'
                        : 'linear-gradient(135deg, rgba(0, 220, 230, 0.2), rgba(123, 97, 255, 0.15))',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Bot size={14} color={msg.aiStatus === 'OFFLINE' ? '#FB923C' : '#00DCE6'} />
                  </div>
                )}
                <div
                  style={{
                    maxWidth: '84%',
                    padding: '0.625rem 0.875rem',
                    borderRadius: msg.role === 'user' ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                    background: msg.role === 'user'
                      ? 'linear-gradient(135deg, rgba(0, 220, 230, 0.2), rgba(123, 97, 255, 0.15))'
                      : msg.isError
                        ? 'rgba(239, 68, 68, 0.1)'
                        : 'rgba(255, 255, 255, 0.05)',
                    border: msg.role === 'user'
                      ? '1px solid rgba(0, 220, 230, 0.25)'
                      : msg.isError
                        ? '1px solid rgba(239, 68, 68, 0.3)'
                        : '1px solid rgba(255, 255, 255, 0.08)',
                    fontSize: '0.8125rem',
                    lineHeight: '1.5',
                    color: '#E0E8E9',
                    wordBreak: 'break-word',
                  }}
                >
                  {msg.attachmentUrl && (
                    <div style={{ marginBottom: '6px', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(0,220,230,0.3)' }}>
                      <img src={msg.attachmentUrl} alt="Attached Lab Report" style={{ width: '100%', maxHeight: '120px', objectFit: 'cover' }} />
                    </div>
                  )}
                  <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>

                  {/* Retry Action for Errors */}
                  {msg.isError && (
                    <button
                      onClick={() => handleRetry(index)}
                      style={{
                        marginTop: '8px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: 'rgba(0, 220, 230, 0.15)',
                        border: '1px solid rgba(0, 220, 230, 0.3)',
                        color: '#00DCE6',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <RefreshCw size={12} />
                      {isHindi ? 'पुनः प्रयास करें (Retry)' : 'Retry'}
                    </button>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '26px', height: '26px', borderRadius: '8px', background: 'rgba(0, 220, 230, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Bot size={14} color="#00DCE6" className="animate-spin" />
                </div>
                <div style={{ padding: '0.5rem 0.75rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', fontSize: '0.8rem', color: '#00DCE6' }}>
                  {isHindi ? 'एआई सोच रहा है...' : 'AI is processing...'}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Action Chips */}
          <div style={{ padding: '0.4rem 0.75rem', display: 'flex', gap: '0.375rem', overflowX: 'auto', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            {quickActions.map((action, i) => (
              <button
                key={i}
                onClick={() => handleSendMessage(action.text)}
                style={{
                  padding: '0.3rem 0.6rem',
                  background: 'rgba(0, 220, 230, 0.08)',
                  border: '1px solid rgba(0, 220, 230, 0.2)',
                  borderRadius: '16px',
                  color: '#00F2FE',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {action.label}
              </button>
            ))}
          </div>

          {/* Input Area */}
          <div
            style={{
              padding: '0.625rem 0.75rem',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              gap: '0.375rem',
              alignItems: 'center',
              background: 'rgba(0, 0, 0, 0.25)',
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              title={isHindi ? 'लैब रिपोर्ट / पर्चा अपलोड करें' : 'Attach Lab Report or Prescription'}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background: 'rgba(0, 220, 230, 0.1)',
                border: '1px solid rgba(0, 220, 230, 0.25)',
                color: '#00DCE6',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Paperclip size={16} />
            </button>

            <button
              onClick={toggleVoice}
              title={isListening ? 'Stop mic' : 'Voice input'}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background: isListening ? 'rgba(255, 100, 100, 0.2)' : 'rgba(0, 220, 230, 0.1)',
                border: isListening ? '1px solid rgba(255, 100, 100, 0.4)' : '1px solid rgba(0, 220, 230, 0.25)',
                color: isListening ? '#FF6464' : '#00DCE6',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {isListening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage(input); }}
              placeholder={isHindi ? 'प्रश्न पूछें या रिपोर्ट भेजें...' : 'Ask a question or upload report...'}
              disabled={isLoading}
              style={{
                flex: 1,
                padding: '0.45rem 0.65rem',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '10px',
                color: '#FFFFFF',
                fontSize: '0.8rem',
                outline: 'none',
              }}
            />

            <button
              onClick={() => handleSendMessage(input)}
              disabled={isLoading || !input.trim()}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background: input.trim() ? 'linear-gradient(135deg, #00DCE6, #7B61FF)' : 'rgba(255,255,255,0.05)',
                border: 'none',
                color: input.trim() ? '#FFFFFF' : '#798A8B',
                cursor: input.trim() ? 'pointer' : 'default',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
