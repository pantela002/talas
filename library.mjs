import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createDeck } from './deck.mjs';

export function library(directory) {
  const bank = JSON.parse(readFileSync(new URL('./data/sr.json', import.meta.url), 'utf8'));
  const history = new Map();
  const file = directory && join(directory, 'played.json');
  if (directory) {
    mkdirSync(directory, { recursive: true });
    if (existsSync(file)) {
      for (const [key, ids] of Object.entries(JSON.parse(readFileSync(file, 'utf8')))) {
        history.set(key, ids);
      }
    }
  }
  // Only the server deals cards. Save IDs between game nights, never player names or room codes.
  const storage = {
    getItem(key) {
      return JSON.stringify(history.get(key));
    },
    setItem(key, value) {
      history.set(key, JSON.parse(value));
      if (file) {
        writeFileSync(file + '.tmp', JSON.stringify(Object.fromEntries(history)));
        renameSync(file + '.tmp', file);
      }
    }
  };
  const words = bank.words.filter(({ word }) => /^[a-zčćžšđ]{4,8}$/u.test(word));
  return createDeck({ ...bank, words }, storage);
}
