# Inkfinity

A local bookshelf, a paginated reader, a reading log and Diary in one portable ZX01 app.

Run `./build.sh` in `waozi/inkfinity` with the current sibling Ziran checkout and
Waozi Diary, Entity and Printing packages. The script installs the source-pinned
graph, links the live checkouts for C module declarations, builds `build/inkfinity.zx`
and packages that image as `build/inkfinity` for the native renderer.

- Read the illustrated Tao Te Ching, import UTF-8 plain text or Markdown as text,
  or search Project Gutenberg by title or author. Select More books to load the
  next results. Clear the query and search to return to featured titles.
- Choose Folder to browse a local directory. Select individual books, then
  choose Import selected. The gallery shows `.txt`, `.text` and `.md` files
  directly in that folder. It skips hidden files and subfolders. The picker
  accepts up to 1,024 files. Each successful import is saved immediately.
  Cancelling leaves completed copies on the shelf. Folder access ends when
  leaving the gallery, changing accounts or closing Inkfinity. Folder selection
  is available on Linux, Android and browsers with directory inputs.
- Choose EPUB to import an unencrypted, reflowable book. Inkfinity saves the
  title, first creator and readable text in the book’s declared reading order.
  Contents lists each text section. Reopening the book resumes your position.
  Images, styles, scripts, non-linear supplements and fixed layouts are excluded.
  The importer accepts archives up to 16 MiB, with at most 256 linear XHTML
  documents of up to 1 MiB each, 4 MiB combined and 1,048,576 UTF-16 code units.
- Plain text imports and online downloads require UTF-8 text up to 1 MiB.
  The shelf stores copies for offline reading. PDF and automatic folder indexing
  are not supported.
  Check local copyright terms before downloading.
- Paperclip reads Title and Author headers, Markdown headings, `Author - Title`
  and `Title by Author` filenames. It also matches titles against the shelf and catalog.
- Log a book from the shelf or Records. Enter dates as YYYY-MM-DD and optional
  ratings from 1 to 10. Select a record to edit it.
- Diary uses the shared `waozi/diary/embedded` session with the selected Entity
  account and node. Local guest entries use Breeze’s guest identifier.

The illustrated edition and reader originate in Inner Breeze (BSD-3-Clause).
On hosts sharing the same user data directory, the reader reads the original
account’s Tao positions, preferences and annotations until edited in Inkfinity.
Inkfinity writes its own keys. Separate Android sandboxes cannot read each
other’s local files. No original Breeze data is moved or deleted.
