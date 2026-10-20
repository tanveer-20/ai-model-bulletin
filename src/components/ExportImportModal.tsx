import { useState, useRef } from 'react';
import { X, Download, Upload, CheckCircle2, FileJson } from 'lucide-react';
import type { UserPersonalData, ModelEntry } from '../types/model';
import { exportUserDataJSON, importUserDataJSON } from '../services/storage';

interface ExportImportModalProps {
  onClose: () => void;
  userData: UserPersonalData;
  allModels: ModelEntry[];
  onImportSuccess: (data: UserPersonalData) => void;
}

export const ExportImportModal: React.FC<ExportImportModalProps> = ({
  onClose,
  userData,
  allModels,
  onImportSuccess
}) => {
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    const json = exportUserDataJSON(userData, allModels);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `frontier-radar-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const result = importUserDataJSON(content);
      if (result.data) {
        onImportSuccess(result.data);
        setImportStatus(
          result.rejectedModels > 0
            ? `Backup restored — ${result.rejectedModels} unusable model${result.rejectedModels === 1 ? '' : 's'} skipped.`
            : 'Backup restored successfully!'
        );
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setImportStatus(result.reason ?? 'The backup could not be read.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content animate-slide-up" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <FileJson size={18} style={{ color: 'var(--accent-blue)' }} />
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Personal Data Backup & Restore</h3>
          </div>
          <button className="action-icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            All your saved models, custom evaluation notes, ratings, and custom-added models are stored privately in your browser’s LocalStorage. You can export or import your data anytime.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-amber)' }}>{userData.bookmarks.length}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Bookmarked</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-blue)' }}>{Object.keys(userData.notes).length}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Personal Notes</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-emerald)' }}>{userData.customModels.length}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Custom Drops</div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button className="btn-primary" onClick={handleExport} style={{ justifyContent: 'center', padding: '0.65rem 1rem' }}>
              <Download size={16} />
              <span>Export & Download Backup (.JSON)</span>
            </button>

            <input
              type="file"
              accept=".json"
              ref={fileInputRef}
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />

            <button
              className="btn-secondary"
              onClick={() => fileInputRef.current?.click()}
              style={{ justifyContent: 'center', padding: '0.65rem 1rem' }}
            >
              <Upload size={16} />
              <span>Import & Restore Backup</span>
            </button>
          </div>

          {importStatus && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: importStatus.includes('success') ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
              <CheckCircle2 size={16} />
              <span>{importStatus}</span>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
