import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { Dialog } from './Dialog';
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
  onImportSuccess,
}) => {
  const [outcome, setOutcome] = useState<{ ok: boolean; text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const download = () => {
    const blob = new Blob([exportUserDataJSON(userData, allModels)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `frontier-radar-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const restore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const chosen = input.files?.[0];
    if (!chosen) return;
    const content = await chosen.text().catch(() => '');
    // Cleared so the same file can be chosen again after it is corrected.
    input.value = '';

    const { data, rejectedModels, reason } = importUserDataJSON(content);
    if (!data) {
      setOutcome({ ok: false, text: reason ?? 'The backup could not be read.' });
      return;
    }
    onImportSuccess(data);
    setOutcome({
      ok: true,
      text:
        rejectedModels > 0
          ? `Backup restored. ${rejectedModels} damaged ${rejectedModels === 1 ? 'release was' : 'releases were'} left out.`
          : 'Backup restored.',
    });
  };

  return (
    <Dialog title="Back up and restore" onClose={onClose}>
      <div className="form">
        <p>
          What you save here is kept in this browser and nowhere else. A backup file lets you move it or keep a copy.
        </p>
        <dl className="tally">
          <div>
            <dt>Saved</dt>
            <dd>{userData.bookmarks.length}</dd>
          </div>
          <div>
            <dt>Notes</dt>
            <dd>{Object.keys(userData.notes).length}</dd>
          </div>
          <div>
            <dt>Added by you</dt>
            <dd>{userData.customModels.length}</dd>
          </div>
        </dl>
        <button type="button" className="btn btn-main" onClick={download}>
          <Download aria-hidden="true" />
          Download a backup
        </button>
        <button type="button" className="btn" onClick={() => file.current?.click()}>
          <Upload aria-hidden="true" />
          Restore from a file
        </button>
        <input ref={file} type="file" accept=".json" hidden onChange={restore} aria-label="Backup file" />
        <p>Restoring replaces everything saved in this browser now.</p>
        <div role="status">{outcome && <p className={outcome.ok ? 'form-good' : 'form-error'}>{outcome.text}</p>}</div>
      </div>
    </Dialog>
  );
};
