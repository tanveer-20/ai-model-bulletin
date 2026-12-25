import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Glass } from './Glass';

export interface Segment<Id extends string> {
  id: Id;
  content: ReactNode;
  /** Spoken in place of the content when the content is not enough. */
  label?: string;
}

interface SegmentsProps<Id extends string> {
  segments: Segment<Id>[];
  value: Id;
  /** Pressed again, a segment may mean something else; a drag only ever moves. */
  onSelect: (id: Id, how: 'press' | 'drag') => void;
  label: string;
  /** Navigation marks the current page; anything else marks a pressed button. */
  kind?: 'navigation' | 'group';
  className?: string;
}

const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));

/**
 * A glass bar of choices with a thumb under the current one. Press a segment,
 * or take hold of the thumb and slide it: held, it lifts and becomes a lens.
 */
export function Segments<Id extends string>({
  segments,
  value,
  onSelect,
  label,
  kind = 'group',
  className = '',
}: SegmentsProps<Id>) {
  const thumb = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number; width: number; at: number; moving: boolean } | null>(null);
  const justDragged = useRef(false);
  const lowerTimer = useRef(0);
  const [held, setHeld] = useState(false);
  const [moving, setMoving] = useState(false);

  const last = segments.length - 1;
  const index = Math.max(
    0,
    segments.findIndex((segment) => segment.id === value)
  );
  const latest = useRef({ index, segments, onSelect });
  latest.current = { index, segments, onSelect };

  useEffect(() => {
    const place = (at: number) => thumb.current?.style.setProperty('--at', String(at));

    const onMove = (event: PointerEvent) => {
      const grip = drag.current;
      if (!grip || !bar.current) return;
      const distance = event.clientX - grip.x;
      if (!grip.moving && Math.abs(distance) > 6) {
        grip.moving = true;
        grip.from = clamp(Math.floor((grip.x - bar.current.getBoundingClientRect().left) / grip.width), last);
        setMoving(true);
      }
      if (grip.moving) {
        grip.at = clamp(grip.from + distance / grip.width, last);
        place(grip.at);
      }
    };

    const onEnd = (event: PointerEvent) => {
      const grip = drag.current;
      if (!grip) return;
      drag.current = null;
      setMoving(false);
      if (grip.moving) {
        // The press that ends a drag is not a press on the segment under it.
        justDragged.current = true;
        window.setTimeout(() => (justDragged.current = false), 60);
        const target = event.type === 'pointerup' ? Math.round(grip.at) : latest.current.index;
        place(target);
        if (target !== latest.current.index) latest.current.onSelect(latest.current.segments[target].id, 'drag');
      }
      lowerTimer.current = window.setTimeout(() => setHeld(false), 260);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.clearTimeout(lowerTimer.current);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
  }, [last]);

  const isNavigation = kind === 'navigation';

  return (
    <Glass
      as={isNavigation ? 'nav' : 'div'}
      role={isNavigation ? undefined : 'group'}
      aria-label={label}
      className={`segments ${held ? 'is-held' : ''} ${moving ? 'is-moving' : ''} ${className}`}
      style={{ '--count': segments.length } as React.CSSProperties}
    >
      <div
        ref={bar}
        className="segments-track"
        onPointerDown={(event) => {
          if (event.button !== 0 || !thumb.current) return;
          window.clearTimeout(lowerTimer.current);
          drag.current = { x: event.clientX, from: index, at: index, width: thumb.current.offsetWidth, moving: false };
          setHeld(true);
        }}
      >
        {segments.map((segment) => {
          const current = segment.id === value;
          return (
            <button
              key={segment.id}
              type="button"
              aria-label={segment.label}
              aria-current={isNavigation && current ? 'page' : undefined}
              aria-pressed={isNavigation ? undefined : current}
              onClick={() => !justDragged.current && onSelect(segment.id, 'press')}
            >
              {segment.content}
            </button>
          );
        })}
        <span className="segments-thumb" ref={thumb} style={{ '--at': index } as React.CSSProperties}>
          <Glass as="span" className="segments-lens" band={15} pull={22} frost="" />
        </span>
      </div>
    </Glass>
  );
}
