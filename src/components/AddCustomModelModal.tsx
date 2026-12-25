import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Dialog } from './Dialog';
import type { ModelEntry } from '../types/model';
import type { Measurement } from '../domain/types';
import { cleanPriceNumber } from '../utils/formatters';
import { creatorIdForName, getCreator } from '../domain/creators';
import { longDate } from '../domain/catalog/present';

interface AddCustomModelModalProps {
  onClose: () => void;
  onAddModel: (model: ModelEntry) => void;
}

const LABS: [value: string, label: string][] = [
  ['Google', 'Google'],
  ['Anthropic', 'Anthropic'],
  ['OpenAI', 'OpenAI'],
  ['DeepSeek', 'DeepSeek'],
  ['xAI', 'xAI'],
  ['Alibaba', 'Alibaba'],
  ['Meta', 'Meta'],
  ['Moonshot', 'Moonshot AI'],
  ['Mistral', 'Mistral AI'],
  ['Microsoft', 'Microsoft'],
  ['Community', 'Another lab'],
];

const today = () => {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
};

const EMPTY = {
  name: '',
  lab: 'Google',
  released: '',
  predecessor: '',
  headline: '',
  change: '',
  stance: '',
  context: '',
  licence: '',
  input: '',
  output: '',
  freeDetails: '',
  sweBench: '',
  math500: '',
  elo: '',
  link: '',
};

type Draft = typeof EMPTY;

/**
 * The entry holds what the reader wrote and nothing else: a field left blank
 * stays unknown rather than being filled with a plausible value.
 */
function toEntry(draft: Draft, isFree: boolean): ModelEntry {
  // Resolved through the registry, so a release added here is filed under the
  // same lab as the same release seen elsewhere.
  const creator = getCreator(creatorIdForName(draft.lab));
  const id = `${Date.now()}`;
  const price = (text: string) => (text ? cleanPriceNumber(Number(text)) : null);
  const score = (text: string, label: string): Measurement | undefined =>
    text ? { value: Number(text), source: 'Your own figure', label } : undefined;
  const contextWindowTokens = Number(draft.context) || 0;

  return {
    id: `custom-${id}`,
    stableId: `custom:${id}`,
    name: draft.name.trim(),
    creator: creator.displayName,
    creatorLogoColor: creator.color,
    version: '',
    releaseDate: draft.released,
    releaseDateFormatted: longDate(new Date(`${draft.released}T00:00`)),
    predecessor: draft.predecessor.trim(),
    badge: 'Added by you',
    categories: [],
    headline: draft.headline.trim(),
    summaryPoints: [],
    beatsPredecessor: { highlight: draft.change.trim(), keyGains: [], benchmarkDelta: '' },
    competesWithFrontier: { stance: draft.stance.trim(), vsAnthropic: '', vsOpenAI: '', keyDifferentiator: '' },
    specs: {
      parameters: '',
      architecture: '',
      contextWindowTokens,
      contextWindowDisplay: contextWindowTokens ? `${contextWindowTokens.toLocaleString('en-US')} tokens` : '',
      maxOutputTokens: 0,
      reasoningCapability: 'Standard',
      modality: '',
      license: draft.licence.trim(),
    },
    pricing: {
      inputPer1M: price(draft.input),
      outputPer1M: price(draft.output),
      isFreeTier: isFree || (price(draft.input) === 0 && price(draft.output) === 0),
      freeTierDetails: isFree ? draft.freeDetails.trim() : '',
    },
    benchmarks: {
      sweBench: score(draft.sweBench, 'SWE-bench Verified'),
      math500: score(draft.math500, 'MATH-500'),
      chatbotArenaElo: score(draft.elo, 'Chatbot Arena Elo'),
    },
    strengths: [],
    weaknesses: [],
    bestFor: [],
    links: { playground: draft.link.trim() || undefined },
    isUserAdded: true,
  };
}

export const AddCustomModelModal: React.FC<AddCustomModelModalProps> = ({ onClose, onAddModel }) => {
  const [draft, setDraft] = useState<Draft>(() => ({ ...EMPTY, released: today() }));
  const [isFree, setIsFree] = useState(false);
  const labId = useId();

  const bind = (key: keyof Draft) => ({
    className: 'input',
    value: draft[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft((current) => ({ ...current, [key]: event.target.value })),
  });
  const percent = { type: 'number', step: 'any', min: 0, max: 100, inputMode: 'decimal' } as const;
  const amount = { type: 'number', step: 'any', min: 0, inputMode: 'decimal' } as const;

  return (
    <Dialog title="Add a release" onClose={onClose} maxWidth={640}>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.name.trim()) return;
          onAddModel(toEntry(draft, isFree));
          onClose();
        }}
      >
        <p>Only the name and date are needed. Anything you leave out is shown as not published.</p>
        <label className="field">
          <span>Name</span>
          <input {...bind('name')} required data-autofocus autoComplete="off" />
        </label>
        <div className="form-pair">
          <div className="field">
            <span id={labId}>Lab</span>
            <span className="select select-block">
              <select
                aria-labelledby={labId}
                value={draft.lab}
                onChange={(event) => setDraft((current) => ({ ...current, lab: event.target.value }))}
              >
                {LABS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" />
            </span>
          </div>
          <label className="field">
            <span>Released</span>
            <input {...bind('released')} type="date" max={today()} required />
          </label>
        </div>
        <label className="field">
          <span>What it is, in a sentence</span>
          <input {...bind('headline')} />
        </label>

        <h3>Price, in dollars per million tokens</h3>
        <div className="form-pair">
          <label className="field">
            <span>Input</span>
            <input {...bind('input')} {...amount} required={draft.output !== ''} />
          </label>
          <label className="field">
            <span>Output</span>
            <input {...bind('output')} {...amount} required={draft.input !== ''} />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={isFree} onChange={(event) => setIsFree(event.target.checked)} />
          There is a free way to use it
        </label>
        {isFree && (
          <label className="field">
            <span>Where it is free</span>
            <input {...bind('freeDetails')} />
          </label>
        )}

        <h3>Scores and size</h3>
        <div className="form-pair">
          <label className="field">
            <span>SWE-bench Verified, %</span>
            <input {...bind('sweBench')} {...percent} />
          </label>
          <label className="field">
            <span>MATH-500, %</span>
            <input {...bind('math500')} {...percent} />
          </label>
          <label className="field">
            <span>Chatbot Arena Elo</span>
            <input {...bind('elo')} {...amount} />
          </label>
          <label className="field">
            <span>Context window, in tokens</span>
            <input {...bind('context')} type="number" min={1} step={1} inputMode="numeric" placeholder="128000" />
          </label>
        </div>

        <h3>How it compares</h3>
        <div className="form-pair">
          <label className="field">
            <span>Replaces</span>
            <input {...bind('predecessor')} />
          </label>
          <label className="field">
            <span>Licence</span>
            <input {...bind('licence')} />
          </label>
        </div>
        <label className="field">
          <span>What changed from the last one</span>
          <textarea {...bind('change')} />
        </label>
        <label className="field">
          <span>How it stands against other labs</span>
          <textarea {...bind('stance')} />
        </label>
        <label className="field">
          <span>Link to try it</span>
          <input {...bind('link')} type="url" placeholder="https://" />
        </label>

        <div className="form-foot">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-main">
            Add release
          </button>
        </div>
      </form>
    </Dialog>
  );
};
