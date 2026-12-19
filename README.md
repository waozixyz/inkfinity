# Inkfinity

A local bookshelf, a paginated reader, a reading log and Diary in one portable ZX01 app.

Run `./build.sh` in `waozi/inkfinity` with the current sibling Ziran checkout and
Waozi Diary, Entity and Printing packages. The script installs the source-pinned
graph, links the live checkouts for C module declarations, builds `build/inkfinity.zx`
and packages that image as `build/inkfinity` for the native renderer.

- Read the illustrated Tao Te Ching, import UTF-8 plain text or Markdown as text,
  or download an English classic from Project Gutenberg. Imports are limited to
  1 MiB per book and are stored locally. Check local copyright terms before downloading.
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
