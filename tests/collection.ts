import { catalog, catalogUrl } from "../src/catalog";
import { print } from "ziran";
import { recognize } from "../src/paperclip";
import { validDate } from "../src/dates";
import { chapters, selectVolume, encodeNotes, decodeNotes } from "../src/reader/book";

export function main() {
  const result = catalog(
    '<feed xmlns="http://www.w3.org/2005/Atom"><link rel="next"/>' +
      "<entry><id>https://www.gutenberg.org/ebooks/subjects/search.opds</id></entry>" +
      "<entry><id>https://www.gutenberg.org/ebooks/5200.opds</id>" +
      '<title>A &amp; B</title><content type="text">Franz Kafka</content></entry></feed>'
  );
  if (
    !result ||
    !result.next ||
    result.items.length !== 1 ||
    result.items[0].id !== "5200" ||
    recognize("A & B", "", result.items).author !== "Franz Kafka" ||
    catalog("<html>error</html>") ||
    !catalogUrl("A & B", 1).includes("A%20%26%20B&start_index=26")
  )
    throw new Error("catalog");
  const shelf = [{ id: "tao", title: "Tao Te Ching", author: "Lao Tzu" }];
  const named = recognize("Jane Austen - Emma.txt", "", shelf);
  const tagged = recognize(
    "download.txt",
    "Title: Frankenstein\nAuthor: Mary Shelley\n",
    shelf
  );
  const by = recognize("The Hobbit by J. R. R. Tolkien.md", "", shelf);
  const fromShelf = recognize("Tao_Te_Ching.txt", "", shelf);
  if (
    named.title !== "Emma" ||
    named.author !== "Jane Austen" ||
    tagged.author !== "Mary Shelley" ||
    tagged.title !== "Frankenstein" ||
    by.title !== "The Hobbit" ||
    by.author !== "J. R. R. Tolkien" ||
    fromShelf.author !== "Lao Tzu"
  )
    throw new Error("metadata");
  if (
    !validDate("2024-02-29") ||
    validDate("2025-02-29") ||
    validDate("2026-04-31") ||
    validDate("2026-13-01") ||
    validDate("2026-1-2")
  )
    throw new Error("dates");
  const notes = [{ start: 0, end: 4, highlight: true, note: "保持\ntext" }];
  if (decodeNotes(encodeNotes(notes))[0].note !== notes[0].note)
    throw new Error("notes");
  selectVolume("test", "Title", "First line\nSecond line");
  if (chapters.length !== 1 || chapters[0].body !== "First line\nSecond line")
    throw new Error("import");
  selectVolume("tao", "Tao Te Ching", "");
  if (chapters.length !== 81) throw new Error("edition");
  print("Metadata, dates, notes and book switching passed");
}
