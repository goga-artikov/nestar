# 2-dars — MongoDB, Schema modellar, enum'lar (2-dekabr)

## Commit'lar
1. `bfbeed4` 22:43 — fix: connect MongoDB database
2. `b584701` 23:05 — feat: create Schema Models and project enums

---

## 1. MongoDB'ga ulanish (DatabaseModule)
- `MongooseModule.forRootAsync(...)` → bazaga ulanadi.
- Qaysi baza? `NODE_ENV === 'production'` bo'lsa **MONGO_PROD**, aks holda **MONGO_DEV**.
- Konstruktorda `connection.readyState === 1` tekshiriladi:
  - 1 bo'lsa → terminalda **"MongoDB is connected into development db"**
  - bo'lmasa → **"DB is not connected!"**

## 2. Schema — bazadagi hujjat qolipi
Schema = bazaga yoziladigan ma'lumotning **shakli va qoidalari**.

Masalan **Member** schema'sida:
- `memberType` — USER / AGENT / ADMIN, standart: **USER**
- `memberStatus` — ACTIVE / BLOCK / DELETE, standart: **ACTIVE**
- `memberPhone`, `memberNick` — **unique** (takrorlanmaydi), majburiy
- `memberPassword` — `select: false` → oddiy so'rovda parol **qaytmaydi** (xavfsizlik)
- `memberViews`, `memberLikes` va boshqa hisoblagichlar

Yaratilgan schema'lar: Member, Property, BoardArticle, Comment, Like, View, Follow, Notice, Notification.

**View schema'si alohida qoida bilan:**
- `memberId + viewRefId` birgalikda **unique** → bitta member bitta narsani faqat **bir marta** "ko'rgan" deb yoziladi.
- `timestamps: true` → `createdAt`, `updatedAt` o'zi qo'shiladi.

## 3. Enum — tayyor tanlovlar ro'yxati
Enum = "faqat shu qiymatlardan biri bo'lishi mumkin".
- `MemberType`: USER, AGENT, ADMIN
- `MemberStatus`: ACTIVE, BLOCK, DELETE
- `MemberAuthType`: PHONE, EMAIL, TELEGRAM
- `ViewGroup`: MEMBER, ARTICLE, PROPERTY

`registerEnumType(...)` → enum'ni **GraphQL**'ga tanitadi (aks holda GraphQL uni bilmaydi).

---

## Eslab qol
- **Schema** = baza uchun qolip va qoidalar (majburiy, unique, default).
- **select: false** = parol so'rovlarda o'zi chiqmaydi.
- **Enum** = ruxsat etilgan qiymatlar ro'yxati; GraphQL uchun `registerEnumType` shart.
- **View unique index** = bir odam bir narsani bir marta ko'radi.
