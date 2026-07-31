// bot.js
// Har kuni yangi so'z yuboruvchi Telegram bot — TUGMALI (knopkali) interfeys.
// Buyruqlarni qo'lda yozish shart emas: pastdagi menyu tugmalaridan foydalaning.

require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');
const cron = require('node-cron');
const storage = require('./storage');

const BOT_TOKEN = process.env.BOT_TOKEN;
const SEND_TIME = process.env.SEND_TIME || '09:00';       // HH:MM (24-soat)
const TIMEZONE = process.env.TIMEZONE || 'Asia/Tashkent';

if (!BOT_TOKEN) {
  console.error('XATO: .env faylida BOT_TOKEN topilmadi. README.md ga qarang.');
  process.exit(1);
}

const bot = new Telegraf(BOT_TOKEN);

// ---------- Tugma matnlari ----------

const BTN_ADD = "➕ So'z qo'shish";
const BTN_LIST = "📚 So'zlarim";
const BTN_RANDOM = '🎲 Tasodifiy so\'z';
const BTN_UNSUB = '⏹ Obunani to\'xtatish';
const BTN_SUB = '▶️ Obuna bo\'lish';
const BTN_HELP = '❓ Yordam';

// So'z qo'shish jarayoni: chatId -> { step: 'word'|'meaning'|'example', word, meaning }
const pendingAdd = new Map();

const SKIP_EXAMPLE = "➡️ O'tkazib yuborish";

// ---------- Yordamchi funksiyalar ----------

function isSubscribed(chatId) {
  return storage.getUsers().includes(chatId);
}

function mainMenu(chatId) {
  const subBtn = isSubscribed(chatId) ? BTN_UNSUB : BTN_SUB;
  return Markup.keyboard([
    [BTN_ADD, BTN_LIST],
    [BTN_RANDOM, subBtn],
    [BTN_HELP],
  ]).resize();
}

function formatWord(w) {
  let text = `📘 ${w.word}\n➡️ ${w.meaning}`;
  if (w.example) text += `\n💬 ${w.example}`;
  return text;
}

function wordsListKeyboard() {
  const words = storage.getWords();
  const buttons = words.map((w) => [
    Markup.button.callback(`❌ ${w.word}`, `delete_${w.id}`),
  ]);
  return Markup.inlineKeyboard(buttons);
}

function wordsListText() {
  const words = storage.getWords();
  if (words.length === 0) {
    return "Hozircha so'zlar yo'q. \"➕ So'z qo'shish\" tugmasini bosing.";
  }
  const lines = words
    .map((w, i) => {
      let line = `${i + 1}. ${w.word} — ${w.meaning}`;
      if (w.example) line += `\n    💬 ${w.example}`;
      return line;
    })
    .join('\n');
  return `📚 So'zlaringiz (${words.length} ta):\n\n${lines}\n\nO'chirish uchun pastdagi tugmalardan birini bosing 👇`;
}

// ---------- /start va asosiy menyu ----------

bot.start((ctx) => {
  storage.addUser(ctx.chat.id);
  ctx.reply(
    `Salom, ${ctx.from.first_name}! 👋\n\n` +
      `Men har kuni soat ${SEND_TIME} da sizga yangi so'z yuboraman.\n\n` +
      `Pastdagi tugmalardan foydalaning 👇`,
    mainMenu(ctx.chat.id)
  );
});

bot.hears(BTN_HELP, (ctx) => {
  ctx.reply(
    "Qanday foydalanish mumkin:\n\n" +
      `${BTN_ADD} — yangi so'z qo'shish\n` +
      `${BTN_LIST} — so'zlaringizni ko'rish va o'chirish\n` +
      `${BTN_RANDOM} — hozir tasodifiy so'z olish\n` +
      `${BTN_UNSUB} / ${BTN_SUB} — kunlik yuborishni yoqish yoki o'chirish\n\n` +
      `Har kuni soat ${SEND_TIME} da (${TIMEZONE}) sizga avtomatik yangi so'z keladi.`,
    mainMenu(ctx.chat.id)
  );
});

// ---------- So'z qo'shish ----------

bot.hears(BTN_ADD, (ctx) => {
  pendingAdd.set(ctx.chat.id, { step: 'word' });
  ctx.reply("Yangi so'zni yuboring (masalan: apple)", Markup.removeKeyboard());
});

// ---------- Ro'yxat va o'chirish ----------

bot.hears(BTN_LIST, (ctx) => {
  ctx.reply(wordsListText(), wordsListKeyboard());
});

bot.action(/^delete_(\d+)$/, async (ctx) => {
  const id = Number(ctx.match[1]);
  const ok = storage.deleteWord(id);
  await ctx.answerCbQuery(ok ? "O'chirildi ✅" : 'Topilmadi');
  try {
    await ctx.editMessageText(wordsListText(), wordsListKeyboard());
  } catch (err) {
    // Xabar o'zgarmagan bo'lsa Telegram xato beradi — buni e'tiborsiz qoldirish mumkin
  }
});

// ---------- Tasodifiy so'z ----------

bot.hears(BTN_RANDOM, (ctx) => {
  const w = storage.getRandomWord();
  if (!w) return ctx.reply("Hozircha so'zlar yo'q. \"➕ So'z qo'shish\" tugmasini bosing.");
  ctx.reply(formatWord(w));
});

// ---------- Obuna holatini almashtirish ----------

bot.hears(BTN_UNSUB, (ctx) => {
  storage.removeUser(ctx.chat.id);
  ctx.reply("Kunlik yuborish to'xtatildi.", mainMenu(ctx.chat.id));
});

bot.hears(BTN_SUB, (ctx) => {
  storage.addUser(ctx.chat.id);
  ctx.reply('Kunlik yuborish yoqildi ✅', mainMenu(ctx.chat.id));
});

// ---------- Erkin matn (asosan so'z qo'shish uchun) ----------

bot.on('text', (ctx) => {
  const chatId = ctx.chat.id;
  const text = ctx.message.text.trim();

  if (!pendingAdd.has(chatId)) {
    // Hech qanday jarayon kutilmayotgan bo'lsa — menyudan foydalanishni eslatamiz
    return ctx.reply("Iltimos, pastdagi menyu tugmalaridan foydalaning 👇", mainMenu(chatId));
  }

  const state = pendingAdd.get(chatId);

  if (state.step === 'word') {
    if (!text) return ctx.reply("So'zni yuboring (masalan: apple)");
    state.word = text;
    state.step = 'meaning';
    return ctx.reply(`Endi "${text}" so'zining tarjimasini yuboring (masalan: olma)`);
  }

  if (state.step === 'meaning') {
    if (!text) return ctx.reply('Tarjimani yuboring (masalan: olma)');
    state.meaning = text;
    state.step = 'example';
    return ctx.reply(
      `Endi shu so'z ishtirokidagi bitta misol gap yuboring.\n(Ixtiyoriy — kerak bo'lmasa "${SKIP_EXAMPLE}" tugmasini bosing)`,
      Markup.keyboard([[SKIP_EXAMPLE]]).resize()
    );
  }

  if (state.step === 'example') {
    const example = text === SKIP_EXAMPLE ? '' : text;
    const saved = storage.addWord(state.word, state.meaning, example);
    pendingAdd.delete(chatId);
    return ctx.reply(`✅ Qo'shildi:\n${formatWord(saved)}`, mainMenu(chatId));
  }
});

// ---------- Kunlik yuborish (cron) ----------

function parseSendTime(value) {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return { hour: 9, minute: 0 };
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

async function sendDailyWord() {
  const users = storage.getUsers();
  if (users.length === 0) return;

  const word = storage.getNextWordToSend();
  if (!word) {
    console.log("Kunlik yuborish: so'zlar ro'yxati bo'sh, hech kimga yuborilmadi.");
    return;
  }

  for (const chatId of users) {
    try {
      await bot.telegram.sendMessage(chatId, `🌅 Bugungi so'z:\n\n${formatWord(word)}`);
    } catch (err) {
      console.error(`Foydalanuvchi ${chatId} ga yuborishda xato:`, err.message);
    }
  }

  storage.markWordAsSent(word.id);
  console.log(`Kunlik so'z yuborildi: "${word.word}" (${users.length} foydalanuvchiga)`);
}

const { hour, minute } = parseSendTime(SEND_TIME);
const cronExpression = `${minute} ${hour} * * *`;

cron.schedule(cronExpression, sendDailyWord, { timezone: TIMEZONE });
console.log(`Kunlik jo'natish jadvali: har kuni soat ${SEND_TIME} (${TIMEZONE})`);

// ---------- Botni ishga tushirish ----------

bot.launch();
console.log("Bot ishga tushdi. To'xtatish uchun Ctrl+C bosing.");

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));