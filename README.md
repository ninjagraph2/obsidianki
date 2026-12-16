# Obsidianki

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
- **Язык интерфейса** — русский или английский. По умолчанию берётся язык Obsidian; если он не поддерживается, используется английский.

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

## English

Obsidianki brings Anki-style spaced repetition to Obsidian. Cards live in your
regular notes, progress is stored separately, and the deck can be exported to
TSV or CSV. It works for any language or topic.

- **Card syntax:** `question::answer`; `question:::answer` also creates the
  reverse card; multiline cards use a `?` line between question and answer.
- **Chinese cards** are detected automatically (characters, pinyin, translation)
  and shown in a dedicated layout; reverse “translation → characters + pinyin”
  cards are optional.
- **Settings:** card folder/note, new cards per day, learning steps, reverse
  cards, status bar, export path and interface language (Russian or English,
  following Obsidian by default with English as the fallback).
- **Commands:** start review, review the current note, sync cards, show
  statistics, export to TSV (Anki) or CSV.

Install with [BRAT](https://github.com/TfTHacker/obsidian42-brat): **Add Beta
Plugin** → `ninjagraph2/obsidianki`, then enable **Obsidianki** in Settings →
Community plugins.

## License

MIT
