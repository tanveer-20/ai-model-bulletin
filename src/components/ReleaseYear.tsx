import { useMemo } from 'react';
import type { ModelEntry } from '../types/model';
import { BRANDS, brandForModel, type Brand } from '../domain/brands';
import { daysSince, releaseDay, shortDate } from '../domain/catalog/present';

const WEEKS = 52;

const colourOf = (model: ModelEntry) => {
  const id = brandForModel(model);
  return (id && (BRANDS[id] as Brand).color) || 'var(--ink)';
};

/** The last fifty-two weeks: one dot per release, stacked by the week it arrived. */
export const ReleaseYear: React.FC<{ models: ModelEntry[]; now: Date }> = ({ models, now }) => {
  const { weeks, total, months } = useMemo(() => {
    const stacks: ModelEntry[][] = Array.from({ length: WEEKS }, () => []);
    let within = 0;
    for (const model of [...models].reverse()) {
      const day = releaseDay(model);
      if (!day) continue;
      const days = daysSince(day, now);
      const week = WEEKS - 1 - Math.floor(days / 7);
      if (days < 0 || week < 0) continue;
      stacks[week].push(model);
      within++;
    }
    // A month is named at the first week whose first day falls in it.
    const names = stacks.map((_, week) => {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (WEEKS - 1 - week) * 7 - 6);
      return start.getDate() <= 7 ? start.toLocaleDateString('en-GB', { month: 'short' }).slice(0, 3) : '';
    });
    return { weeks: stacks, total: within, months: names };
  }, [models, now]);

  if (total < 5) return null;

  return (
    <section aria-labelledby="year-title">
      <h2 id="year-title">The past year, week by week</h2>
      <p className="count">Each dot is one of {total} releases, in its logo’s colour.</p>
      <div className="year" role="img" aria-label={`${total} releases in the last year, by week`}>
        {weeks.map((stack, week) => (
          <div key={week} className="week">
            {stack.map((model) => (
              <i
                key={model.id}
                style={{ background: colourOf(model) }}
                title={`${model.name}, ${shortDate(releaseDay(model)!, now)}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="months" aria-hidden="true">
        {months.map((month, week) => (
          <span key={week}>{month}</span>
        ))}
      </div>
    </section>
  );
};
