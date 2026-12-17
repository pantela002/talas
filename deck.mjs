import { shuffled } from './public/catalog.js';

function deal(storage, key, rows, count) {
  if (!Number.isInteger(count) || count < 1 || count > rows.length) {
    throw new RangeError(`Cannot deal ${count} of ${rows.length} items from ${key}`);
  }
  const byId = new Map(rows.map(row => [row.id, row]));
  const ids = [...byId.keys()];
  if (byId.size !== rows.length || ids.some(id => typeof id !== "string" || !id)) {
    throw new Error(`Missing or duplicate IDs in ${key}`);
  }
  const saved = JSON.parse(storage.getItem(key) ?? "[]");
  if (!Array.isArray(saved) || saved.some(id => typeof id !== "string")) {
    throw new Error(`Invalid history for ${key}`);
  }

  const used = new Set(saved.filter(id => byId.has(id)));
  let available = ids.filter(id => !used.has(id));
  const picks = [];
  while (picks.length < count) {
    if (!available.length) {
      // A three-word offer may straddle a refill. Never repeat an item in that offer.
      const skip = new Set(picks);
      const room = ids.length - (count - picks.length);
      for (const id of [...used].reverse()) {
        if (skip.size >= Math.min(3, room)) break;
        skip.add(id);
      }
      available = ids.filter(id => !skip.has(id));
      used.clear();
    }
    const index = Math.floor(Math.random() * available.length);
    const [id] = available.splice(index, 1);
    picks.push(id);
    used.add(id);
  }
  storage.setItem(key, JSON.stringify([...used]));
  return picks.map(id => byId.get(id));
}

export function createDeck(bank, storage) {
  if (bank.version !== 1 || !bank.questions?.length || !bank.words?.length) {
    throw new Error("Expected a v1 question and word bank");
  }
  const categories = [...new Set(bank.questions.map(q => q.category))];
  const prefix = `talas:${bank.language}:`;
  return {
    quizOrder() {
      return shuffled(categories);
    },
    question(category) {
      const pool = bank.questions.filter(q => q.category === category);
      const [q] = deal(storage, prefix + "quiz:" + category, pool, 1);
      const options = shuffled([q.correct, ...q.wrong]);
      return { id: q.id, category, prompt: q.prompt, options, correctIndex: options.indexOf(q.correct) };
    },
    words(count) {
      return deal(storage, prefix + "words", bank.words, count);
    },
    drawing() {
      const [subject] = deal(storage, prefix + "drawing", bank.words, 1);
      const other = shuffled(bank.words.filter(item => item.id !== subject.id)).slice(0, 3);
      return { word: subject.word, options: shuffled([subject, ...other]).map(item => item.word) };
    },
    prompts(kind, items, count = 1) {
      return deal(storage, prefix + kind, items, count);
    }
  };
}
