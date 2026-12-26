import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUpRight, Bookmark, Check, GitCompare, Star, X } from 'lucide-react';
import type { ModelEntry } from '../types/model';
import { contextLabel, dollars, knownSpecs, longDate, priceOf, releaseDay, shortDate } from '../domain/catalog/present';
import { rangeText, scoreGroups, settingLabel, sourceText, type ScoreLine } from '../domain/scores/present';
import { ModelLogo } from './BrandMark';
import './ReleaseSheet.css';

interface ReleaseSheetProps {
  model: ModelEntry;
  allModels: ModelEntry[];
  isBookmarked: boolean;
  isComparing: boolean;
  userNote?: { note: string; rating?: number; customTags?: string[]; updatedAt: string };
  onClose: () => void;
  onToggleBookmark: (id: string) => void;
  onToggleCompare: (id: string) => void;
  /** Put exactly these releases side by side. */
  onCompareWith: (ids: string[]) => void;
  onSaveNote: (id: string, note: string, rating: number, tags: string[]) => void;
  onOpenModel: (id: string) => void;
}

const LINKS: [keyof ModelEntry['links'], string][] = [
  ['announcement', 'Announcement'],
  ['playground', 'Try it'],
  ['apiDocs', 'API docs'],
  ['huggingFace', 'Hugging Face'],
  ['openRouter', 'OpenRouter'],
  ['paper', 'Paper'],
];

/** The releases the editorial comparisons were written against. */
const RIVALS = [
  { id: 'claude-fable-5', field: 'vsAnthropic', title: 'Against Claude Fable 5', own: 'Within Anthropic’s line-up' },
  { id: 'gpt-5-6-sol', field: 'vsOpenAI', title: 'Against GPT-5.6 Sol', own: 'Within OpenAI’s line-up' },
] as const;

/** Several runs of one benchmark are dated by the latest. */
const newest = (lines: ScoreLine[]) =>
  lines.reduce((latest, line) => ((line.date ?? '') > (latest.date ?? '') ? line : latest));

const isPhone = () => window.matchMedia('(max-width: 760px)').matches;
const mediumOffset = () => window.innerHeight * 0.36;

const Points: React.FC<{ title: string; items?: string[] }> = ({ title, items }) =>
  items?.length ? (
    <>
      <h3>{title}</h3>
      <ul className="points">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </>
  ) : null;

function Notes({ model, userNote, onSaveNote }: Pick<ReleaseSheetProps, 'model' | 'userNote' | 'onSaveNote'>) {
  const [text, setText] = useState(userNote?.note ?? '');
  const [rating, setRating] = useState(userNote?.rating ?? 0);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (!isSaved) return;
    const timer = window.setTimeout(() => setIsSaved(false), 2500);
    return () => window.clearTimeout(timer);
  }, [isSaved]);

  return (
    <>
      <h3 id="note-title">Your notes</h3>
      <textarea
        className="input note"
        aria-labelledby="note-title"
        placeholder="What did you find when you tried it? Only you can see this."
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="note-foot">
        <div className="stars" role="group" aria-label="Your rating">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              className="icon-btn"
              aria-label={`${star} out of 5`}
              aria-pressed={star <= rating}
              onClick={() => setRating(star === rating ? 0 : star)}
            >
              <Star className="fills" aria-hidden="true" />
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => {
            onSaveNote(model.id, text, rating, userNote?.customTags ?? []);
            setIsSaved(true);
          }}
        >
          {isSaved ? 'Saved' : 'Save note'}
        </button>
        <span className="vh" role="status">
          {isSaved ? 'Note saved' : ''}
        </span>
      </div>
    </>
  );
}

/**
 * One release, on a sheet over the page it was opened from.
 *
 * On a wide screen it is a centred panel. On a phone it rests half way up,
 * so the list stays in sight, and is pulled to full height, pushed down to
 * dismiss, or closed with its button.
 */
export const ReleaseSheet: React.FC<ReleaseSheetProps> = ({
  model,
  allModels,
  isBookmarked,
  isComparing,
  userNote,
  onClose,
  onToggleBookmark,
  onToggleCompare,
  onCompareWith,
  onSaveNote,
  onOpenModel,
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [detent, setDetent] = useState<'medium' | 'large'>(() => (isPhone() ? 'medium' : 'large'));
  const grip = useRef<{ y: number; from: number; at: number; time: number } | null>(null);
  const dragged = useRef(false);
  const latest = useRef({ onClose, detent });
  latest.current = { onClose, detent };

  useLayoutEffect(() => {
    const element = dialog.current!;
    const cameFrom = document.activeElement;
    element.showModal();
    document.documentElement.classList.add('is-locked');
    return () => {
      element.close();
      document.documentElement.classList.remove('is-locked');
      if (cameFrom instanceof HTMLElement && cameFrom.isConnected) cameFrom.focus({ preventScroll: true });
    };
  }, []);

  // Another release on the same sheet starts at its own top.
  useLayoutEffect(() => {
    body.current?.scrollTo(0, 0);
    // The link that was pressed went with the release it belonged to.
    if (document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
  }, [model.id]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const held = grip.current;
      if (!held || !dialog.current) return;
      const distance = event.clientY - held.y;
      if (Math.abs(distance) > 5) dragged.current = true;
      if (!dragged.current) return;
      held.at = Math.max(0, held.from + distance);
      dialog.current.classList.add('is-dragging');
      dialog.current.style.setProperty('--y', `${held.at}px`);
    };
    const onEnd = (event: PointerEvent) => {
      const held = grip.current;
      const element = dialog.current;
      if (!held || !element) return;
      grip.current = null;
      element.classList.remove('is-dragging');
      element.style.removeProperty('--y');
      if (!dragged.current) return;
      // Only the click this drag ends with is not a press.
      window.setTimeout(() => {
        dragged.current = false;
      });
      const speed = (event.clientY - held.y) / Math.max(1, event.timeStamp - held.time);
      const landing = held.at + speed * 180;
      if (landing > window.innerHeight * 0.58) latest.current.onClose();
      else setDetent(landing > mediumOffset() / 2 ? 'medium' : 'large');
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
  }, []);

  const takeHold = (event: React.PointerEvent) => {
    dragged.current = false;
    const target = event.target as HTMLElement;
    if (!isPhone() || target.closest('a, .sheet-x, textarea, input')) return;
    if (detent === 'large' && !target.closest('.sheet-head, .sheet-grab')) return;
    const from = detent === 'medium' ? mediumOffset() : 0;
    grip.current = { y: event.clientY, from, at: from, time: event.timeStamp };
  };

  const day = releaseDay(model);
  const price = priceOf(model);
  const context = contextLabel(model);
  const scores = scoreGroups(model);
  const specs = knownSpecs(model);
  const links = LINKS.filter(([key]) => model.links?.[key]);
  const change = model.beatsPredecessor;
  const place = model.competesWithFrontier;
  const known = (id: string) => allModels.some((other) => other.id === id);
  const rivals = RIVALS.filter((rival) => place?.[rival.field]?.trim());
  const successor = allModels.find(
    (other) =>
      other.id !== model.id && other.predecessor && other.predecessor.toLowerCase() === model.name.toLowerCase()
  );
  const siblings = allModels
    .filter((other) => other.creator === model.creator && other.id !== model.id)
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
    .slice(0, 6);
  const missing = <dd className="none">Not published</dd>;

  return (
    <dialog
      ref={dialog}
      className={`sheet detail-page is-${detent}`}
      aria-labelledby="sheet-name"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onClickCapture={(event) => {
        if (dragged.current) event.stopPropagation();
      }}
      onPointerDown={takeHold}
      onWheel={() => detent === 'medium' && setDetent('large')}
      // Keyboard focus below the fold of a half-height sheet brings it all up.
      onFocus={(event) => detent === 'medium' && body.current?.contains(event.target) && setDetent('large')}
    >
      <button
        type="button"
        className="sheet-grab"
        aria-label={detent === 'medium' ? 'Show the whole sheet' : 'Show half the sheet'}
        onClick={() => setDetent(detent === 'medium' ? 'large' : 'medium')}
      />
      <div className="sheet-head">
        <button type="button" className="icon-btn sheet-x" onClick={onClose} aria-label="Close">
          <X aria-hidden="true" />
        </button>
        <div className="sheet-title">
          <ModelLogo model={model} className="sheet-logo" />
          <div>
            <h2 id="sheet-name" ref={heading} tabIndex={-1}>
              {model.name}
            </h2>
            <p>
              {model.creator}
              {day && `, ${longDate(day)}`}
            </p>
          </div>
        </div>
        <div className="sheet-actions">
          <button
            type="button"
            className={isComparing ? 'btn' : 'btn btn-main'}
            aria-pressed={isComparing}
            onClick={() => onToggleCompare(model.id)}
          >
            {isComparing ? <Check aria-hidden="true" /> : <GitCompare aria-hidden="true" />}
            {isComparing ? 'Comparing' : 'Compare'}
          </button>
          <button type="button" className="btn" aria-pressed={isBookmarked} onClick={() => onToggleBookmark(model.id)}>
            <Bookmark aria-hidden="true" fill={isBookmarked ? 'currentColor' : 'none'} />
            {isBookmarked ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      <div className="sheet-body" ref={body} key={model.id}>
        <dl className="facts">
          <div>
            <dt>Input, per 1M tokens</dt>
            {price.kind === 'none' ? missing : <dd>{price.kind === 'free' ? 'Free' : dollars(price.input)}</dd>}
          </div>
          <div>
            <dt>Output, per 1M tokens</dt>
            {price.kind === 'none' ? missing : <dd>{price.kind === 'free' ? 'Free' : dollars(price.output)}</dd>}
          </div>
          <div>
            <dt>Context window</dt>
            {context ? <dd>{context}</dd> : missing}
          </div>
        </dl>

        {model.pricing.freeTierDetails && price.kind !== 'free' && (
          <p className="free-note">Access: {model.pricing.freeTierDetails}</p>
        )}
        {model.headline && <p className="lead">{model.headline}</p>}
        {successor && (
          <p className="replaced">
            Since replaced by{' '}
            <button type="button" className="link-btn" onClick={() => onOpenModel(successor.id)}>
              {successor.name}
            </button>
            .{' '}
            <button type="button" className="link-btn" onClick={() => onCompareWith([model.id, successor.id])}>
              Compare the two
            </button>
          </p>
        )}

        <h3>Benchmarks</h3>
        {scores.length > 0 ? (
          <ul className="bench">
            {scores.map((group) => (
              <li key={group.id}>
                <span>{group.name}</span>
                {group.lines.map((line) => {
                  const notes = [line.setting && settingLabel(line.setting), rangeText(line, group.isPercent)];
                  return (
                    <div key={line.setting ?? ''} className="bench-line">
                      <b>{line.text}</b>
                      <small>{notes.filter(Boolean).join(', ')}</small>
                      {group.isPercent && (
                        <span className="bar" aria-hidden="true">
                          <i style={{ '--v': Math.min(100, line.value) } as React.CSSProperties} />
                        </span>
                      )}
                    </div>
                  );
                })}
                <Source note={sourceText(group, newest(group.lines), new Date())} href={group.href} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="sec">No scores published yet.</p>
        )}

        <Points title="What is new" items={model.summaryPoints} />
        {change?.highlight && (
          <>
            <h3>{model.predecessor ? `Compared with ${model.predecessor}` : 'Compared with the last one'}</h3>
            <p className="prose">{change.highlight}</p>
            {change.keyGains?.length > 0 && (
              <ul className="points">
                {change.keyGains.map((gain) => (
                  <li key={gain}>{gain}</li>
                ))}
              </ul>
            )}
            {change.benchmarkDelta && (
              <ul className="points">
                {change.benchmarkDelta.split('|').map((delta) => (
                  <li key={delta}>{delta.trim()}</li>
                ))}
              </ul>
            )}
          </>
        )}
        <Points title="Strengths" items={model.strengths} />
        <Points title="Limits" items={model.weaknesses} />
        <Points title="Good for" items={model.bestFor} />

        {(place?.stance || place?.keyDifferentiator || rivals.length > 0) && (
          <>
            <h3>Where it stands</h3>
            {place.stance && <p className="prose">{place.stance}</p>}
            {place.keyDifferentiator && <p className="prose">{place.keyDifferentiator}</p>}
            {rivals.map((rival) => (
              <div key={rival.id} className="rival">
                <h4>{rival.id === model.id ? rival.own : rival.title}</h4>
                <p className="prose">{place[rival.field]}</p>
                {rival.id !== model.id && known(rival.id) && (
                  <button type="button" className="link-btn" onClick={() => onCompareWith([model.id, rival.id])}>
                    Compare side by side
                  </button>
                )}
              </div>
            ))}
          </>
        )}

        {specs.length > 0 && (
          <>
            <h3>Specifications</h3>
            <dl className="specs">
              {specs.map((spec) => (
                <div key={spec.label}>
                  <dt>{spec.label}</dt>
                  <dd>{spec.value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}

        {links.length > 0 && (
          <>
            <h3>Links</h3>
            <div className="sheet-links">
              {links.map(([key, label]) => (
                <a key={key} className="btn" href={model.links[key]} target="_blank" rel="noreferrer">
                  {label}
                  <ArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </div>
          </>
        )}

        <Notes model={model} userNote={userNote} onSaveNote={onSaveNote} />

        {siblings.length > 0 && (
          <>
            <h3>More from {model.creator}</h3>
            <ul className="mini">
              {siblings.map((other) => {
                const released = releaseDay(other);
                return (
                  <li key={other.id}>
                    <button type="button" onClick={() => onOpenModel(other.id)}>
                      <ModelLogo model={other} />
                      <span>
                        <b>{other.name}</b>
                        {released && <small>{shortDate(released, new Date())}</small>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </dialog>
  );
};

/** Who published a score, linked when the source is a page. */
function Source({ note, href }: { note?: string; href?: string }) {
  if (!note) return null;
  return (
    <small>
      {href?.startsWith('http') ? (
        <a href={href} target="_blank" rel="noreferrer">
          {note}
        </a>
      ) : (
        note
      )}
    </small>
  );
}
