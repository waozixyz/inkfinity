import type { Book } from "./paperclip";

export function catalogUrl(term: string, page: number) {
  return (
    "https://www.gutenberg.org/ebooks/search.opds/?query=" +
    encodeURIComponent(term.trim()) +
    "&start_index=" +
    (page * 25 + 1)
  );
}

function field(entry: string, start: string, end: string) {
  const at = entry.indexOf(start);
  if (at < 0) return "";
  const value = entry.slice(at + start.length);
  const stop = value.indexOf(end);
  if (stop < 0) return "";
  return value
    .slice(0, stop)
    .trim()
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

// Gutenberg's navigation feed also contains subject searches. Accept only
// book identifiers and construct the download URL locally.
export function catalog(feed: string) {
  if (!feed.includes("<feed ") || !feed.includes("</feed>")) return undefined;
  const entries = feed.split("<entry>");
  const items: Book[] = [];
  for (let i = 1; i < entries.length; i++) {
    const entry = entries[i];
    const id = field(entry, "<id>https://www.gutenberg.org/ebooks/", ".opds</id>");
    const numeric = /^[0-9]+$/;
    if (!numeric.test(id)) continue;
    const title = field(entry, "<title>", "</title>");
    const author = field(entry, '<content type="text">', "</content>");
    if (title) items.push({ id, title, author });
  }
  return { items, next: entries[0].includes('rel="next"') };
}
