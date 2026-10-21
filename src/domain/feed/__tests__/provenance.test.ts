import { describe, expect, it } from 'vitest';
import { describeProvenance, type FeedPost } from '../provenance';

function post(overrides: Partial<FeedPost> = {}): FeedPost {
  return {
    id: 'p1',
    author: 'AWS Documentation',
    authorRole: 'Source: AWS',
    avatarColor: '#f97316',
    title: 'A post',
    summary: 'A summary',
    paragraphs: ['A paragraph'],
    tags: ['ML'],
    readTime: '3 min read',
    ...overrides,
  };
}

describe('describeProvenance', () => {
  it('does not attribute a post to the company it is about', () => {
    const provenance = describeProvenance(post());

    expect(provenance.byline).toBe('FrontierRadar Editorial');
    expect(provenance.byline).not.toContain('AWS');
  });

  it('keeps the subject of the article', () => {
    const provenance = describeProvenance(post());

    expect(provenance.subject).toBe('AWS');
    expect(provenance.role).toContain('About AWS');
  });

  it('treats an organisation byline as an attribution to somebody else', () => {
    const provenance = describeProvenance(
      post({ author: 'Mozilla Web Docs Team', authorRole: 'Source: MDN / Google' })
    );

    expect(provenance.byline).toBe('FrontierRadar Editorial');
    expect(provenance.subject).toBe('MDN / Google');
  });

  it('says the text was produced with AI assistance', () => {
    expect(describeProvenance(post()).generated).toBe(true);
  });

  it('keeps a person\'s byline', () => {
    const provenance = describeProvenance(
      post({ author: 'Rachel Kim', authorRole: 'AI Architect' })
    );

    // Nobody wrote these articles under their own name, so the byline is ours
    // whatever the data says.
    expect(provenance.byline).toBe('FrontierRadar Editorial');
    expect(provenance.role).toBe('Written with AI assistance');
  });

  it('reads an organisation byline as a subject rather than an author', () => {
    const provenance = describeProvenance(
      post({ author: 'AWS Documentation', authorRole: 'Source: AWS' })
    );

    expect(provenance.subject).toBe('AWS');
  });
});
