/**
 * What a feed post is, and who it is honestly from.
 *
 * The curriculum was written with the help of a language model, and several
 * of the posts were attributed to the companies they talk about — "AWS
 * Documentation", "Mozilla Web Docs Team". That reads as though those
 * organisations published them. They did not. An article *about* a company's
 * documentation is not a post *from* that company.
 *
 * The byline now says what is true: this is FrontierRadar's own editorial
 * writing, produced with AI assistance. The subject of the article is kept,
 * because "about AWS" is useful and true.
 */

export interface FeedPost {
  id: string;
  author: string;
  authorRole: string;
  avatarColor: string;
  title: string;
  summary: string;
  paragraphs: string[];
  bullets?: { label: string; text: string }[];
  proTip?: string;
  codeSnippet?: string;
  tags: string[];
  readTime: string;
  /** Set on posts produced by the admin publisher during a session. */
  publishedAt?: string;
}

export interface PostProvenance {
  /** Who to show as the author. */
  byline: string;
  /** The line under the author. */
  role: string;
  /** The subject of the article, when it is about somebody's material. */
  subject?: string;
  /** Whether the text was produced with AI assistance. */
  generated: boolean;
}

const EDITORIAL_BYLINE = 'FrontierRadar Editorial';
const EDITORIAL_ROLE = 'Written with AI assistance';

/** "Source: AWS" -> "AWS". */
function subjectFrom(role: string): string | undefined {
  const match = /^Source:\s*(.+)$/i.exec(role.trim());
  if (match) return match[1].trim();
  return undefined;
}

/** "AWS Documentation" -> "AWS". */
function organisationFrom(author: string): string | undefined {
  const name = author.trim();
  if (!name) return undefined;

  const organisation =
    /\b(Documentation|Docs|Team|Research|Labs|Engineering|Cloud|Systems|Platform|Architectures|AI)\b/;
  if (!organisation.test(name)) return undefined;

  return name.replace(/\s*[&·]?\s*\b(Documentation|Docs|Team|Research|Labs|Engineering|Cloud|Systems|Platform|Architectures|AI)\b\s*&?\s*$/i, '').trim() || name;
}

/**
 * Work out the honest attribution for a post.
 *
 * Every article in the application was written with the help of a language
 * model. Several were attributed to the companies they talk about — "AWS
 * Documentation", "Mozilla Web Docs Team" — and others to people who do not
 * exist, such as "Rachel Kim". None of that is true, so none of it is shown.
 * The byline is ours, and the company the article is about becomes the
 * subject: an article *about* a company's documentation is not a post *from*
 * that company.
 */
export function describeProvenance(post: FeedPost): PostProvenance {
  const subject = subjectFrom(post.authorRole) ?? organisationFrom(post.author);

  return {
    byline: EDITORIAL_BYLINE,
    role: subject ? `About ${subject} · ${EDITORIAL_ROLE}` : EDITORIAL_ROLE,
    subject,
    generated: true,
  };
}
