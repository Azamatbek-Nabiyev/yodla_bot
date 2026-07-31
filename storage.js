// storage.js
// So'zlar va obunachilarni oddiy JSON fayllarda saqlaydi.
// Kichik/shaxsiy bot uchun bu yetarli — ma'lumotlar bazasi shart emas.

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const WORDS_FILE = path.join(DATA_DIR, 'words.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(WORDS_FILE)) fs.writeFileSync(WORDS_FILE, '[]', 'utf8');
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]', 'utf8');
}

function readJson(file) {
  ensureDataFiles();
  try {
    const raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw || '[]');
  } catch (err) {
    console.error(`Faylni o'qishda xato (${file}):`, err.message);
    return [];
  }
}

function writeJson(file, data) {
  ensureDataFiles();
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

// ---------- So'zlar ----------

function getWords() {
  return readJson(WORDS_FILE);
}

function addWord(word, meaning, example) {
  const words = getWords();
  const newWord = {
    id: Date.now(),
    word: word.trim(),
    meaning: meaning.trim(),
    example: (example || '').trim(),   // misol gap (ixtiyoriy)
    addedAt: new Date().toISOString(),
    lastSentAt: null,   // hali yuborilmagan so'zlar birinchi navbatda yuboriladi
    sentCount: 0,
  };
  words.push(newWord);
  writeJson(WORDS_FILE, words);
  return newWord;
}

function deleteWord(id) {
  const words = getWords();
  const idx = words.findIndex((w) => w.id === id);
  if (idx === -1) return false;
  words.splice(idx, 1);
  writeJson(WORDS_FILE, words);
  return true;
}

// Har kuni yuborish uchun navbatdagi so'zni tanlaydi:
// hech qachon yuborilmagan so'zlar ustuvor, so'ng eng uzoq vaqt oldin yuborilgani.
function getNextWordToSend() {
  const words = getWords();
  if (words.length === 0) return null;

  const sorted = [...words].sort((a, b) => {
    if (a.lastSentAt === null && b.lastSentAt === null) return a.addedAt.localeCompare(b.addedAt);
    if (a.lastSentAt === null) return -1;
    if (b.lastSentAt === null) return 1;
    return new Date(a.lastSentAt) - new Date(b.lastSentAt);
  });

  return sorted[0];
}

function markWordAsSent(id) {
  const words = getWords();
  const w = words.find((x) => x.id === id);
  if (!w) return;
  w.lastSentAt = new Date().toISOString();
  w.sentCount = (w.sentCount || 0) + 1;
  writeJson(WORDS_FILE, words);
}

function getRandomWord() {
  const words = getWords();
  if (words.length === 0) return null;
  return words[Math.floor(Math.random() * words.length)];
}

// ---------- Foydalanuvchilar (obunachilar) ----------

function getUsers() {
  return readJson(USERS_FILE);
}

function addUser(chatId) {
  const users = getUsers();
  if (!users.includes(chatId)) {
    users.push(chatId);
    writeJson(USERS_FILE, users);
  }
}

function removeUser(chatId) {
  const users = getUsers();
  const idx = users.indexOf(chatId);
  if (idx !== -1) {
    users.splice(idx, 1);
    writeJson(USERS_FILE, users);
  }
}

module.exports = {
  getWords,
  addWord,
  deleteWord,
  getNextWordToSend,
  markWordAsSent,
  getRandomWord,
  getUsers,
  addUser,
  removeUser,
};