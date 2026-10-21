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
          <div className="u-flex u-items-center u-gap-2">
            <FileJson size={18} className="u-accent" />
            <h3 className="u-text-xl u-bold">Personal Data Backup & Restore</h3>
          </div>
          <button className="action-icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p className="u-text-s u-secondary">
            All your saved models, custom evaluation notes, ratings, and custom-added models are stored privately in your browser’s LocalStorage. You can export or import your data anytime.
          </p>

          <div className="u-grid u-gap-3 u-p-4 u-radius-md u-border" style={{ gridTemplateColumns: 'repeat(3, 1fr)', background: 'var(--bg-secondary)' }}>
            <div className="u-center-text">
              <div className="u-text-2xl u-heavy u-amber">{userData.bookmarks.length}</div>
              <div className="u-text-xs u-muted">Bookmarked</div>
            </div>
            <div className="u-center-text">
              <div className="u-text-2xl u-heavy u-accent">{Object.keys(userData.notes).length}</div>
              <div className="u-text-xs u-muted">Personal Notes</div>
            </div>
            <div className="u-center-text">
              <div className="u-text-2xl u-heavy u-emerald">{userData.customModels.length}</div>
              <div className="u-text-xs u-muted">Custom Drops</div>
            </div>
          </div>

          <div className="u-flex u-column u-gap-3">
            <button className="btn-primary u-center" onClick={handleExport}  style={{ padding: '0.65rem 1rem' }}>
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
              className="btn-secondary u-center"
              onClick={() => fileInputRef.current?.click()}
               style={{ padding: '0.65rem 1rem' }}
            >
              <Upload size={16} />
              <span>Import & Restore Backup</span>
            </button>
          </div>

          {importStatus && (
            <div className="u-flex u-items-center u-gap-2 u-text-s" style={{ color: importStatus.includes('success') ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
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
