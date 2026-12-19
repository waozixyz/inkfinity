import { readData, signal, viewport } from "ziran";
import { languageCodes, languageDirections } from "ziran/i18n/languages";
import { profileTheme } from "waozi/entity/profile";
import {
  ProfileScreen,
  profileLanguage,
  startStandaloneAccounts
} from "waozi/entity/profile";
import "ziran/mui/palette.css";
import "ziran/mui/foundation.css";
import "ziran/mui/typography.css";
import "ziran/mui/controls.css";
import "ziran/mui/selection.css";
import "ziran/mui/surfaces.css";
import "ziran/mui/navigation.css";
import "ziran/mui/layout.css";
import "ziran/mui/progress.css";
import "ziran/mui/accordion.css";
import "ziran/mui/platform.css";
import { createEmbeddedDiary, EmbeddedDiary } from "waozi/diary/embedded";
import { importing, rejected, chooseEpub, cancelEpub } from "./src/epub-import";
import { accountKey, diaryScope, owner, word } from "./src/session";
import {
  matches,
  query,
  more,
  search,
  books,
  loadShelf,
  acquire,
  open,
  status,
  transferFrame
} from "./src/library";
import {
  gallery,
  folder,
  busy,
  failed,
  closeGallery,
  browse,
  importSelected
} from "./src/gallery";
import { draft, edit, invalid, loadRecords, records, cards, save } from "./src/records";
import { recognize, type Book } from "./src/paperclip";
import { ReaderOverlay, libraryBack, reading } from "./src/reader/view";
import cover from "./src/reader/tao-te-ching.png";
import "./app.css";

const tab = signal("app_name_library");
const diary = createEmbeddedDiary(diaryScope, () => {
  tab.value = "tab_diary";
});
const store = signal(false);
const language = signal(0),
  style = signal("visibility:hidden"),
  themeClass = signal("mui");
let frameUi: ((time: number) => boolean) | undefined;

function startUi() {
  const appearance = profileTheme();
  const frameAccounts = startStandaloneAccounts(
    undefined,
    undefined,
    undefined,
    "inkfinity"
  );
  const storedLocale = readData<number>("entity", "language", 0);
  const deviceLocale = languageCodes[storedLocale] === undefined ? 0 : storedLocale;
  language.value = deviceLocale;
  style.value = appearance.style();
  themeClass.value = appearance.className();
  return (time: number) => {
    const themeChanged = appearance.frame(time);
    if (themeChanged) {
      style.value = appearance.style();
      themeClass.value = appearance.className();
    }
    const accountChanged = frameAccounts();
    const code = profileLanguage();
    let locale = deviceLocale;
    for (let i = 0; i < languageCodes.length; i++) {
      if (languageCodes[i] === code) {
        locale = i;
        break;
      }
    }
    const languageChanged = language.value !== locale;
    language.value = locale;
    return themeChanged || accountChanged || languageChanged;
  };
}

function frame(time: number) {
  if (!frameUi) frameUi = startUi();
  const changed = frameUi(time);
  const key = accountKey();
  const switched = owner.value !== key;
  if (switched) {
    owner.value = key;
    store.value = false;
    reading.value = false;
    loadShelf();
    loadRecords();
  }
  const transfer = transferFrame();
  return diary.frame() || switched || changed || transfer;
}
function text(id: string) {
  return word(language.value, id);
}
function logBook(book: Book) {
  edit(book);
  tab.value = "records";
}
function Shelf() {
  const downloading = status.value === "loading" || busy.value || importing.value;
  if (importing.value)
    return (
      <div className="ink-row">
        <span role="status">{text("loading")}</span>
        <button onClick={cancelEpub}>{text("cancel")}</button>
      </div>
    );
  if (folder.value || busy.value) {
    const count = gallery.value.filter((item) => item.selected).length;
    return (
      <section className="ink-stack">
        <div className="ink-row">
          <button onClick={closeGallery}>{text("cancel")}</button>
          <button disabled={!count || busy.value} onClick={importSelected}>
            {text("selected")} ({count})
          </button>
        </div>
        <strong>{folder.value}</strong>
        {busy.value ? <span role="status">{text("loading")}</span> : undefined}
        {failed.value ? <span role="alert">{text("error")}</span> : undefined}
        {!busy.value && !gallery.value.length ? (
          <span>{text("empty")}</span>
        ) : undefined}
        <div className="ink-gallery">
          {gallery.value.map((entry) => (
            <button
              className="ink-entry"
              key={entry.index}
              style={
                "width:" +
                (contentWidth() >= 550 ? (contentWidth() - 12) / 2 : contentWidth()) +
                "px" +
                (entry.selected ? ";background:#21594f;color:#fff" : "")
              }
              aria-pressed={entry.selected}
              disabled={busy.value}
              onClick={() => {
                entry.selected = !entry.selected;
                gallery.value = gallery.value.slice();
              }}
            >
              {entry.selected ? "✓ " : "○ "}
              {entry.name}
            </button>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section className="ink-stack">
      <div className="ink-row">
        <button
          onClick={() => {
            cancelEpub();
            store.value = !store.value;
          }}
        >
          {store.value ? text("app_name_library") : "Project Gutenberg"}
        </button>
        <button
          disabled={downloading}
          onClick={() => {
            cancelEpub();
            store.value = false;
            acquire(language.value);
          }}
        >
          {text("import")}
        </button>
        <button
          disabled={downloading}
          onClick={() => {
            cancelEpub();
            store.value = false;
            status.value = "";
            browse(language.value);
          }}
        >
          {text("folder")}
        </button>
        <button
          disabled={downloading}
          onClick={() => {
            closeGallery();
            store.value = false;
            status.value = "";
            chooseEpub(language.value);
          }}
        >
          EPUB
        </button>
      </div>
      {store.value ? (
        <div className="ink-row ink-field">
          <input
            aria-label={text("term")}
            placeholder={text("term")}
            value={query.value}
            style="flex:1;min-width:100px"
            onInput={(value: string) => {
              query.value = value;
              more.value = false;
            }}
          />
          <button disabled={downloading} onClick={() => search()}>
            {text("search")}
          </button>
        </div>
      ) : undefined}
      {rejected.value ? <span role="alert">{text("epub_error")}</span> : undefined}
      {failed.value ? <span role="alert">{text("folder_error")}</span> : undefined}
      {status.value ? <p role="status">{text(status.value)}</p> : undefined}
      {(store.value ? matches.value : books.value).map((book) => {
        const owned = books.value.some((item) => item.id === book.id);
        return (
          <div className="ink-book" key={book.id}>
            {book.id === "tao" ? (
              <img src={cover} width={66} height={98} alt="" />
            ) : undefined}
            <div className="ink-copy">
              <strong>{book.title}</strong>
              <span>{book.author}</span>
              <div className="ink-row">
                <button
                  disabled={!owned && downloading}
                  onClick={() => (owned ? open(book) : acquire(language.value, book))}
                >
                  {text(owned ? "open" : "download")}
                </button>
                <button onClick={() => logBook(book)}>{text("log")}</button>
              </div>
            </div>
          </div>
        );
      })}
      {store.value && more.value ? (
        <button disabled={downloading} onClick={() => search(true)}>
          {text("more")}
        </button>
      ) : undefined}
    </section>
  );
}
function contentWidth() {
  return Math.max(240, Math.min(720, viewport().width - 32));
}
function Records() {
  const item = draft.value;
  const done = records.value.filter((row) => !!row.end).length;
  if (item) {
    return (
      <section className="ink-stack">
        {(["title", "author", "start", "end", "rating"] as const).map((key) => (
          <div className="ink-field" key={key}>
            <span>{text(key)}</span>
            <input
              aria-label={text(key)}
              id={"ink-" + key}
              value={item[key]}
              placeholder={key === "start" || key === "end" ? "YYYY-MM-DD" : ""}
              onInput={(value: string) => {
                item[key] = value;
              }}
            />
          </div>
        ))}
        <button
          onClick={() => {
            const found = recognize(item.title, "", [...books.value, ...matches.value]);
            draft.value = {
              ...item,
              title: found.title,
              author: found.author || item.author
            };
          }}
        >
          Paperclip · {text("fill")}
        </button>
        {invalid.value ? <span role="alert">{text("invalid")}</span> : undefined}
        <div className="ink-row">
          <button onClick={save}>{text("save")}</button>
          <button
            onClick={() => {
              draft.value = undefined;
            }}
          >
            {text("cancel")}
          </button>
        </div>
      </section>
    );
  }
  return (
    <section className="ink-stack">
      <div className="ink-book">
        <div className="ink-copy">
          <strong>{String(records.value.length - done)}</strong>
          <span>{text("reading")}</span>
        </div>
        <div className="ink-copy">
          <strong>{String(done)}</strong>
          <span>{text("done")}</span>
        </div>
      </div>
      <div className="ink-row">
        <button onClick={() => edit()}>{text("log")}</button>
        <button
          onClick={() => {
            cards.value = !cards.value;
          }}
        >
          {text(cards.value ? "table" : "cards")}
        </button>
      </div>
      {cards.value ? undefined : (
        <div className="ink-table">
          <span>{text("title")}</span>
          <span>{text("start")}</span>
          <span>{text("end")}</span>
          <span>★</span>
        </div>
      )}
      {records.value.map((row, index) => (
        <button
          key={String(index)}
          className={cards.value ? "ink-entry" : "ink-table"}
          style={"width:" + contentWidth() + "px"}
          onClick={() => edit(undefined, index)}
        >
          <span>
            {row.title}
            {cards.value && row.author ? " · " + row.author : ""}
          </span>
          <span>{cards.value ? text("start") + " · " + row.start : row.start}</span>
          <span>
            {cards.value
              ? row.end
                ? text("end") + " · " + row.end
                : text("reading")
              : row.end || "—"}
          </span>
          <span>
            {row.rating
              ? cards.value
                ? "★ " + row.rating + " / 10"
                : row.rating
              : cards.value
                ? ""
                : "—"}
          </span>
        </button>
      ))}
    </section>
  );
}
function home() {
  tab.value = "app_name_library";
}
function App() {
  const locale = language.value;
  return (
    <main
      className={themeClass.value + " ink"}
      style={style.value}
      onFrame={frame}
      lang={languageCodes[locale]}
      dir={languageDirections[locale]}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return false;
        if (libraryBack()) return true;
        if (importing.value || rejected.value) {
          cancelEpub();
          return true;
        }
        if (folder.value || busy.value) {
          closeGallery();
          return true;
        }
        if (draft.value) draft.value = undefined;
        else if (tab.value !== "app_name_library") home();
        else return false;
        return true;
      }}
    >
      {tab.value === "profile" ? (
        <ProfileScreen
          active={() => tab.value === "profile"}
          locale={() => language.value}
          onBack={home}
          unlocked={() => false}
        />
      ) : (
        <div className="ink-shell" style={"width:" + contentWidth() + "px"}>
          <header className="ink-row">
            <h1>Inkfinity</h1>
            <button
              onClick={() => {
                cancelEpub();
                closeGallery();
                tab.value = "profile";
              }}
            >
              {text("profile")}
            </button>
          </header>
          <nav className="ink-row">
            {["app_name_library", "records", "tab_diary"].map((key) => (
              <button
                key={key}
                aria-pressed={key === tab.value}
                style={key === tab.value ? "background:#21594f;color:#ffffff" : ""}
                onClick={() => {
                  if (key !== "app_name_library") {
                    closeGallery();
                    cancelEpub();
                  }
                  tab.value = key;
                }}
              >
                {text(key)}
              </button>
            ))}
          </nav>
          {!owner.value ? (
            <p>{text("loading")}</p>
          ) : tab.value === "tab_diary" ? (
            <EmbeddedDiary session={diary} locale={() => language.value} />
          ) : (
            <div key={tab.value} className="ink-scroll">
              {tab.value === "records" ? <Records /> : <Shelf />}
            </div>
          )}
          {reading.value ? <ReaderOverlay locale={locale} /> : undefined}
        </div>
      )}
    </main>
  );
}
export default (
  <window title="Inkfinity" w={740} h={800}>
    <App />
  </window>
);
