import React from 'react';
import { BarChart2, MapPin } from 'lucide-react';

interface AnalyticsViewProps {
  language: 'en' | 'hi';
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ language }) => {
  const villageStats = [
    { name: 'Rampur (रामपुर)', total: 42, highRisk: 11, modRisk: 18, topDisease: 'Anemia & Diabetes' },
    { name: 'Chandpur (चांदपुर)', total: 35, highRisk: 6, modRisk: 12, topDisease: 'Hypertension' },
    { name: 'Belwa (बेलवा)', total: 28, highRisk: 9, modRisk: 10, topDisease: 'Cardiovascular Risk' },
  ];

  const diseasePrevalence = [
    { disease: 'Anemia (एनीमिया)', pct: 41, count: 43, color: '#ef4444' },
    { disease: 'Diabetes (मधुमेह)', pct: 32, count: 34, color: '#f59e0b' },
    { disease: 'Hypertension (उच्च रक्तचाप)', pct: 28, count: 29, color: '#3b82f6' },
    { disease: 'CVD (हृदय रोग)', pct: 15, count: 16, color: '#ec4899' },
  ];

  return (
    <div style={{ padding: '20px 16px', maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BarChart2 style={{ color: '#14b8a6' }} />
          <span>{language === 'hi' ? 'ग्रामीण जन-स्वास्थ्य विश्लेषण एवं हीटमैप' : 'Rural Population Risk & Heatmap Analytics'}</span>
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '2px' }}>
          {language === 'hi'
            ? 'वाराणसी ब्लॉक के गांवों में शुरुआती रोग प्रसार का रीयल-टाइम डेटा'
            : 'Real-time epidemiological screening insights across Varanasi rural clusters.'}
        </p>
      </div>

      {/* Disease Prevalence Cards */}
      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '14px' }}>
        {language === 'hi' ? 'रोग प्रसार दर (Disease Prevalence)' : 'Disease Prevalence Distribution'}
      </h3>
      <div className="grid-2" style={{ marginBottom: '24px' }}>
        {diseasePrevalence.map((d, idx) => (
          <div key={idx} className="glass-card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{d.disease}</span>
              <span style={{ fontWeight: 800, color: d.color, fontSize: '1.1rem' }}>{d.pct}%</span>
            </div>
            <div style={{ height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '99px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${d.pct}%`, background: d.color }} />
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              {d.count} screening cases identified
            </div>
          </div>
        ))}
      </div>

      {/* Village Risk Heatmap Table */}
      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '14px' }}>
        {language === 'hi' ? 'गांव-वार उच्च-जोखिम मैप' : 'Village-wise High-Risk Heatmap'}
      </h3>
      <div className="glass-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {villageStats.map((v, idx) => (
            <div
              key={idx}
              style={{
                padding: '14px',
                background: 'rgba(15,23,42,0.4)',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: 'white', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={16} style={{ color: '#14b8a6' }} />
                  <span>{v.name}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Top Risk Concern: <strong style={{ color: '#f59e0b' }}>{v.topDisease}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <span className="badge-risk-high">{v.highRisk} High Risk</span>
                <span className="badge-risk-mod">{v.modRisk} Moderate</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Total: {v.total}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
