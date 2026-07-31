# So'z Bot — har kuni yangi so'z yuboruvchi Telegram bot

Siz `/add` buyrug'i orqali yangi so'zlarni qo'shasiz, bot esa har kuni belgilangan
vaqtda (standart: soat 09:00, Toshkent vaqti) navbatdagi so'zni sizga avtomatik
yuboradi. So'zlar oddiy JSON faylda (`data/words.json`) saqlanadi — alohida
ma'lumotlar bazasi kerak emas.

## 1. Bot yaratish (Telegram tomonda)

1. Telegramda **@BotFather** ga yozing.
2. `/newbot` buyrug'ini yuboring va ko'rsatmalarga amal qiling.
3. BotFather sizga **token** beradi — u shunday ko'rinishda bo'ladi:
   `123456789:AAExampleTokenHere`. Uni saqlab qo'ying.

## 2. O'rnatish

```bash
cd soz-bot
npm install
```

`.env.example` faylidan nusxa oling va o'zingizning tokeningizni kiriting:

```bash
cp .env.example .env
```

`.env` faylini oching va `BOT_TOKEN` qatoriga BotFather bergan tokenni qo'ying.
Xohlasangiz `SEND_TIME` (yuborish vaqti) va `TIMEZONE` ni ham o'zgartiring.

## 3. Ishga tushirish

```bash
npm start
```

Konsolda `Bot ishga tushdi...` degan xabarni ko'rsangiz — tayyor. Endi
Telegramda botingizni toping va `/start` bosing.

## 4. Foydalanish (Telegram ichida)

| Buyruq | Vazifasi |
|---|---|
| `/start` | Botga obuna bo'lish, kunlik so'zlarni qabul qila boshlash |
| `/add so'z - tarjima` | Yangi so'z qo'shish. Masalan: `/add apple - olma` |
| `/list` | Barcha qo'shilgan so'zlaringizni ko'rish |
| `/random` | Hozir tasodifiy so'z olish |
| `/delete id` | So'zni o'chirish (id `/list` da ko'rinadi) |
| `/stop` | Kunlik yuborishni to'xtatish |
| `/help` | Yordam matni |

Bot har kuni barcha qo'shilgan so'zlar orasidan **hali yuborilmagan yoki eng
uzoq vaqt oldin yuborilgan** so'zni tanlab yuboradi — shu tariqa so'zlar
navbat bilan takrorlanmasdan aylanadi.

## 5. Doimiy ishlashi uchun (server/VPS da)

Kompyuteringiz o'chsa bot ham to'xtaydi. Doimiy ishlashi uchun uni serverga
qo'yib, `pm2` bilan fonda ishga tushiring:

```bash
npm install -g pm2
pm2 start bot.js --name soz-bot
pm2 save
pm2 startup   # kompyuter qayta yoqilganda avtomatik ishga tushishi uchun
```

## Loyihaning tuzilishi

```
soz-bot/
├── bot.js          # asosiy bot logikasi va buyruqlar
├── storage.js       # so'zlarni JSON faylda saqlash/o'qish
├── data/
│   ├── words.json   # qo'shilgan so'zlar (avtomatik yaratiladi)
│   └── users.json   # obunachilar ro'yxati (avtomatik yaratiladi)
├── .env              # tokeningiz (o'zingiz yaratasiz, git ga tushmaydi)
├── .env.example
└── package.json
```
