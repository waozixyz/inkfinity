export interface Book {
  id: string;
  title: string;
  author: string;
}
export const classics: Book[] = [
  { id: "11", title: "Alice’s Adventures in Wonderland", author: "Lewis Carroll" },
  { id: "84", title: "Frankenstein", author: "Mary Shelley" },
  { id: "1342", title: "Pride and Prejudice", author: "Jane Austen" }
];

// Prefer explicit metadata, then common filename conventions. Keep editions
// with different authors distinct even when they share a title.
export function recognize(name: string, body: string, shelf: Book[]): Book {
  const head = body.slice(0, 4096);
  const file = name
    .replace(/\.(txt|md|text)$/i, "")
    .replace(/_/g, " ")
    .trim();
  const by = /^(.+?)\s+by\s+(.+)$/i.exec(file);
  const dash = /^(.+?)\s+[-–—]\s+(.+)$/.exec(file);
  const title = (
    new RegExp("^Title:\\s*([^\\r\\n]+)", "im").exec(head)?.[1] ||
    new RegExp("^#\\s+([^\\r\\n]+)", "m").exec(head)?.[1] ||
    by?.[1] ||
    dash?.[2] ||
    file
  ).trim();
  let author = (
    new RegExp("^Author:\\s*([^\\r\\n]+)", "im").exec(head)?.[1] ||
    by?.[2] ||
    dash?.[1] ||
    ""
  ).trim();
  if (!author) {
    for (const item of [...shelf, ...classics]) {
      if (item.title.toLowerCase() === title.toLowerCase()) {
        author = item.author;
        break;
      }
    }
  }
  return { id: "local-" + Date.now(), title, author };
}
