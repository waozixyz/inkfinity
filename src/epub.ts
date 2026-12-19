import { parseFragment } from "ziran/text/html_format";
import type { Archive } from "ziran/zip/zip";

interface Node {
  kind: string;
  text: string;
  tag: string;
  attributes: Record<string, string>;
  children: Node[];
}
export interface Publication {
  title: string;
  author: string;
  paths: string[];
  sections: string[];
  size: number;
}

function clean(text: string) {
  return text
    .replace(/[\u00ad\u200b\ufeff]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
function plain(nodes: Node[]): string {
  let text = "";
  for (const node of nodes) {
    if (node.kind === "text") text += node.text;
    else if (node.tag === "br") text += " ";
    else text += plain(node.children);
  }
  return text;
}
// XML package records are empty elements. Parse their attributes with the
// inert tokenizer so quoting and character references follow the text core.
function records(xml: string, tag: string) {
  const items: Record<string, string>[] = [];
  const prefix = new RegExp("^(?:[\\w.-]+:)?" + tag + "\\s");
  for (const part of xml.split("<")) {
    if (!prefix.test(part)) continue;
    const end = part.indexOf(">");
    if (end < 0) throw new Error("tag");
    const attrs = part.slice(0, end).replace(prefix, "");
    const fragment = parseFragment("<span " + attrs + "></span>");
    items.push(fragment.children[0].attributes);
  }
  return items;
}
function region(xml: string, tag: string) {
  const name = "(?:[\\w.-]+:)?" + tag;
  const pattern = new RegExp(
    "<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + "\\s*>",
    "i"
  );
  return pattern.exec(xml)?.[1] ?? "";
}
function label(xml: string, tag: string) {
  const value = region(xml, tag);
  return value ? clean(plain(parseFragment(value).children)) : "";
}
function resolve(base: string, href: string) {
  const path = decodeURIComponent(href.split("#")[0]);
  if (
    !path ||
    path.startsWith("/") ||
    path.includes(":") ||
    path.includes("\\") ||
    path.includes("\u0000")
  )
    throw new Error("path");
  const parts = base.split("/");
  parts.pop();
  for (const part of path.split("/")) {
    if (part === "..") {
      if (!parts.length) throw new Error("parent");
      parts.pop();
    } else if (part && part !== ".") parts.push(part);
  }
  return parts.join("/");
}
function xmlText(archive: Archive, path: string) {
  const xml = archive.readText(path, 1048576);
  if (xml.includes("<!ENTITY") || xml.includes("\u0000")) throw new Error("xml");
  return xml.replace(/<!--[\s\S]*?-->/g, "");
}
export function publication(archive: Archive): Publication {
  if (!archive.ready()) throw new Error("zip");
  const entries = archive.entries();
  if (
    entries.some((item) => item.name === "META-INF/encryption.xml") ||
    archive.readText("mimetype", 64) !== "application/epub+zip"
  )
    throw new Error("epub");
  const container = xmlText(archive, "META-INF/container.xml");
  const root = records(region(container, "rootfiles"), "rootfile").find(
    (row) => row["media-type"] === "application/oebps-package+xml"
  );
  if (!root || !root["full-path"]) throw new Error("container");
  const path = resolve("", root["full-path"]);
  const pkg = region(xmlText(archive, path), "package");
  const metadata = region(pkg, "metadata");
  const title = label(metadata, "title");
  const author = label(metadata, "creator");
  if (!title || metadata.includes("pre-paginated")) throw new Error("layout");
  const manifest = records(region(pkg, "manifest"), "item");
  const paths: string[] = [];
  let total = 0;
  for (const ref of records(region(pkg, "spine"), "itemref")) {
    if (ref.linear === "no") continue;
    const item = manifest.filter((row) => row.id === ref.idref);
    if (
      !ref.idref ||
      item.length !== 1 ||
      !item[0].href ||
      item[0]["media-type"] !== "application/xhtml+xml" ||
      (ref.properties || "").includes("pre-paginated")
    )
      throw new Error("spine");
    const target = resolve(path, item[0].href);
    const entry = entries.find((row) => row.name === target);
    if (!entry || entry.directory || entry.size > 1048576) throw new Error("chapter");
    total += entry.size;
    if (total > 4194304 || paths.length >= 256) throw new Error("size");
    paths.push(target);
  }
  if (!paths.length) throw new Error("empty");
  return { title, author, paths, sections: [], size: 0 };
}

const blocks =
  " p div section article h1 h2 h3 h4 h5 h6 blockquote li tr dt dd hr pre figure figcaption br header footer ";
const omitted =
  " script style template iframe object svg math audio video canvas noscript ";
function collect(nodes: Node[], lines: string[], depth: number) {
  if (depth > 96) throw new Error("depth");
  for (const node of nodes) {
    if (node.kind === "text") {
      lines.push(node.text.replace(/\s+/g, " "));
      continue;
    }
    const tag = " " + node.tag + " ";
    if (omitted.includes(tag) || node.attributes.hidden !== undefined) continue;
    const block = blocks.includes(tag);
    if (block) lines.push("\n");
    collect(node.children, lines, depth + 1);
    if (block) lines.push("\n");
  }
}
export function appendChapter(book: Publication, xml: string) {
  const body = region(xml, "body");
  if (!body) throw new Error("body");
  const chunks: string[] = [];
  collect(parseFragment(body).children, chunks, 0);
  const text = chunks
    .join("")
    .split("\n")
    .map(clean)
    .filter((line) => !!line)
    .join("\n");
  if (!text) return;
  const title =
    label(body, "h1") ||
    label(body, "h2") ||
    label(xml, "title") ||
    book.title + " · " + (book.sections.length + 1);
  // An XHTML heading can span multiple lines separated by <br/>.
  const content =
    text.charAt(title.length) === "\n" && clean(text.slice(0, title.length)) === title
      ? text.slice(title.length + 1)
      : text;
  book.size += content.length + title.length;
  if (book.size > 1048576) throw new Error("size");
  book.sections.push(title + "\n" + content);
}
export function readSection(archive: Archive, book: Publication, index: number) {
  appendChapter(book, xmlText(archive, book.paths[index]));
}
