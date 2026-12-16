# Obsidianki

Anki-style spaced repetition for Obsidian. Cards live in your regular notes,
progress is stored separately, and the deck can be exported to TSV or CSV.

It works for any language or topic: foreign words, terms, definitions, dates,
formulas — anything you can write as “question → answer”.

## Installation via BRAT

1. Install and enable [BRAT](https://github.com/TfTHacker/obsidian42-brat).
2. In the BRAT settings choose **Add Beta Plugin**.
3. Enter the repository:

```text
ninjagraph2/obsidianki
```

4. Enable **Obsidianki** in Settings → Community plugins.

## Card format

A card is a line in a note. The question and the answer are separated by two
colons:

```text
Capital of France::Paris
Hola::hello
Photosynthesis::the process of converting light into energy
```

- `::` — a regular card.
- `:::` — a card with a reverse side: an extra “answer → question” card is
  created.

```text
France:::Paris
```

- A multiline card: a question, a line with `?`, then the answer:

```text
What is overfitting?
?
The model memorizes noise in the training data
and performs worse on new data.
```

- Cards can be placed one after another, in lists and in tables — the plugin
  finds them all.

## Chinese cards

If the left side has Chinese characters and the right side has pinyin and a
translation, the plugin detects the card automatically and shows it in a
special layout: large characters on the front, pinyin and translation on the
back.

```text
我:::wǒ (I)
你:::nǐ (you)
中国:::Zhōngguó (China)
```

The translation can be written in brackets, after a dash or as a separate field:

```text
我:::wǒ (I)
我:::wǒ — I
我::wǒ::I
```

For Chinese cards you can enable reverse “translation → characters + pinyin”
cards in the settings.

## Settings

- **Folder or note with cards** — limit the card source. For example `English`
  or `English/Words`. Empty — search the whole vault.
- **New cards per day** — the daily limit of new cards.
- **Learning steps** — intervals in minutes, for example `1, 10`.
- **Reverse cards** — “answer → question” cards. For Chinese cards —
  “translation → characters + pinyin”.
- **Status bar** — the number of cards due.
- **Export file** — the path inside the vault for TSV/CSV.
- **Interface language** — English or Russian. Obsidian's language is used by
  default; English is the fallback for unsupported languages.

## Commands

- Start review
- Review cards from the current note
- Sync cards
- Show statistics
- Export cards to TSV (Anki)
- Export cards to CSV

## Export

TSV is convenient for importing into Anki, CSV for opening in spreadsheets.
Columns: question, answer, pinyin (for Chinese cards), direction and source
note.

## Build

```powershell
npm install
npm run build
```

By default the build places `main.js`, `manifest.json` and `styles.css` into
`.obsidian/plugins/obsidianki` of your vault. If the vault is elsewhere:

```powershell
$env:OBSIDIAN_VAULT = "D:\Path\To\Vault"
npm run build
```

For development:

```powershell
npm run dev
```

## Parser check

```powershell
npm run check:parser -- "path\to\note.md"
```

## License

MIT

---

# Obsidianki (Русский)

Интервальное повторение карточек в стиле Anki прямо в Obsidian. Карточки берутся из обычных заметок, прогресс хранится отдельно, а готовую колоду можно экспортировать в TSV или CSV.

Подходит для любых языков и тем: иностранные слова, термины, определения, даты, формулы — всё, что можно записать как «вопрос → ответ».

## Установка через BRAT

1. Установите и включите [BRAT](https://github.com/TfTHacker/obsidian42-brat).
2. В настройках BRAT выберите **Add Beta Plugin**.
3. Укажите репозиторий:

```text
ninjagraph2/obsidianki
```

4. Включите **Obsidianki** в Settings → Community plugins.

## Формат карточек

Карточка — это строка в заметке. Вопрос и ответ разделяются двумя двоеточиями:

```text
Столица Франции::Париж
Hola::привет
Фотосинтез::процесс преобразования света в энергию
```

- `::` — обычная карточка.
- `:::` — карточка с обратной стороной: дополнительно создаётся карточка «ответ → вопрос».

```text
Франция:::Париж
```

- Многострочная карточка: вопрос, строка `?`, ответ:

```text
Что такое переобучение?
?
Модель запоминает шум обучающей выборки
и хуже работает на новых данных.
```

- Карточки можно располагать подряд, в списках и таблицах — плагин найдёт их все.

## Китайские карточки

Если слева иероглифы, а справа пиньинь и перевод, плагин автоматически распознаёт карточку и показывает её в особом виде: крупные иероглифы на лицевой стороне, пиньинь и перевод — на обратной.

```text
我:::wǒ (я)
你:::nǐ (ты)
中国:::Zhōngguó (Китай)
```

Перевод можно писать в скобках, после тире или отдельным полем:

```text
我:::wǒ (я)
我:::wǒ — я
我::wǒ::я
```

Для китайских карточек можно включить обратные карточки «перевод → иероглиф + пиньинь» в настройках.

## Настройки

- **Папка или заметка с карточками** — ограничить источник карточек. Например, `Английский` или `Английский/Слова`. Пусто — искать во всём хранилище.
- **Новых карточек в день** — лимит новых карточек.
- **Шаги обучения** — интервалы в минутах, например `1, 10`.
- **Обратные карточки** — карточки «ответ → вопрос». Для китайских карточек — «перевод → иероглиф + пиньинь».
- **Панель статуса** — количество карточек к повторению.
- **Файл экспорта** — путь внутри хранилища для TSV/CSV.
- **Язык интерфейса** — английский или русский. По умолчанию берётся язык Obsidian; если он не поддерживается, используется английский.

## Команды

- Начать повторение
- Повторить карточки из текущей заметки
- Обновить карточки
- Показать статистику
- Экспортировать карточки в TSV (Anki)
- Экспортировать карточки в CSV

## Экспорт

TSV удобно импортировать в Anki, CSV — открывать в таблицах. Колонки: вопрос, ответ, пиньинь (для китайских карточек), направление и заметка-источник.

## Сборка

```powershell
npm install
npm run build
```

По умолчанию сборка кладёт `main.js`, `manifest.json` и `styles.css` в `.obsidian/plugins/obsidianki` вашего хранилища. Если хранилище в другом месте:

```powershell
$env:OBSIDIAN_VAULT = "D:\Путь\к\хранилищу"
npm run build
```

Для разработки:

```powershell
npm run dev
```

## Проверка парсера

```powershell
npm run check:parser -- "путь\к\заметке.md"
```

## Лицензия

MIT
