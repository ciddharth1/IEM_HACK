import React, { useState } from 'react';
import { RefreshCw, CheckCircle2, AlertTriangle, CloudOff, Database, Server, X, Play, Trash2 } from 'lucide-react';
import { db, LocalSyncQueue } from '../db';
import { useLiveQuery } from 'dexie-react-hooks';
import { syncOfflineData, isOnline } from '../api';
import { GlowButton } from './ui/GlowButton';
import { StatusBadge } from './ui/StatusBadge';

interface SyncCentreModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SyncCentreModal: React.FC<SyncCentreModalProps> = ({ isOpen, onClose }) => {
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ synced: number; failed: number } | null>(null);

  const queueItems = useLiveQuery(() => db.syncQueue.toArray(), []) || [];
  const online = isOnline();

  if (!isOpen) return null;

  const handleManualSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await syncOfflineData();
      setSyncResult(res);
    } catch (e) {
      console.error('Manual sync failed:', e);
    } finally {
      setSyncing(false);
    }
  };

  const handleClearQueue = async () => {
    if (window.confirm('Are you sure you want to clear the pending sync queue?')) {
      await db.syncQueue.clear();
    }
  };

  const patientCount = queueItems.filter((i) => i.entity_type === 'Patient').length;
  const screeningCount = queueItems.filter((i) => i.entity_type === 'Screening').length;

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '640px', width: '92%' }}>
        {/* Modal Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(0, 220, 230, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Database size={22} color="#00DCE6" />
            </div>
            <div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFFFFF' }}>
                Offline Data Sync Centre
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#94A3B8' }}>IndexedDB Sync Engine & Queue Inspector</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}>
            <X size={20} />
          </button>
        </div>

        {/* Status Bar */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '14px', padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8', fontWeight: 600, marginBottom: '0.375rem' }}>Network Connectivity</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <StatusBadge variant={online ? 'success' : 'warning'} label={online ? 'Connected to Cloud Gateway' : 'Offline / Low Bandwidth'} />
            </div>
          </div>

          <div style={{ background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '14px', padding: '1rem' }}>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8', fontWeight: 600, marginBottom: '0.375rem' }}>Pending Sync Queue</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: queueItems.length > 0 ? '#F59E0B' : '#10B981' }}>
              {queueItems.length} <span style={{ fontSize: '0.875rem', color: '#94A3B8', fontWeight: 500 }}>records pending</span>
            </div>
          </div>
        </div>

        {/* Queue Breakdown Stats */}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <div style={{ flex: 1, background: 'rgba(255, 255, 255, 0.03)', borderRadius: '10px', padding: '0.75rem', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Patients Created</div>
            <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#00DCE6' }}>{patientCount}</div>
          </div>
          <div style={{ flex: 1, background: 'rgba(255, 255, 255, 0.03)', borderRadius: '10px', padding: '0.75rem', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Screenings Executed</div>
            <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#3B82F6' }}>{screeningCount}</div>
          </div>
        </div>

        {/* Sync Feedback Alert */}
        {syncResult && (
          <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '12px', padding: '0.875rem', marginBottom: '1.25rem', color: '#34D399', fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={18} />
            <span>Sync Complete: {syncResult.synced} item(s) successfully pushed to PHC server gateway. Failed: {syncResult.failed}</span>
          </div>
        )}

        {/* Queue Items List */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#CBD5E1', marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>IndexedDB Queue Contents</span>
            {queueItems.length > 0 && (
              <button onClick={handleClearQueue} style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Trash2 size={12} /> Clear Queue
              </button>
            )}
          </div>

          <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {queueItems.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B', background: 'rgba(15, 23, 42, 0.4)', borderRadius: '12px', border: '1px stroke rgba(255,255,255,0.05)' }}>
                <CheckCircle2 size={32} color="#10B981" style={{ margin: '0 auto 0.5rem auto', opacity: 0.8 }} />
                <div style={{ fontSize: '0.875rem', color: '#E2E8F0', fontWeight: 600 }}>Sync Queue Empty</div>
                <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>All local health worker records are synchronized with central PHC database</div>
              </div>
            ) : (
              queueItems.map((item: LocalSyncQueue) => (
                <div key={item.id} style={{ background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '10px', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: item.entity_type === 'Patient' ? 'rgba(0, 220, 230, 0.15)' : 'rgba(59, 130, 246, 0.15)', color: item.entity_type === 'Patient' ? '#00DCE6' : '#60A5FA', marginRight: '0.5rem' }}>
                      {item.entity_type}
                    </span>
                    <span style={{ fontSize: '0.8125rem', color: '#F8FAFC', fontWeight: 600 }}>
                      {item.payload.name || item.payload.patient_name || item.entity_id}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                    {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sync Trigger Actions */}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '0.625rem 1.25rem', borderRadius: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#CBD5E1', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
            Close Inspector
          </button>

          <GlowButton onClick={handleManualSync} disabled={syncing || !online || queueItems.length === 0} style={{ padding: '0.625rem 1.25rem', fontSize: '0.875rem', fontWeight: 800 }}>
            {syncing ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <RefreshCw size={16} className="spin" /> Syncing Queue...
              </span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Play size={16} /> Sync Queue Now ({queueItems.length})
              </span>
            )}
          </GlowButton>
        </div>
      </div>
    </div>
  );
};
