# 6-dars — Parol hash va JWT token (9-dekabr)

## Commit'lar
1. `e94f58f` 21:13 — feat: hashing password via bcryptjs
2. `d826219` 21:51 — fix: creation and verification jwt

---

## 1. Parolni hash qilish (bcrypt)
**Muammo:** parol bazada ochiq tursa, baza o'g'irlansa — hamma parollar ochiladi.
**Yechim:** bazaga parolning o'zi emas, **hash**'i yoziladi.

- **Hash** — bir tomonlama: undan asl parolni qaytarib bo'lmaydi.
- **Salt** — har safar qo'shiladigan tasodifiy qo'shimcha → bir xil parol ham har xil hash beradi.

AuthService'dagi 2 ta metod:
- `hashPassword(parol)` → signup paytida parolni hash qiladi.
- `comparePasswords(kiritilgan, hash)` → login paytida solishtiradi.
  - Qayta hash qilib `===` qilish **ishlamaydi** (salt boshqacha bo'ladi). Shuning uchun `bcrypt.compare`.

## 2. JWT token — "propusk karta"
Login yoki signup bo'lgan member'ga **token** beriladi.
Keyingi har bir so'rovda klient tokenni header'da yuboradi:
`Authorization: Bearer <token>`

**JWT tuzilishi:** `header.payload.signature`
- **header** — algoritm
- **payload** — member ma'lumotlari (base64, **shifrlanmagan**, har kim o'qiy oladi!)
- **signature** — imzo (maxfiy kalit bilan). Payload o'zgartirilsa → imzo mos kelmaydi.

## 3. AuthModule sozlamasi
- `JwtModule.register({ secret, signOptions: { expiresIn: '30d' } })`
  - **secret** — .env'dagi `SECRET_TOKEN` (imzo kaliti)
  - **expiresIn: 30d** — token 30 kun amal qiladi
- `exports: [AuthService]` → boshqa modullar (Member) ishlata olishi uchun.

## 4. Token yaratish va tekshirish
- `createToken(member)` → member maydonlarini payload'ga ko'chiradi, **parolni o'chiradi**, `signAsync` bilan imzolaydi.
- Signup va Login javobida → `accessToken` maydonida token qaytadi.
- `verifyToken(token)` → `verifyAsync` imzo va muddatni tekshiradi, member'ni qaytaradi.
  - Token soxta yoki muddati o'tgan → **xato tashlaydi** (null qaytarmaydi).

Token **bazada saqlanmaydi** — u klientda turadi.

---

## Eslab qol
- **Hash** = bir tomonlama, **salt** = tasodifiy qo'shimcha, **compare** = to'g'ri solishtirish.
- **JWT** = header.payload.signature; payload'ga parol qo'yilmaydi.
- Token **signup va login**'da beriladi, **30 kun** amal qiladi.
- **verifyAsync** noto'g'ri tokenda xato tashlaydi.
