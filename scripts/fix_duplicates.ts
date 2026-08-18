import * as fs from 'fs';

const feedPath = 'src/data/feedPosts.ts';
let content = fs.readFileSync(feedPath, 'utf-8');

// We need to parse out the feedPostsPool array. Since it's a TS file with `export const feedPostsPool: FeedPost[] = [...]`,
// we can use regex or AST. A simple approach is to write a script that evaluates or just uses string manipulation.
// But we want to preserve the TS interface.

// Let's use a simpler approach: read the file, match all objects, but since it's just TS, we can't easily JSON.parse.
// Wait, the file is basically a module. We can compile it to JS, run it, find duplicates, and then reconstruct it.
// Or we can just use string parsing if it's well formatted.
