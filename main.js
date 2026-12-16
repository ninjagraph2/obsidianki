/*
Obsidianki — китайские карточки и интервальное повторение.
Собрано из src/. Не редактируйте main.js вручную.
*/
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => ObsidiankiPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian3 = require("obsidian");

// src/exporter.ts
var HEADER = ["Hanzi", "Pinyin", "Translation", "Direction", "Source"];
function toRow(state) {
  var _a, _b, _c;
  const isChinese = state.kind === "zh";
  const hanzi = isChinese ? (_a = state.hanzi) != null ? _a : state.question : state.question;
  const pinyin = isChinese ? (_b = state.pinyin) != null ? _b : "" : "";
  const translation = isChinese ? (_c = state.translation) != null ? _c : state.answer : state.answer;
  return [
    hanzi,
    pinyin,
    translation,
    state.reversed ? "reverse" : "forward",
    state.sourcePath
  ];
}
function escapeTsv(value) {
  return value.replace(/\t/g, " ").replace(/\r?\n/g, " ").trim();
}
function escapeCsv(value) {
  return `"${value.replace(/"/g, '""')}"`;
}
function buildExport(states, format, includeHeader = true) {
  const rows = states.map(toRow);
  if (format === "tsv") {
    const lines2 = (includeHeader ? [HEADER] : []).concat(rows).map((row) => row.map(escapeTsv).join("	"));
    return `${lines2.join("\n")}
`;
  }
  const lines = (includeHeader ? [HEADER] : []).concat(rows).map((row) => row.map(escapeCsv).join(","));
  return `\uFEFF${lines.join("\r\n")}\r
`;
}
function withExtension(path, format) {
  const extension = format === "tsv" ? ".tsv" : ".csv";
  const trimmed = path.trim() || `obsidianki-export${extension}`;
  if (/\.(tsv|csv)$/i.test(trimmed)) {
    return trimmed.replace(/\.(tsv|csv)$/i, extension);
  }
  return `${trimmed}${extension}`;
}

// src/parser.ts
var FRONTMATTER_RE = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;
var FENCE_RE = /^\s*(`{3,}|~{3,})/;
var FENCE_CLOSE_RE = /^\s*(`{3,}|~{3,})\s*$/;
var BLOCK_STARTER_RE = /^(?:#{1,6}\s+|[-*+]\s+|\d+[.)]\s+|>\s?|\|)/;
var CJK_RE = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
var LATIN_RE = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/;
var CYRILLIC_RE = /[\u0400-\u04FF]/;
function blankOut(match) {
  return match.replace(/[^\r\n]/g, " ");
}
function maskRegions(input, open, close) {
  const lines = input.split(/\r?\n/);
  let inRegion = false;
  let fence = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!inRegion) {
      if (fence) {
        const closing = line.match(FENCE_CLOSE_RE);
        if (closing && closing[1][0] === fence.char && closing[1].length >= fence.length) {
          fence = null;
        }
        continue;
      }
      const opening = line.match(FENCE_RE);
      if (opening) {
        fence = { char: opening[1][0], length: opening[1].length };
        continue;
      }
    }
    let result = "";
    let pos = 0;
    while (pos < line.length) {
      if (!inRegion) {
        const start = line.indexOf(open, pos);
        if (start === -1) {
          result += line.slice(pos);
          break;
        }
        result += line.slice(pos, start);
        inRegion = true;
        pos = start + open.length;
      } else {
        const end = line.indexOf(close, pos);
        if (end === -1) {
          pos = line.length;
        } else {
          result += " ".repeat(end + close.length - pos);
          inRegion = false;
          pos = end + close.length;
        }
      }
    }
    lines[i] = result;
  }
  return lines.join("\n");
}
function findInlineSeparator(line) {
  let i = 0;
  let codeTicks = 0;
  while (i < line.length) {
    const char = line[i];
    if (char === "`") {
      let run = 1;
      while (i + run < line.length && line[i + run] === "`") run += 1;
      if (codeTicks === 0) codeTicks = run;
      else if (codeTicks === run) codeTicks = 0;
      i += run;
      continue;
    }
    if (codeTicks === 0 && char === ":" && line[i + 1] === ":") {
      let length = 2;
      while (line[i + length] === ":") length += 1;
      length = Math.min(length, 3);
      let backslashes = 0;
      let j = i - 1;
      while (j >= 0 && line[j] === "\\") {
        backslashes += 1;
        j -= 1;
      }
      if (backslashes % 2 === 1) {
        i += length;
        continue;
      }
      return { index: i, length };
    }
    i += 1;
  }
  return null;
}
function hashString(text) {
  let h1 = 3735928559;
  let h2 = 1103547991;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
  h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
function normalizeForHash(text) {
  return text.replace(/\s+/g, " ").trim();
}
function cardId(question, answer) {
  return hashString(normalizeForHash(question) + "\0" + normalizeForHash(answer));
}
function unescapeSeparators(text) {
  return text.replace(/\\::/g, "::");
}
function cleanQuestion(text) {
  let value = text.trim();
  value = value.replace(/^(?:>\s?)+/, "");
  value = value.replace(/^#{1,6}\s+/, "");
  value = value.replace(/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "");
  return value.trim();
}
function cleanAnswer(text) {
  let value = text.trim();
  value = value.replace(/^(?:>\s?)+/, "");
  value = value.replace(/^#{1,6}\s+/, "");
  return value.trim();
}
function cleanMultiline(lines) {
  const rows = lines.map((line) => line.replace(/\s+$/g, ""));
  const indents = rows.filter((line) => line.trim().length > 0).map((line) => {
    var _a, _b;
    return (_b = (_a = line.match(/^\s*/)) == null ? void 0 : _a[0].length) != null ? _b : 0;
  });
  if (indents.length === 0) return "";
  const minIndent = Math.min(...indents);
  return rows.map((line) => line.slice(Math.min(minIndent, line.length))).join("\n").trim();
}
function splitExplicitAnswer(raw) {
  let i = 0;
  while (i < raw.length - 1) {
    if (raw[i] !== ":" || raw[i + 1] !== ":") {
      i += 1;
      continue;
    }
    let length = 2;
    while (raw[i + length] === ":") length += 1;
    let backslashes = 0;
    let j = i - 1;
    while (j >= 0 && raw[j] === "\\") {
      backslashes += 1;
      j -= 1;
    }
    if (backslashes % 2 === 0) {
      return { left: raw.slice(0, i), right: raw.slice(i + length) };
    }
    i += length;
  }
  return null;
}
function parseChineseAnswer(raw) {
  const explicit = splitExplicitAnswer(raw);
  if (explicit) {
    return {
      pinyin: unescapeSeparators(explicit.left).trim(),
      translation: unescapeSeparators(explicit.right).trim()
    };
  }
  const text = unescapeSeparators(raw).trim();
  if (!text) return { pinyin: "", translation: "" };
  const parenthesized = text.match(/^(.+?)\s*[\(（]\s*(.*?)\s*[\)）]\s*$/);
  if (parenthesized) {
    return {
      pinyin: parenthesized[1].trim(),
      translation: parenthesized[2].trim()
    };
  }
  const bracketed = text.match(/^(.+?)\s*\[(.+?)\]\s*$/);
  if (bracketed) {
    return {
      pinyin: bracketed[1].trim(),
      translation: bracketed[2].trim()
    };
  }
  const dashed = text.match(/^(.+?)\s+(?:—|–|-)\s+(.+)$/);
  if (dashed) {
    return {
      pinyin: dashed[1].trim(),
      translation: dashed[2].trim()
    };
  }
  const mixed = text.match(
    /^([A-Za-z\u00C0-\u024F\u1E00-\u1EFF\s'’\-]+?)\s+([\u0400-\u04FF].*)$/
  );
  if (mixed) {
    return {
      pinyin: mixed[1].trim(),
      translation: mixed[2].trim()
    };
  }
  const hasLatin = LATIN_RE.test(text);
  const hasCyrillic = CYRILLIC_RE.test(text);
  if (hasLatin && !hasCyrillic) return { pinyin: text, translation: "" };
  if (hasCyrillic && !hasLatin) return { pinyin: "", translation: text };
  if (hasLatin && hasCyrillic) {
    const index = text.search(/[\u0400-\u04FF]/);
    if (index > 0) {
      return {
        pinyin: text.slice(0, index).trim(),
        translation: text.slice(index).trim()
      };
    }
  }
  return { pinyin: "", translation: text };
}
function looksLikeChineseAnswer(raw) {
  return LATIN_RE.test(raw) || CYRILLIC_RE.test(raw) || /[\(（\[]/.test(raw);
}
function makeBasicCards(question, answer, sourcePath, line, bidirectional) {
  const forward = {
    id: cardId(question, answer),
    kind: "basic",
    question,
    answer,
    sourcePath,
    line
  };
  if (!bidirectional) return [forward];
  const reverse = {
    id: cardId(answer, question),
    kind: "basic",
    question: answer,
    answer: question,
    sourcePath,
    line,
    reversed: true
  };
  return forward.id === reverse.id ? [forward] : [forward, reverse];
}
function makeChineseCards(hanzi, rawAnswer, sourcePath, line, reverseCards) {
  const answer = cleanAnswer(rawAnswer);
  if (!answer) return [];
  const { pinyin, translation } = parseChineseAnswer(answer);
  const forward = {
    id: cardId(hanzi, answer),
    kind: "zh",
    question: hanzi,
    answer,
    hanzi,
    pinyin,
    translation,
    sourcePath,
    line
  };
  if (!reverseCards) return [forward];
  const reverse = {
    id: cardId(answer, hanzi),
    kind: "zh",
    question: answer,
    answer: hanzi,
    hanzi,
    pinyin,
    translation,
    sourcePath,
    line,
    reversed: true
  };
  return forward.id === reverse.id ? [forward] : [forward, reverse];
}
function inlineCards(line, separator, sourcePath, lineNumber, reverseCards) {
  const rawQuestion = unescapeSeparators(line.slice(0, separator.index));
  const rawAnswer = unescapeSeparators(line.slice(separator.index + separator.length));
  const question = cleanQuestion(rawQuestion);
  const answer = cleanAnswer(rawAnswer);
  if (!question || !answer) return [];
  if (CJK_RE.test(question) && looksLikeChineseAnswer(answer)) {
    return makeChineseCards(question, rawAnswer, sourcePath, lineNumber, reverseCards);
  }
  return makeBasicCards(question, answer, sourcePath, lineNumber, separator.length >= 3);
}
function parseBlock(block, sourcePath, reverseCards) {
  if (block.length === 1) {
    const { text, line } = block[0];
    const separator = findInlineSeparator(text);
    return separator ? inlineCards(text, separator, sourcePath, line, reverseCards) : [];
  }
  const questionMark = block.findIndex(({ text }) => text.trim() === "?");
  if (questionMark > 0 && questionMark < block.length - 1) {
    const question = cleanMultiline(block.slice(0, questionMark).map((item) => item.text));
    const answer = cleanMultiline(block.slice(questionMark + 1).map((item) => item.text));
    if (question && answer) {
      if (CJK_RE.test(question) && looksLikeChineseAnswer(answer)) {
        return makeChineseCards(question, answer, sourcePath, block[0].line, reverseCards);
      }
      return makeBasicCards(question, answer, sourcePath, block[0].line, false);
    }
  }
  const candidates = block.map((item) => ({ ...item, separator: findInlineSeparator(item.text) })).filter((item) => item.separator !== null);
  if (candidates.length > 0) {
    const cards = [];
    for (const candidate of candidates) {
      cards.push(
        ...inlineCards(
          candidate.text,
          candidate.separator,
          sourcePath,
          candidate.line,
          reverseCards
        )
      );
    }
    return cards;
  }
  return [];
}
function parseCards(markdown, sourcePath, options = {}) {
  const reverseCards = options.reverseCards === true;
  let text = markdown;
  const frontmatter = text.match(FRONTMATTER_RE);
  if (frontmatter) {
    text = blankOut(frontmatter[0]) + text.slice(frontmatter[0].length);
  }
  text = maskRegions(text, "%%", "%%");
  text = maskRegions(text, "<!--", "-->");
  const lines = text.split(/\r?\n/);
  const cards = [];
  let block = [];
  let fence = null;
  const flush = () => {
    if (block.length === 0) return;
    cards.push(...parseBlock(block, sourcePath, reverseCards));
    block = [];
  };
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    if (fence) {
      const closing = line.match(FENCE_CLOSE_RE);
      if (closing && closing[1][0] === fence.char && closing[1].length >= fence.length) {
        fence = null;
      }
      continue;
    }
    const opening = line.match(FENCE_RE);
    if (opening) {
      flush();
      fence = { char: opening[1][0], length: opening[1].length };
      continue;
    }
    if (trimmed === "") {
      flush();
      continue;
    }
    if (BLOCK_STARTER_RE.test(trimmed)) {
      flush();
      block.push({ text: line, line: i + 1 });
      flush();
      continue;
    }
    block.push({ text: line, line: i + 1 });
  }
  flush();
  const unique = /* @__PURE__ */ new Map();
  for (const card of cards) {
    if (!unique.has(card.id)) unique.set(card.id, card);
  }
  return [...unique.values()];
}

// src/settings.ts
var DEFAULT_SETTINGS = {
  folder: "",
  newCardsPerDay: 20,
  learningSteps: "1, 10",
  showStatusBar: true,
  reverseCards: false,
  exportPath: "obsidianki-export.tsv",
  language: "auto"
};
function normalizeFolder(folder) {
  return folder.trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
}
function isInFolder(path, folder) {
  const normalized = normalizeFolder(folder);
  if (!normalized) return true;
  return path === normalized || path === `${normalized}.md` || path.startsWith(`${normalized}/`);
}
function parseLearningSteps(input) {
  const steps = input.split(/[,\s]+/).map((part) => Number(part.replace(",", "."))).filter((value) => Number.isFinite(value) && value > 0).slice(0, 10);
  return steps.length > 0 ? steps : [1, 10];
}
function dateKey(timestamp) {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
function startOfToday(timestamp) {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

// src/i18n.ts
var en = {
  ribbonReview: "Review cards",
  ribbonStats: "Card statistics",
  "cmd.startReview": "Start review",
  "cmd.reviewCurrentNote": "Review cards from the current note",
  "cmd.sync": "Sync cards",
  "cmd.stats": "Show statistics",
  "cmd.exportTsv": "Export cards to TSV (Anki)",
  "cmd.exportCsv": "Export cards to CSV",
  "notice.synced": "Cards synced: {total} total, {added} added, {removed} removed.",
  "notice.syncError": "Could not read the cards. See the console for details.",
  "notice.noCardsNote": "There are no cards to review in this note.",
  "notice.noCards": "There are no cards to review.",
  "notice.openNote": "Open a note with cards.",
  "notice.noExport": "There are no cards to export.",
  "notice.exported": "Exported {count} cards to {path}",
  "notice.exportError": "Could not export the cards. See the console for details.",
  "notice.progressReset": "Progress reset.",
  "status.due": "Anki: {count} due",
  "status.done": "Anki: all reviewed",
  "status.title": "Overdue: {due}. New available: {available}.",
  "grade.again": "Again",
  "grade.hard": "Hard",
  "grade.good": "Good",
  "grade.easy": "Easy",
  "front.label.translation": "Translation",
  "front.label.hanzi": "Characters",
  "front.hint.reversed": "Recall the characters and pinyin",
  "front.hint.normal": "Recall the pinyin and translation",
  remaining: "{count} left",
  "aria.openNote": "Open note: {path}",
  "showAnswer": "Show answer",
  "hint.reveal": "Space or Enter \u2014 show the answer",
  answer: "Answer",
  "hint.grades": "1 \u2014 again \xB7 2 \u2014 hard \xB7 3 \u2014 good \xB7 4 \u2014 easy",
  "done.title": "Done!",
  "done.text": "Cards reviewed: {reviewed}. New: {newCount}.",
  "done.note": "{due} more due \u2014 you can start another session.",
  close: "Close",
  "stats.title": "Card statistics",
  "stats.total": "Total cards",
  "stats.due": "Due",
  "stats.new": "New",
  "stats.learning": "Learning",
  "stats.today": "Today",
  "stats.streak": "Day streak",
  "stats.chart": "Reviews in the last 14 days",
  "stats.start": "Start review",
  cancel: "Cancel",
  "duration.lessMinute": "<1 min",
  "duration.minutes": "{count} min",
  "duration.hours": "{count} h",
  "duration.days": "{count} d",
  "duration.months": "{count} mo",
  "duration.years": "{count} y",
  "settings.language": "Interface language",
  "settings.language.desc": "Language of the review window, commands, notifications and settings. Some labels update after reloading Obsidian.",
  "settings.auto": "Same as Obsidian",
  "settings.ru": "Russian",
  "settings.en": "English",
  "settings.cards": "Cards",
  "settings.folder": "Folder or note with cards",
  "settings.folder.desc": "A folder or a specific note with cards, for example \u201CEnglish\u201D or \u201CEnglish/Words\u201D. Leave empty to search the whole vault.",
  "settings.folder.placeholder": "English/Words",
  "settings.newPerDay": "New cards per day",
  "settings.newPerDay.desc": "How many new cards to show per day across all sessions.",
  "settings.learningSteps": "Learning steps",
  "settings.learningSteps.desc": "Intervals in minutes separated by commas. \u201C1, 10\u201D works like Anki: the card returns after 1 and 10 minutes, then moves to days.",
  "settings.reverse": "Reverse cards",
  "settings.reverse.desc": "Create reverse \u201Canswer \u2192 question\u201D cards. For Chinese cards the reverse side is translation \u2192 characters and pinyin. Off by default.",
  "settings.statusBar": "Status bar",
  "settings.statusBar.desc": "Show the number of cards due at the bottom of the window.",
  "settings.export": "Export",
  "settings.exportPath": "Export file",
  "settings.exportPath.desc": "Path inside the vault. The TSV and CSV export commands live in the command palette.",
  "settings.syntax": "Syntax",
  "settings.syntax.1": "A regular card is a question and an answer separated by two colons:",
  "settings.syntax.example1": "Capital of France::Paris\nHola::hello",
  "settings.syntax.2": "Three colons create an extra \u201Canswer \u2192 question\u201D card:",
  "settings.syntax.example2": "France:::Paris",
  "settings.syntax.3": "A multiline card is a question, a line with \u201C?\u201D, then the answer:",
  "settings.syntax.example3": "What is overfitting?\n?\nThe model memorizes noise in the training data\nand performs worse on new data.",
  "settings.syntax.4": "Chinese cards are detected automatically: characters, pinyin and translation.",
  "settings.syntax.example4": "\u6211:::w\u01D2 (I)\n\u4F60:::n\u01D0 (you)",
  "settings.syntax.5": "The translation can follow a dash or be a separate field:",
  "settings.syntax.example5": "\u6211:::w\u01D2 \u2014 I\n\u6211::w\u01D2::I",
  "settings.progress": "Progress",
  "settings.summary": "{total} cards in the collection, {due} due.",
  "settings.reset": "Reset progress",
  "settings.reset.desc": "Delete the review schedule and statistics. The cards themselves stay in your notes.",
  "settings.reset.button": "Reset",
  "settings.resetConfirm.title": "Reset progress?",
  "settings.resetConfirm.message": "All intervals, grades and statistics will be deleted. The cards in your notes will not change.",
  "settings.resetConfirm.confirm": "Reset"
};
var ru = {
  ribbonReview: "\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438",
  ribbonStats: "\u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A",
  "cmd.startReview": "\u041D\u0430\u0447\u0430\u0442\u044C \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u0435",
  "cmd.reviewCurrentNote": "\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u0438\u0437 \u0442\u0435\u043A\u0443\u0449\u0435\u0439 \u0437\u0430\u043C\u0435\u0442\u043A\u0438",
  "cmd.sync": "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438",
  "cmd.stats": "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0443",
  "cmd.exportTsv": "\u042D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u0432 TSV (Anki)",
  "cmd.exportCsv": "\u042D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u0432 CSV",
  "notice.synced": "\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u044B: \u0432\u0441\u0435\u0433\u043E {total}, \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u043E {added}, \u0443\u0434\u0430\u043B\u0435\u043D\u043E {removed}.",
  "notice.syncError": "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438. \u041F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u043E\u043B\u0438.",
  "notice.noCardsNote": "\u0412 \u044D\u0442\u043E\u0439 \u0437\u0430\u043C\u0435\u0442\u043A\u0435 \u043D\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u043A \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044E.",
  "notice.noCards": "\u041D\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u043A \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044E.",
  "notice.openNote": "\u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0437\u0430\u043C\u0435\u0442\u043A\u0443 \u0441 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430\u043C\u0438.",
  "notice.noExport": "\u041D\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u0434\u043B\u044F \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0430.",
  "notice.exported": "\u042D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u043E {count} \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u0432 {path}",
  "notice.exportError": "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438. \u041F\u043E\u0434\u0440\u043E\u0431\u043D\u043E\u0441\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u043E\u043B\u0438.",
  "notice.progressReset": "\u041F\u0440\u043E\u0433\u0440\u0435\u0441\u0441 \u0441\u0431\u0440\u043E\u0448\u0435\u043D.",
  "status.due": "\u0410\u043D\u043A\u0438: {count} \u043A \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044E",
  "status.done": "\u0410\u043D\u043A\u0438: \u0432\u0441\u0451 \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u043E",
  "status.title": "\u041F\u0440\u043E\u0441\u0440\u043E\u0447\u0435\u043D\u043E: {due}. \u041D\u043E\u0432\u044B\u0445 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u043E: {available}.",
  "grade.again": "\u0421\u043D\u043E\u0432\u0430",
  "grade.hard": "\u0422\u0440\u0443\u0434\u043D\u043E",
  "grade.good": "\u0425\u043E\u0440\u043E\u0448\u043E",
  "grade.easy": "\u041B\u0435\u0433\u043A\u043E",
  "front.label.translation": "\u041F\u0435\u0440\u0435\u0432\u043E\u0434",
  "front.label.hanzi": "\u0418\u0435\u0440\u043E\u0433\u043B\u0438\u0444\u044B",
  "front.hint.reversed": "\u0412\u0441\u043F\u043E\u043C\u043D\u0438\u0442\u0435 \u0438\u0435\u0440\u043E\u0433\u043B\u0438\u0444\u044B \u0438 \u043F\u0438\u043D\u044C\u0438\u043D\u044C",
  "front.hint.normal": "\u0412\u0441\u043F\u043E\u043C\u043D\u0438\u0442\u0435 \u043F\u0438\u043D\u044C\u0438\u043D\u044C \u0438 \u043F\u0435\u0440\u0435\u0432\u043E\u0434",
  remaining: "\u041E\u0441\u0442\u0430\u043B\u043E\u0441\u044C: {count}",
  "aria.openNote": "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0437\u0430\u043C\u0435\u0442\u043A\u0443: {path}",
  showAnswer: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043E\u0442\u0432\u0435\u0442",
  "hint.reveal": "\u041F\u0440\u043E\u0431\u0435\u043B \u0438\u043B\u0438 Enter \u2014 \u043F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043E\u0442\u0432\u0435\u0442",
  answer: "\u041E\u0442\u0432\u0435\u0442",
  "hint.grades": "1 \u2014 \u0441\u043D\u043E\u0432\u0430 \xB7 2 \u2014 \u0442\u0440\u0443\u0434\u043D\u043E \xB7 3 \u2014 \u0445\u043E\u0440\u043E\u0448\u043E \xB7 4 \u2014 \u043B\u0435\u0433\u043A\u043E",
  "done.title": "\u0413\u043E\u0442\u043E\u0432\u043E!",
  "done.text": "\u041F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u043E \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A: {reviewed}. \u041D\u043E\u0432\u044B\u0445: {newCount}.",
  "done.note": "\u041A \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044E \u0435\u0449\u0451 {due} \u2014 \u043C\u043E\u0436\u043D\u043E \u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u044C \u0441\u0435\u0441\u0441\u0438\u044E \u0437\u0430\u043D\u043E\u0432\u043E.",
  close: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C",
  "stats.title": "\u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A",
  "stats.total": "\u0412\u0441\u0435\u0433\u043E \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A",
  "stats.due": "\u041A \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044E",
  "stats.new": "\u041D\u043E\u0432\u044B\u0435",
  "stats.learning": "\u0412 \u043E\u0431\u0443\u0447\u0435\u043D\u0438\u0438",
  "stats.today": "\u0421\u0435\u0433\u043E\u0434\u043D\u044F",
  "stats.streak": "\u0421\u0435\u0440\u0438\u044F \u0434\u043D\u0435\u0439",
  "stats.chart": "\u041F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044F \u0437\u0430 14 \u0434\u043D\u0435\u0439",
  "stats.start": "\u041D\u0430\u0447\u0430\u0442\u044C \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u0435",
  cancel: "\u041E\u0442\u043C\u0435\u043D\u0430",
  "duration.lessMinute": "<1 \u043C\u0438\u043D",
  "duration.minutes": "{count} \u043C\u0438\u043D",
  "duration.hours": "{count} \u0447",
  "duration.days": "{count} \u0434\u043D",
  "duration.months": "{count} \u043C\u0435\u0441",
  "duration.years": "{count} \u0433",
  "settings.language": "\u042F\u0437\u044B\u043A \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430",
  "settings.language.desc": "\u042F\u0437\u044B\u043A \u043E\u043A\u043D\u0430 \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044F, \u043A\u043E\u043C\u0430\u043D\u0434, \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0439 \u0438 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043A. \u0427\u0430\u0441\u0442\u044C \u043F\u043E\u0434\u043F\u0438\u0441\u0435\u0439 \u043E\u0431\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u043F\u043E\u0441\u043B\u0435 \u043F\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438 Obsidian.",
  "settings.auto": "\u041A\u0430\u043A \u0432 Obsidian",
  "settings.ru": "\u0420\u0443\u0441\u0441\u043A\u0438\u0439",
  "settings.en": "\u0410\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439",
  "settings.cards": "\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0438",
  "settings.folder": "\u041F\u0430\u043F\u043A\u0430 \u0438\u043B\u0438 \u0437\u0430\u043C\u0435\u0442\u043A\u0430 \u0441 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430\u043C\u0438",
  "settings.folder.desc": "\u041C\u043E\u0436\u043D\u043E \u0443\u043A\u0430\u0437\u0430\u0442\u044C \u043F\u0430\u043F\u043A\u0443 \u0438\u043B\u0438 \u043A\u043E\u043D\u043A\u0440\u0435\u0442\u043D\u0443\u044E \u0437\u0430\u043C\u0435\u0442\u043A\u0443 \u0441 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430\u043C\u0438, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 \xAB\u0410\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439\xBB \u0438\u043B\u0438 \xAB\u0410\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439/\u0421\u043B\u043E\u0432\u0430\xBB. \u041F\u0443\u0441\u0442\u043E \u2014 \u0438\u0441\u043A\u0430\u0442\u044C \u0432\u043E \u0432\u0441\u0451\u043C \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435.",
  "settings.folder.placeholder": "\u0410\u043D\u0433\u043B\u0438\u0439\u0441\u043A\u0438\u0439/\u0421\u043B\u043E\u0432\u0430",
  "settings.newPerDay": "\u041D\u043E\u0432\u044B\u0445 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u0432 \u0434\u0435\u043D\u044C",
  "settings.newPerDay.desc": "\u0421\u043A\u043E\u043B\u044C\u043A\u043E \u043D\u043E\u0432\u044B\u0445 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0437\u0430 \u0434\u0435\u043D\u044C \u0432\u043E \u0432\u0441\u0435\u0445 \u0441\u0435\u0441\u0441\u0438\u044F\u0445.",
  "settings.learningSteps": "\u0428\u0430\u0433\u0438 \u043E\u0431\u0443\u0447\u0435\u043D\u0438\u044F",
  "settings.learningSteps.desc": "\u0418\u043D\u0442\u0435\u0440\u0432\u0430\u043B\u044B \u0432 \u043C\u0438\u043D\u0443\u0442\u0430\u0445 \u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u043F\u044F\u0442\u0443\u044E. \xAB1, 10\xBB \u2014 \u043A\u0430\u043A \u0432 Anki: \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0432\u0435\u0440\u043D\u0451\u0442\u0441\u044F \u0447\u0435\u0440\u0435\u0437 1 \u0438 10 \u043C\u0438\u043D\u0443\u0442, \u0437\u0430\u0442\u0435\u043C \u043F\u0435\u0440\u0435\u0439\u0434\u0451\u0442 \u043D\u0430 \u0434\u043D\u0438.",
  "settings.reverse": "\u041E\u0431\u0440\u0430\u0442\u043D\u044B\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438",
  "settings.reverse.desc": "\u0421\u043E\u0437\u0434\u0430\u0432\u0430\u0442\u044C \u043E\u0431\u0440\u0430\u0442\u043D\u044B\u0435 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \xAB\u043E\u0442\u0432\u0435\u0442 \u2192 \u0432\u043E\u043F\u0440\u043E\u0441\xBB. \u0414\u043B\u044F \u043A\u0438\u0442\u0430\u0439\u0441\u043A\u0438\u0445 \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u043E\u0431\u0440\u0430\u0442\u043D\u0430\u044F \u0441\u0442\u043E\u0440\u043E\u043D\u0430 \u2014 \u043F\u0435\u0440\u0435\u0432\u043E\u0434 \u2192 \u0438\u0435\u0440\u043E\u0433\u043B\u0438\u0444 \u0438 \u043F\u0438\u043D\u044C\u0438\u043D\u044C. \u041F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u043E.",
  "settings.statusBar": "\u041F\u0430\u043D\u0435\u043B\u044C \u0441\u0442\u0430\u0442\u0443\u0441\u0430",
  "settings.statusBar.desc": "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0432\u043D\u0438\u0437\u0443 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A \u043A \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044E.",
  "settings.export": "\u042D\u043A\u0441\u043F\u043E\u0440\u0442",
  "settings.exportPath": "\u0424\u0430\u0439\u043B \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0430",
  "settings.exportPath.desc": "\u041F\u0443\u0442\u044C \u0432\u043D\u0443\u0442\u0440\u0438 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0430. \u041A\u043E\u043C\u0430\u043D\u0434\u044B \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0430 \u0432 TSV \u0438 CSV \u043D\u0430\u0445\u043E\u0434\u044F\u0442\u0441\u044F \u0432 \u043F\u0430\u043B\u0438\u0442\u0440\u0435 \u043A\u043E\u043C\u0430\u043D\u0434.",
  "settings.syntax": "\u0421\u0438\u043D\u0442\u0430\u043A\u0441\u0438\u0441",
  "settings.syntax.1": "\u041E\u0431\u044B\u0447\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u2014 \u0432\u043E\u043F\u0440\u043E\u0441 \u0438 \u043E\u0442\u0432\u0435\u0442 \u0447\u0435\u0440\u0435\u0437 \u0434\u0432\u0430 \u0434\u0432\u043E\u0435\u0442\u043E\u0447\u0438\u044F:",
  "settings.syntax.example1": "\u0421\u0442\u043E\u043B\u0438\u0446\u0430 \u0424\u0440\u0430\u043D\u0446\u0438\u0438::\u041F\u0430\u0440\u0438\u0436\nHola::\u043F\u0440\u0438\u0432\u0435\u0442",
  "settings.syntax.2": "\u0422\u0440\u0438 \u0434\u0432\u043E\u0435\u0442\u043E\u0447\u0438\u044F \u0441\u043E\u0437\u0434\u0430\u044E\u0442 \u0435\u0449\u0451 \u043E\u0434\u043D\u0443 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \xAB\u043E\u0442\u0432\u0435\u0442 \u2192 \u0432\u043E\u043F\u0440\u043E\u0441\xBB:",
  "settings.syntax.example2": "\u0424\u0440\u0430\u043D\u0446\u0438\u044F:::\u041F\u0430\u0440\u0438\u0436",
  "settings.syntax.3": "\u041C\u043D\u043E\u0433\u043E\u0441\u0442\u0440\u043E\u0447\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u2014 \u0432\u043E\u043F\u0440\u043E\u0441, \u0441\u0442\u0440\u043E\u043A\u0430 \xAB?\xBB, \u043E\u0442\u0432\u0435\u0442:",
  "settings.syntax.example3": "\u0427\u0442\u043E \u0442\u0430\u043A\u043E\u0435 \u043F\u0435\u0440\u0435\u043E\u0431\u0443\u0447\u0435\u043D\u0438\u0435?\n?\n\u041C\u043E\u0434\u0435\u043B\u044C \u0437\u0430\u043F\u043E\u043C\u0438\u043D\u0430\u0435\u0442 \u0448\u0443\u043C \u043E\u0431\u0443\u0447\u0430\u044E\u0449\u0435\u0439 \u0432\u044B\u0431\u043E\u0440\u043A\u0438\n\u0438 \u0445\u0443\u0436\u0435 \u0440\u0430\u0431\u043E\u0442\u0430\u0435\u0442 \u043D\u0430 \u043D\u043E\u0432\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445.",
  "settings.syntax.4": "\u041A\u0438\u0442\u0430\u0439\u0441\u043A\u0430\u044F \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u0451\u0442\u0441\u044F \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438: \u0438\u0435\u0440\u043E\u0433\u043B\u0438\u0444\u044B, \u043F\u0438\u043D\u044C\u0438\u043D\u044C \u0438 \u043F\u0435\u0440\u0435\u0432\u043E\u0434.",
  "settings.syntax.example4": "\u6211:::w\u01D2 (\u044F)\n\u4F60:::n\u01D0 (\u0442\u044B)",
  "settings.syntax.5": "\u041F\u0435\u0440\u0435\u0432\u043E\u0434 \u043C\u043E\u0436\u043D\u043E \u043F\u0438\u0441\u0430\u0442\u044C \u043F\u043E\u0441\u043B\u0435 \u0442\u0438\u0440\u0435 \u0438\u043B\u0438 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u043C \u043F\u043E\u043B\u0435\u043C:",
  "settings.syntax.example5": "\u6211:::w\u01D2 \u2014 \u044F\n\u6211::w\u01D2::\u044F",
  "settings.progress": "\u041F\u0440\u043E\u0433\u0440\u0435\u0441\u0441",
  "settings.summary": "\u0421\u0435\u0439\u0447\u0430\u0441 \u0432 \u0431\u0430\u0437\u0435 {total} \u043A\u0430\u0440\u0442\u043E\u0447\u0435\u043A, \u043A \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044E {due}.",
  "settings.reset": "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u043F\u0440\u043E\u0433\u0440\u0435\u0441\u0441",
  "settings.reset.desc": "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0440\u0430\u0441\u043F\u0438\u0441\u0430\u043D\u0438\u0435 \u043F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u0439 \u0438 \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0443. \u0421\u0430\u043C\u0438 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u0432 \u0437\u0430\u043C\u0435\u0442\u043A\u0430\u0445 \u043E\u0441\u0442\u0430\u043D\u0443\u0442\u0441\u044F.",
  "settings.reset.button": "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C",
  "settings.resetConfirm.title": "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u043F\u0440\u043E\u0433\u0440\u0435\u0441\u0441?",
  "settings.resetConfirm.message": "\u0412\u0441\u0435 \u0438\u043D\u0442\u0435\u0440\u0432\u0430\u043B\u044B, \u043E\u0446\u0435\u043D\u043A\u0438 \u0438 \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430 \u0431\u0443\u0434\u0443\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u044B. \u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u0432 \u0437\u0430\u043C\u0435\u0442\u043A\u0430\u0445 \u043D\u0435 \u0438\u0437\u043C\u0435\u043D\u044F\u0442\u0441\u044F.",
  "settings.resetConfirm.confirm": "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C"
};
var current = "en";
var dictionary = en;
function detectLanguage(preference) {
  if (preference === "ru" || preference === "en") return preference;
  return obsidianLanguage() === "ru" ? "ru" : "en";
}
function obsidianLanguage() {
  var _a;
  try {
    const stored = window.localStorage.getItem("language");
    if (stored) return stored.toLowerCase().slice(0, 2);
  } catch (e) {
  }
  const moment = window.moment;
  const locale = (_a = moment == null ? void 0 : moment.locale) == null ? void 0 : _a.call(moment);
  return typeof locale === "string" ? locale.toLowerCase().slice(0, 2) : "en";
}
function setLanguage(preference) {
  current = detectLanguage(preference);
  dictionary = current === "ru" ? ru : en;
}
function t(key, vars) {
  var _a;
  const template = (_a = dictionary[key]) != null ? _a : en[key];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) => {
    const value = vars[name];
    return value === void 0 ? match : String(value);
  });
}

// src/srs.ts
var MINUTE = 60 * 1e3;
var HOUR = 60 * MINUTE;
var DAY = 24 * HOUR;
var DEFAULT_SRS_CONFIG = {
  learningSteps: [1, 10],
  graduatingInterval: 1,
  easyInterval: 4,
  newEase: 2.5,
  minEase: 1.3,
  maxEase: 2.8,
  hardFactor: 1.2,
  easyBonus: 1.3,
  againDelayMinutes: 1,
  hardDelayMinutes: 6
};
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
function makeCardState(card, now = Date.now(), config = DEFAULT_SRS_CONFIG) {
  return {
    ...card,
    due: now,
    interval: 0,
    ease: config.newEase,
    reps: 0,
    lapses: 0,
    step: 0,
    introduced: null,
    lastReview: null,
    suspended: false,
    reversed: card.reversed === true
  };
}
function isNew(state) {
  return state.introduced === null;
}
function isDue(state, now) {
  return !state.suspended && state.introduced !== null && state.due <= now;
}
function schedule(state, grade, now, config = DEFAULT_SRS_CONFIG) {
  const next = { ...state };
  const steps = config.learningSteps.length > 0 ? config.learningSteps : [1, 10];
  next.lastReview = now;
  if (next.introduced === null) next.introduced = now;
  if (grade === 0) {
    if (next.interval >= 1) next.lapses += 1;
    next.reps = 0;
    next.step = 0;
    next.interval = 0;
    next.ease = clamp(next.ease - 0.2, config.minEase, config.maxEase);
    next.due = now + config.againDelayMinutes * MINUTE;
    return next;
  }
  if (next.interval === 0) {
    if (grade === 1) {
      next.ease = clamp(next.ease - 0.15, config.minEase, config.maxEase);
      next.due = now + config.hardDelayMinutes * MINUTE;
      return next;
    }
    if (grade === 2) {
      if (next.step < steps.length) {
        next.due = now + steps[next.step] * MINUTE;
        next.step += 1;
      } else {
        next.interval = Math.max(1, Math.round(config.graduatingInterval));
        next.reps += 1;
        next.due = now + next.interval * DAY;
      }
      return next;
    }
    next.ease = clamp(next.ease + 0.15, config.minEase, config.maxEase);
    next.interval = Math.max(1, Math.round(config.easyInterval));
    next.reps += 1;
    next.step = 0;
    next.due = now + next.interval * DAY;
    return next;
  }
  if (grade === 1) {
    next.ease = clamp(next.ease - 0.15, config.minEase, config.maxEase);
    next.interval = Math.max(1, Math.round(next.interval * config.hardFactor));
  } else if (grade === 2) {
    next.interval = Math.max(1, Math.round(next.interval * next.ease));
  } else {
    next.interval = Math.max(
      1,
      Math.round(next.interval * state.ease * config.easyBonus)
    );
    next.ease = clamp(next.ease + 0.15, config.minEase, config.maxEase);
  }
  next.reps += 1;
  next.due = now + next.interval * DAY;
  return next;
}
function formatDuration(ms) {
  const minutes = Math.round(ms / MINUTE);
  if (minutes < 1) return t("duration.lessMinute");
  if (minutes < 60) return t("duration.minutes", { count: minutes });
  const hours = Math.round(ms / HOUR);
  if (hours < 24) return t("duration.hours", { count: hours });
  const days = Math.round(ms / DAY);
  if (days < 60) return t("duration.days", { count: days });
  const months = Math.round(days / 30.44);
  if (days < 365) return t("duration.months", { count: months });
  return t("duration.years", { count: (days / 365).toFixed(1) });
}
function previewIntervals(state, now, config = DEFAULT_SRS_CONFIG) {
  const preview = {};
  for (const grade of [0, 1, 2, 3]) {
    const next = schedule(state, grade, now, config);
    preview[grade] = formatDuration(next.due - now);
  }
  return preview;
}

// src/settings-tab.ts
var import_obsidian2 = require("obsidian");

// src/ui.ts
var import_obsidian = require("obsidian");
var MINUTE2 = 60 * 1e3;
var DAY2 = 24 * 60 * MINUTE2;
var GRADE_META = [
  { grade: 0, key: "grade.again", className: "again" },
  { grade: 1, key: "grade.hard", className: "hard" },
  { grade: 2, key: "grade.good", className: "good" },
  { grade: 3, key: "grade.easy", className: "easy" }
];
function dateKey2(timestamp) {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
var ReviewModal = class extends import_obsidian.Modal {
  constructor(app, plugin, queue) {
    super(app);
    this.reviewed = 0;
    this.newReviewed = 0;
    this.current = null;
    this.revealed = false;
    this.finished = false;
    this.components = [];
    this.plugin = plugin;
    this.queue = [...queue];
  }
  onOpen() {
    this.modalEl.addClass("obsidianki-modal");
    this.contentEl.addClass("obsidianki-content");
    this.scope.register([], "Space", (event) => {
      event.preventDefault();
      this.handleRevealKey();
      return false;
    });
    this.scope.register([], "Enter", (event) => {
      event.preventDefault();
      this.handleRevealKey();
      return false;
    });
    for (let index = 0; index < GRADE_META.length; index += 1) {
      this.scope.register([], String(index + 1), (event) => {
        if (!this.revealed) return true;
        event.preventDefault();
        void this.grade(index);
        return false;
      });
    }
    void this.renderNext();
  }
  onClose() {
    this.clearComponents();
    this.contentEl.empty();
    this.plugin.updateStatusBar();
  }
  handleRevealKey() {
    if (this.finished || this.revealed || !this.current) return;
    this.revealAnswer();
  }
  clearComponents() {
    for (const component of this.components) {
      component.unload();
    }
    this.components = [];
  }
  async renderMarkdown(markdown, el) {
    var _a, _b;
    const component = new import_obsidian.Component();
    component.load();
    this.components.push(component);
    try {
      await import_obsidian.MarkdownRenderer.render(
        this.app,
        markdown,
        el,
        (_b = (_a = this.current) == null ? void 0 : _a.sourcePath) != null ? _b : "",
        component
      );
    } catch (error) {
      console.error("Obsidianki: failed to render markdown", error);
      el.setText(markdown);
    }
  }
  renderFront(container, card) {
    const front = container.createDiv({ cls: "obsidianki-front" });
    if (card.kind === "zh") {
      const reversed = card.reversed === true;
      front.createDiv({
        cls: "obsidianki-front-label",
        text: t(reversed ? "front.label.translation" : "front.label.hanzi")
      });
      if (reversed) {
        front.createDiv({
          cls: "obsidianki-translation-front",
          text: card.translation || card.question
        });
      } else {
        front.createDiv({
          cls: "obsidianki-hanzi",
          text: card.hanzi || card.question
        });
      }
      front.createDiv({
        cls: "obsidianki-front-hint",
        text: t(reversed ? "front.hint.reversed" : "front.hint.normal")
      });
      return;
    }
    void this.renderMarkdown(card.question, front);
  }
  renderAnswerContent(container, card) {
    if (card.kind === "zh") {
      if (card.reversed === true) {
        container.createDiv({
          cls: "obsidianki-hanzi obsidianki-hanzi-small",
          text: card.hanzi || card.answer
        });
        if (card.pinyin) {
          container.createDiv({ cls: "obsidianki-pinyin", text: card.pinyin });
        }
        return;
      }
      if (card.pinyin) {
        container.createDiv({ cls: "obsidianki-pinyin", text: card.pinyin });
      }
      if (card.translation) {
        container.createDiv({ cls: "obsidianki-translation", text: card.translation });
      }
      if (!card.pinyin && !card.translation) {
        container.createDiv({ cls: "obsidianki-translation", text: card.answer });
      }
      return;
    }
    void this.renderMarkdown(card.answer, container);
  }
  async renderNext() {
    this.clearComponents();
    this.revealed = false;
    this.contentEl.empty();
    const now = Date.now();
    this.current = null;
    while (this.queue.length > 0) {
      const candidate = this.queue.shift();
      if (!candidate) break;
      if (isNew(candidate) && !this.plugin.canIntroduceNew(now)) continue;
      this.current = candidate;
      break;
    }
    if (!this.current) {
      this.renderFinished();
      return;
    }
    const card = this.current;
    const remaining = this.queue.length + 1;
    const root = this.contentEl.createDiv({ cls: "obsidianki-review" });
    const header = root.createDiv({ cls: "obsidianki-header" });
    const meta = header.createDiv({ cls: "obsidianki-header-meta" });
    meta.createSpan({
      cls: "obsidianki-remaining",
      text: t("remaining", { count: remaining })
    });
    const sourceButton = header.createEl("button", {
      cls: "obsidianki-source",
      attr: {
        title: card.sourcePath,
        "aria-label": t("aria.openNote", { path: card.sourcePath })
      }
    });
    (0, import_obsidian.setIcon)(sourceButton, "file-text");
    sourceButton.addEventListener("click", () => {
      void this.app.workspace.openLinkText(card.sourcePath, "", "tab");
    });
    const total = Math.max(1, this.reviewed + remaining);
    const progress = root.createDiv({ cls: "obsidianki-progress" });
    const fill = progress.createDiv({ cls: "obsidianki-progress-fill" });
    fill.style.width = `${Math.min(100, Math.round(this.reviewed / total * 100))}%`;
    const cardEl = root.createDiv({ cls: "obsidianki-card" });
    this.renderFront(cardEl, card);
    const actions = cardEl.createDiv({ cls: "obsidianki-actions" });
    const showButton = actions.createEl("button", {
      cls: "mod-cta obsidianki-show",
      text: t("showAnswer")
    });
    showButton.addEventListener("click", () => this.revealAnswer());
    const hint = root.createDiv({ cls: "obsidianki-hint" });
    hint.setText(t("hint.reveal"));
  }
  revealAnswer() {
    var _a, _b, _c;
    if (this.revealed || !this.current) return;
    this.revealed = true;
    const cardEl = this.contentEl.querySelector(".obsidianki-card");
    if (!cardEl) return;
    (_a = this.contentEl.querySelector(".obsidianki-actions")) == null ? void 0 : _a.remove();
    (_b = this.contentEl.querySelector(".obsidianki-hint")) == null ? void 0 : _b.remove();
    const answer = cardEl.createDiv({ cls: "obsidianki-answer" });
    answer.createDiv({ cls: "obsidianki-answer-label", text: t("answer") });
    const body = answer.createDiv({ cls: "obsidianki-answer-body" });
    this.renderAnswerContent(body, this.current);
    this.renderRatings(cardEl, this.current);
    const hint = (_c = this.contentEl.querySelector(".obsidianki-review")) == null ? void 0 : _c.createDiv({ cls: "obsidianki-hint" });
    hint == null ? void 0 : hint.setText(t("hint.grades"));
  }
  renderRatings(cardEl, state) {
    const now = Date.now();
    const preview = previewIntervals(state, now, this.plugin.getSrsConfig());
    const ratings = cardEl.createDiv({ cls: "obsidianki-ratings" });
    for (const item of GRADE_META) {
      const button = ratings.createEl("button", {
        cls: `obsidianki-grade obsidianki-grade-${item.className}`
      });
      button.createSpan({ cls: "obsidianki-grade-label", text: t(item.key) });
      button.createSpan({
        cls: "obsidianki-grade-interval",
        text: preview[item.grade]
      });
      button.createSpan({
        cls: "obsidianki-grade-key",
        text: String(item.grade + 1)
      });
      button.addEventListener("click", () => void this.grade(item.grade));
    }
  }
  async grade(grade) {
    if (!this.current || !this.revealed || this.finished) return;
    const state = this.plugin.cards[this.current.id];
    if (!state) {
      void this.renderNext();
      return;
    }
    this.revealed = false;
    const now = Date.now();
    const wasNew = isNew(state);
    const next = this.plugin.scheduleCard(state, grade, now);
    this.current = next;
    this.reviewed += 1;
    if (wasNew) this.newReviewed += 1;
    this.plugin.recordReview(now);
    await this.plugin.savePluginData();
    if (next.due <= now + 20 * MINUTE2 && !next.suspended) {
      this.queue.splice(Math.min(2, this.queue.length), 0, next);
    }
    void this.renderNext();
  }
  renderFinished() {
    this.finished = true;
    this.contentEl.empty();
    const root = this.contentEl.createDiv({
      cls: "obsidianki-review obsidianki-done"
    });
    const icon = root.createDiv({ cls: "obsidianki-done-icon" });
    (0, import_obsidian.setIcon)(icon, "check-circle");
    root.createDiv({ cls: "obsidianki-done-title", text: t("done.title") });
    root.createDiv({
      cls: "obsidianki-done-text",
      text: t("done.text", { reviewed: this.reviewed, newCount: this.newReviewed })
    });
    const due = this.plugin.getDueCount(Date.now());
    if (due > 0) {
      root.createDiv({
        cls: "obsidianki-done-note",
        text: t("done.note", { due })
      });
    }
    const closeButton = root.createEl("button", {
      cls: "mod-cta",
      text: t("close")
    });
    closeButton.addEventListener("click", () => this.close());
  }
};
var StatsModal = class extends import_obsidian.Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
    this.modalEl.addClass("obsidianki-modal", "obsidianki-stats-modal");
  }
  onOpen() {
    var _a, _b;
    this.titleEl.setText(t("stats.title"));
    const now = Date.now();
    const states = this.plugin.getScopedCards();
    const total = states.length;
    const newCount = states.filter((state) => isNew(state)).length;
    const learning = states.filter(
      (state) => state.introduced !== null && state.interval === 0
    ).length;
    const due = this.plugin.getDueCount(now);
    const today = (_a = this.plugin.history[dateKey2(now)]) != null ? _a : 0;
    const grid = this.contentEl.createDiv({ cls: "obsidianki-stats-grid" });
    this.stat(grid, t("stats.total"), total);
    this.stat(grid, t("stats.due"), due);
    this.stat(grid, t("stats.new"), newCount);
    this.stat(grid, t("stats.learning"), learning);
    this.stat(grid, t("stats.today"), today);
    this.stat(grid, t("stats.streak"), this.streak(now));
    const chartTitle = this.contentEl.createDiv({
      cls: "obsidianki-chart-title",
      text: t("stats.chart")
    });
    chartTitle.style.marginTop = "20px";
    const chart = this.contentEl.createDiv({ cls: "obsidianki-chart" });
    const days = [];
    for (let offset = 13; offset >= 0; offset -= 1) {
      const timestamp = now - offset * DAY2;
      const key = dateKey2(timestamp);
      days.push({
        key,
        label: String(new Date(timestamp).getDate()),
        count: (_b = this.plugin.history[key]) != null ? _b : 0
      });
    }
    const max = Math.max(1, ...days.map((day) => day.count));
    for (const day of days) {
      const column = chart.createDiv({ cls: "obsidianki-chart-column" });
      const bar = column.createDiv({ cls: "obsidianki-chart-bar" });
      bar.style.height = `${Math.max(2, Math.round(day.count / max * 100))}%`;
      bar.setAttribute("title", `${day.key}: ${day.count}`);
      if (day.count === 0) bar.addClass("is-empty");
      column.createDiv({ cls: "obsidianki-chart-label", text: day.label });
    }
    const footer = this.contentEl.createDiv({ cls: "obsidianki-stats-footer" });
    const startButton = footer.createEl("button", {
      cls: "mod-cta",
      text: t("stats.start")
    });
    startButton.addEventListener("click", () => {
      this.close();
      void this.plugin.startReview();
    });
  }
  stat(parent, label, value) {
    const block = parent.createDiv({ cls: "obsidianki-stat" });
    block.createDiv({ cls: "obsidianki-stat-value", text: String(value) });
    block.createDiv({ cls: "obsidianki-stat-label", text: label });
  }
  streak(now) {
    var _a, _b;
    let count = 0;
    let offset = 0;
    if (((_a = this.plugin.history[dateKey2(now)]) != null ? _a : 0) === 0) offset = 1;
    while (true) {
      const key = dateKey2(now - offset * DAY2);
      if (((_b = this.plugin.history[key]) != null ? _b : 0) > 0) {
        count += 1;
        offset += 1;
      } else {
        break;
      }
    }
    return count;
  }
};
var ConfirmModal = class extends import_obsidian.Modal {
  constructor(app, heading, message, confirmText, onConfirm) {
    super(app);
    this.heading = heading;
    this.message = message;
    this.confirmText = confirmText;
    this.onConfirm = onConfirm;
    this.modalEl.addClass("obsidianki-modal", "obsidianki-confirm-modal");
  }
  onOpen() {
    this.titleEl.setText(this.heading);
    this.contentEl.createEl("p", { text: this.message });
    const actions = this.contentEl.createDiv({ cls: "obsidianki-confirm-actions" });
    const cancel = actions.createEl("button", { text: t("cancel") });
    cancel.addEventListener("click", () => this.close());
    const confirm = actions.createEl("button", {
      cls: "mod-warning",
      text: this.confirmText
    });
    confirm.addEventListener("click", async () => {
      confirm.disabled = true;
      await this.onConfirm();
      this.close();
    });
  }
};

// src/settings-tab.ts
var ObsidiankiSettingTab = class extends import_obsidian2.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("obsidianki-settings");
    new import_obsidian2.Setting(containerEl).setName(t("settings.language")).setDesc(t("settings.language.desc")).addDropdown(
      (dropdown) => dropdown.addOption("auto", t("settings.auto")).addOption("ru", t("settings.ru")).addOption("en", t("settings.en")).setValue(this.plugin.settings.language).onChange(async (value) => {
        this.plugin.settings.language = value;
        await this.plugin.saveSettings();
        this.display();
      })
    );
    new import_obsidian2.Setting(containerEl).setName(t("settings.cards")).setHeading();
    new import_obsidian2.Setting(containerEl).setName(t("settings.folder")).setDesc(t("settings.folder.desc")).addText(
      (text) => text.setPlaceholder(t("settings.folder.placeholder")).setValue(this.plugin.settings.folder).onChange(async (value) => {
        this.plugin.settings.folder = normalizeFolder(value);
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian2.Setting(containerEl).setName(t("settings.newPerDay")).setDesc(t("settings.newPerDay.desc")).addSlider(
      (slider) => slider.setLimits(0, 100, 1).setValue(this.plugin.settings.newCardsPerDay).setDynamicTooltip().onChange(async (value) => {
        this.plugin.settings.newCardsPerDay = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian2.Setting(containerEl).setName(t("settings.learningSteps")).setDesc(t("settings.learningSteps.desc")).addText(
      (text) => text.setPlaceholder("1, 10").setValue(this.plugin.settings.learningSteps).onChange(async (value) => {
        this.plugin.settings.learningSteps = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian2.Setting(containerEl).setName(t("settings.reverse")).setDesc(t("settings.reverse.desc")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.reverseCards).onChange(async (value) => {
        this.plugin.settings.reverseCards = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian2.Setting(containerEl).setName(t("settings.statusBar")).setDesc(t("settings.statusBar.desc")).addToggle(
      (toggle) => toggle.setValue(this.plugin.settings.showStatusBar).onChange(async (value) => {
        this.plugin.settings.showStatusBar = value;
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian2.Setting(containerEl).setName(t("settings.export")).setHeading();
    new import_obsidian2.Setting(containerEl).setName(t("settings.exportPath")).setDesc(t("settings.exportPath.desc")).addText(
      (text) => text.setPlaceholder("obsidianki-export.tsv").setValue(this.plugin.settings.exportPath).onChange(async (value) => {
        this.plugin.settings.exportPath = value.trim() || "obsidianki-export.tsv";
        await this.plugin.saveSettings();
      })
    );
    new import_obsidian2.Setting(containerEl).setName(t("settings.syntax")).setHeading();
    const syntax = containerEl.createDiv({ cls: "obsidianki-syntax" });
    syntax.createEl("p", { text: t("settings.syntax.1") });
    syntax.createEl("pre", { text: t("settings.syntax.example1") });
    syntax.createEl("p", { text: t("settings.syntax.2") });
    syntax.createEl("pre", { text: t("settings.syntax.example2") });
    syntax.createEl("p", { text: t("settings.syntax.3") });
    syntax.createEl("pre", { text: t("settings.syntax.example3") });
    syntax.createEl("p", { text: t("settings.syntax.4") });
    syntax.createEl("pre", { text: t("settings.syntax.example4") });
    syntax.createEl("p", { text: t("settings.syntax.5") });
    syntax.createEl("pre", { text: t("settings.syntax.example5") });
    new import_obsidian2.Setting(containerEl).setName(t("settings.progress")).setHeading();
    const total = this.plugin.getScopedCards().length;
    const due = this.plugin.getDueCount(Date.now());
    containerEl.createEl("p", {
      cls: "obsidianki-settings-summary",
      text: t("settings.summary", { total, due })
    });
    new import_obsidian2.Setting(containerEl).setName(t("settings.reset")).setDesc(t("settings.reset.desc")).addButton(
      (button) => button.setButtonText(t("settings.reset.button")).setWarning().onClick(() => {
        new ConfirmModal(
          this.app,
          t("settings.resetConfirm.title"),
          t("settings.resetConfirm.message"),
          t("settings.resetConfirm.confirm"),
          async () => {
            await this.plugin.resetProgress();
            new import_obsidian2.Notice(t("notice.progressReset"));
            this.display();
          }
        ).open();
      })
    );
  }
};

// src/main.ts
var ObsidiankiPlugin = class extends import_obsidian3.Plugin {
  constructor() {
    super(...arguments);
    this.settings = { ...DEFAULT_SETTINGS };
    this.cards = {};
    this.history = {};
    this.statusBarEl = null;
    this.fileSyncTimers = /* @__PURE__ */ new Map();
    this.rescanTimer = null;
    this.syncInFlight = null;
  }
  async onload() {
    await this.loadPluginData();
    setLanguage(this.settings.language);
    this.addRibbonIcon("layers", t("ribbonReview"), () => {
      void this.startReview();
    });
    this.addRibbonIcon("bar-chart-2", t("ribbonStats"), () => {
      new StatsModal(this.app, this).open();
    });
    this.addCommand({
      id: "start-review",
      name: t("cmd.startReview"),
      callback: () => void this.startReview()
    });
    this.addCommand({
      id: "review-current-note",
      name: t("cmd.reviewCurrentNote"),
      callback: () => void this.startReviewCurrentNote()
    });
    this.addCommand({
      id: "sync-cards",
      name: t("cmd.sync"),
      callback: () => void this.syncVaultAndNotify()
    });
    this.addCommand({
      id: "show-stats",
      name: t("cmd.stats"),
      callback: () => new StatsModal(this.app, this).open()
    });
    this.addCommand({
      id: "export-tsv",
      name: t("cmd.exportTsv"),
      callback: () => void this.exportCards("tsv")
    });
    this.addCommand({
      id: "export-csv",
      name: t("cmd.exportCsv"),
      callback: () => void this.exportCards("csv")
    });
    this.addSettingTab(new ObsidiankiSettingTab(this.app, this));
    this.registerVaultEvents();
    this.registerInterval(
      window.setInterval(() => this.updateStatusBar(), 60 * 1e3)
    );
    this.app.workspace.onLayoutReady(() => {
      void this.syncVault().then(() => this.updateStatusBar());
    });
  }
  onunload() {
    for (const timer of this.fileSyncTimers.values()) {
      window.clearTimeout(timer);
    }
    this.fileSyncTimers.clear();
    if (this.rescanTimer !== null) {
      window.clearTimeout(this.rescanTimer);
      this.rescanTimer = null;
    }
    void this.savePluginData();
  }
  async loadPluginData() {
    var _a, _b;
    const raw = await this.loadData();
    this.settings = { ...DEFAULT_SETTINGS, ...(_a = raw == null ? void 0 : raw.settings) != null ? _a : {} };
    const limit = Number(this.settings.newCardsPerDay);
    this.settings.newCardsPerDay = Number.isFinite(limit) ? Math.max(0, Math.min(500, Math.round(limit))) : DEFAULT_SETTINGS.newCardsPerDay;
    this.settings.folder = normalizeFolder((_b = this.settings.folder) != null ? _b : "");
    this.settings.learningSteps = typeof this.settings.learningSteps === "string" && this.settings.learningSteps.trim().length > 0 ? this.settings.learningSteps : DEFAULT_SETTINGS.learningSteps;
    this.settings.showStatusBar = this.settings.showStatusBar !== false;
    this.settings.reverseCards = this.settings.reverseCards === true;
    this.settings.exportPath = typeof this.settings.exportPath === "string" && this.settings.exportPath.trim().length > 0 ? this.settings.exportPath.trim() : DEFAULT_SETTINGS.exportPath;
    this.cards = (raw == null ? void 0 : raw.cards) && typeof raw.cards === "object" ? raw.cards : {};
    this.history = (raw == null ? void 0 : raw.history) && typeof raw.history === "object" ? raw.history : {};
    for (const [id, state] of Object.entries(this.cards)) {
      if (!state || typeof state !== "object") {
        delete this.cards[id];
        continue;
      }
      if (state.kind !== "zh") state.kind = "basic";
      if (state.reversed !== true) state.reversed = false;
      if (typeof state.introduced !== "number") state.introduced = null;
      if (typeof state.lastReview !== "number") state.lastReview = null;
      if (typeof state.suspended !== "boolean") state.suspended = false;
    }
  }
  async savePluginData() {
    this.pruneHistory();
    await this.saveData({
      settings: this.settings,
      cards: this.cards,
      history: this.history
    });
  }
  async saveSettings() {
    this.settings.newCardsPerDay = Math.max(
      0,
      Math.min(500, Math.round(Number(this.settings.newCardsPerDay) || 0))
    );
    await this.savePluginData();
    setLanguage(this.settings.language);
    this.updateStatusBar();
    this.scheduleRescan();
  }
  getSrsConfig() {
    return {
      ...DEFAULT_SRS_CONFIG,
      learningSteps: parseLearningSteps(this.settings.learningSteps)
    };
  }
  scheduleCard(state, grade, now) {
    const next = schedule(state, grade, now, this.getSrsConfig());
    this.cards[state.id] = next;
    return next;
  }
  // ——— синхронизация заметок и карточек ———
  getCardFiles() {
    return this.app.vault.getMarkdownFiles().filter((file) => isInFolder(file.path, this.settings.folder));
  }
  syncVault() {
    if (this.syncInFlight) return this.syncInFlight;
    const promise = this.doSyncVault().finally(() => {
      this.syncInFlight = null;
    });
    this.syncInFlight = promise;
    return promise;
  }
  async doSyncVault() {
    var _a, _b;
    const now = Date.now();
    const files = this.getCardFiles();
    const seenByPath = /* @__PURE__ */ new Map();
    let added = 0;
    let updated = 0;
    let removed = 0;
    for (const file of files) {
      const content = await this.app.vault.cachedRead(file);
      const parsed = parseCards(content, file.path, {
        reverseCards: this.settings.reverseCards
      });
      const seen = /* @__PURE__ */ new Set();
      for (const card of parsed) {
        seen.add(card.id);
        const result = this.upsertCard(card, now);
        if (result === "added") added += 1;
        else if (result === "updated") updated += 1;
      }
      seenByPath.set(file.path, seen);
    }
    const statesByPath = /* @__PURE__ */ new Map();
    for (const [id, state] of Object.entries(this.cards)) {
      const ids = statesByPath.get(state.sourcePath);
      if (ids) ids.push(id);
      else statesByPath.set(state.sourcePath, [id]);
    }
    for (const file of files) {
      const seen = (_a = seenByPath.get(file.path)) != null ? _a : /* @__PURE__ */ new Set();
      for (const id of (_b = statesByPath.get(file.path)) != null ? _b : []) {
        if (!seen.has(id)) {
          delete this.cards[id];
          removed += 1;
        }
      }
    }
    const existingPaths = new Set(files.map((file) => file.path));
    for (const [id, state] of Object.entries(this.cards)) {
      if (isInFolder(state.sourcePath, this.settings.folder) && !existingPaths.has(state.sourcePath)) {
        delete this.cards[id];
        removed += 1;
      }
    }
    if (added > 0 || updated > 0 || removed > 0) {
      await this.savePluginData();
    } else {
      this.updateStatusBar();
    }
    return {
      total: Object.keys(this.cards).length,
      added,
      updated,
      removed
    };
  }
  async syncFile(file) {
    const now = Date.now();
    const content = await this.app.vault.cachedRead(file);
    const parsed = parseCards(content, file.path, {
      reverseCards: this.settings.reverseCards
    });
    const seen = /* @__PURE__ */ new Set();
    let added = 0;
    let updated = 0;
    let removed = 0;
    for (const card of parsed) {
      seen.add(card.id);
      const result = this.upsertCard(card, now);
      if (result === "added") added += 1;
      else if (result === "updated") updated += 1;
    }
    for (const [id, state] of Object.entries(this.cards)) {
      if (state.sourcePath === file.path && !seen.has(id)) {
        delete this.cards[id];
        removed += 1;
      }
    }
    if (added > 0 || updated > 0 || removed > 0) {
      await this.savePluginData();
    } else {
      this.updateStatusBar();
    }
    return {
      total: Object.keys(this.cards).length,
      added,
      updated,
      removed
    };
  }
  upsertCard(card, now) {
    const existing = this.cards[card.id];
    if (!existing) {
      this.cards[card.id] = makeCardState(card, now, this.getSrsConfig());
      return "added";
    }
    const changed = existing.question !== card.question || existing.answer !== card.answer || existing.kind !== card.kind || existing.hanzi !== card.hanzi || existing.pinyin !== card.pinyin || existing.translation !== card.translation || existing.sourcePath !== card.sourcePath || existing.line !== card.line || existing.reversed !== (card.reversed === true);
    existing.question = card.question;
    existing.answer = card.answer;
    existing.kind = card.kind;
    existing.hanzi = card.hanzi;
    existing.pinyin = card.pinyin;
    existing.translation = card.translation;
    existing.sourcePath = card.sourcePath;
    existing.line = card.line;
    existing.reversed = card.reversed === true;
    return changed ? "updated" : null;
  }
  registerVaultEvents() {
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (file instanceof import_obsidian3.TFile && file.extension === "md" && isInFolder(file.path, this.settings.folder)) {
          this.scheduleFileSync(file);
        }
      })
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        this.removeCardsForPath(file.path);
      })
    );
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        this.renameCards(oldPath, file.path);
      })
    );
  }
  scheduleFileSync(file) {
    const path = file.path;
    const existing = this.fileSyncTimers.get(path);
    if (existing !== void 0) window.clearTimeout(existing);
    const timer = window.setTimeout(() => {
      this.fileSyncTimers.delete(path);
      void this.syncFileByPath(path);
    }, 1200);
    this.fileSyncTimers.set(path, timer);
  }
  async syncFileByPath(path) {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (file instanceof import_obsidian3.TFile) await this.syncFile(file);
    this.updateStatusBar();
  }
  removeCardsForPath(path) {
    let changed = false;
    for (const [id, state] of Object.entries(this.cards)) {
      if (state.sourcePath === path || state.sourcePath.startsWith(`${path}/`)) {
        delete this.cards[id];
        changed = true;
      }
    }
    if (changed) {
      void this.savePluginData();
      this.updateStatusBar();
    }
  }
  renameCards(oldPath, newPath) {
    let changed = false;
    for (const state of Object.values(this.cards)) {
      if (state.sourcePath === oldPath) {
        state.sourcePath = newPath;
        changed = true;
      } else if (state.sourcePath.startsWith(`${oldPath}/`)) {
        state.sourcePath = newPath + state.sourcePath.slice(oldPath.length);
        changed = true;
      }
    }
    if (changed) {
      void this.savePluginData();
      this.updateStatusBar();
    }
  }
  scheduleRescan() {
    if (this.rescanTimer !== null) window.clearTimeout(this.rescanTimer);
    this.rescanTimer = window.setTimeout(() => {
      this.rescanTimer = null;
      void this.syncVault();
    }, 600);
  }
  async syncVaultAndNotify() {
    const result = await this.syncVault();
    new import_obsidian3.Notice(
      t("notice.synced", {
        total: result.total,
        added: result.added,
        removed: result.removed
      })
    );
  }
  // ——— очереди и статистика ———
  getScopedCards() {
    return Object.values(this.cards).filter(
      (state) => isInFolder(state.sourcePath, this.settings.folder)
    );
  }
  introducedToday(now) {
    const start = startOfToday(now);
    return this.getScopedCards().filter(
      (state) => state.introduced !== null && state.introduced >= start
    ).length;
  }
  getAvailableNew(now) {
    return Math.max(0, this.settings.newCardsPerDay - this.introducedToday(now));
  }
  canIntroduceNew(now) {
    return this.getAvailableNew(now) > 0;
  }
  getDueCount(now) {
    const states = this.getScopedCards();
    const due = states.filter((state) => isDue(state, now)).length;
    const fresh = states.filter((state) => isNew(state)).length;
    return due + Math.min(fresh, this.getAvailableNew(now));
  }
  buildQueue(now, onlyPath) {
    const inScope = onlyPath ? Object.values(this.cards).filter((state) => state.sourcePath === onlyPath) : this.getScopedCards();
    const due = inScope.filter(
      (state) => !state.suspended && state.introduced !== null && state.due <= now
    ).sort((left, right) => left.due - right.due);
    const fresh = this.shuffle(
      inScope.filter((state) => state.introduced === null)
    ).slice(0, this.getAvailableNew(now));
    return [...due, ...fresh];
  }
  shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  recordReview(now) {
    var _a;
    const key = dateKey(now);
    this.history[key] = ((_a = this.history[key]) != null ? _a : 0) + 1;
    this.pruneHistory(now);
  }
  pruneHistory(now = Date.now()) {
    const cutoff = dateKey(now - 400 * 24 * 60 * 60 * 1e3);
    for (const key of Object.keys(this.history)) {
      if (key < cutoff) delete this.history[key];
    }
  }
  async resetProgress() {
    this.cards = {};
    this.history = {};
    await this.savePluginData();
    await this.syncVault();
    this.updateStatusBar();
  }
  // ——— запуск сессий ———
  async startReview(specificPath) {
    try {
      if (specificPath) {
        const file = this.app.vault.getAbstractFileByPath(specificPath);
        if (file instanceof import_obsidian3.TFile) await this.syncFile(file);
      } else {
        await this.syncVault();
      }
    } catch (error) {
      console.error("Obsidianki: \u043E\u0448\u0438\u0431\u043A\u0430 \u0441\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u0438", error);
      new import_obsidian3.Notice(t("notice.syncError"));
      return;
    }
    const queue = this.buildQueue(Date.now(), specificPath);
    if (queue.length === 0) {
      new import_obsidian3.Notice(
        specificPath ? t("notice.noCardsNote") : t("notice.noCards")
      );
      this.updateStatusBar();
      return;
    }
    new ReviewModal(this.app, this, queue).open();
    this.updateStatusBar();
  }
  async startReviewCurrentNote() {
    const file = this.app.workspace.getActiveFile();
    if (!file || file.extension !== "md") {
      new import_obsidian3.Notice(t("notice.openNote"));
      return;
    }
    await this.startReview(file.path);
  }
  async exportCards(format) {
    try {
      await this.syncVault();
      const states = this.getScopedCards().sort(
        (left, right) => left.sourcePath.localeCompare(right.sourcePath) || left.line - right.line
      );
      if (states.length === 0) {
        new import_obsidian3.Notice(t("notice.noExport"));
        return;
      }
      const path = (0, import_obsidian3.normalizePath)(
        withExtension(this.settings.exportPath || "obsidianki-export.tsv", format)
      );
      await this.app.vault.adapter.write(path, buildExport(states, format, true));
      new import_obsidian3.Notice(t("notice.exported", { count: states.length, path }));
    } catch (error) {
      console.error("Obsidianki: \u043E\u0448\u0438\u0431\u043A\u0430 \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0430", error);
      new import_obsidian3.Notice(t("notice.exportError"));
    }
  }
  // ——— статус-бар ———
  ensureStatusBar() {
    if (this.statusBarEl) return;
    this.statusBarEl = this.addStatusBarItem();
    this.statusBarEl.addClass("obsidianki-status");
    this.statusBarEl.addEventListener("click", () => {
      void this.startReview();
    });
  }
  updateStatusBar() {
    var _a;
    if (!this.settings.showStatusBar) {
      (_a = this.statusBarEl) == null ? void 0 : _a.hide();
      return;
    }
    this.ensureStatusBar();
    if (!this.statusBarEl) return;
    this.statusBarEl.show();
    const now = Date.now();
    const states = this.getScopedCards();
    const due = states.filter((state) => isDue(state, now)).length;
    const fresh = states.filter((state) => isNew(state)).length;
    const available = Math.min(fresh, this.getAvailableNew(now));
    const count = due + available;
    this.statusBarEl.setText(
      count > 0 ? t("status.due", { count }) : t("status.done")
    );
    this.statusBarEl.toggleClass("obsidianki-status-due", count > 0);
    this.statusBarEl.setAttribute(
      "title",
      t("status.title", { due, available })
    );
  }
};
