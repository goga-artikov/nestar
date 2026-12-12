# 4-dars — DTO, validatsiya, signup va login (5-dekabr)

## Commit'lar
1. `3584076` 21:08 — feat: integration pipes logic
2. `6c65bf4` 22:37 — feat: develop signup business logic
3. `3fc11b1` 22:51 — feat: develop login business logic

---

## 1. DTO — ma'lumot "pasporti"
DTO = klientdan keladigan yoki klientga ketadigan ma'lumotning **aniq shakli**.

- **@InputType** — klientdan **keladigan** ma'lumot (masalan `MemberInput`, `LoginInput`).
- **@ObjectType** — klientga **qaytadigan** ma'lumot (masalan `Member`).
- **@Field()** — har bir maydonni GraphQL schema'ga qo'shadi.

## 2. Validatsiya (class-validator)
Input maydonlari ustiga qoidalar qo'yiladi:
- `@IsNotEmpty()` — bo'sh bo'lmasin
- `@Length(3, 12)` — memberNick 3–12 belgi
- `@Length(5, 12)` — parol 5–12 belgi
- `@IsOptional()` — yubormasa ham bo'ladi (memberType, memberAuthType)

Qoida buzilsa → so'rov resolver'ga **yetib bormaydi**, xato qaytadi.
Bu ishni **ValidationPipe** bajaradi (pipe = "filtr").

## 3. Signup mantiqi
1. Klient `signup(input)` yuboradi: nick, parol, telefon.
2. Pipe inputni tekshiradi.
3. Service: `memberModel.create(input)` → bazaga yozadi.
4. Nick yoki telefon band bo'lsa (unique) → xato:
   **"This member nick or phone is already used..."**

## 4. Login mantiqi
1. Klient `login(input)` yuboradi: nick + parol.
2. Service `memberNick` bo'yicha member'ni qidiradi.
   - `.select('+memberPassword')` → odatda yashirin parolni **shu yerda** olib keladi (solishtirish uchun).
3. Tekshiruvlar navbat bilan:
   - member yo'q yoki DELETE → **"No member with that member nick!"**
   - BLOCK → **"You have been blocked!"**
   - parol noto'g'ri → **"Wrong password, try again!"**
4. Hammasi to'g'ri → member qaytadi.

---

## Eslab qol
- **InputType** = kiruvchi, **ObjectType** = chiquvchi.
- **class-validator** qoidalarini **ValidationPipe** tekshiradi.
- **Signup** = yaratish, **Login** = topish + tekshirish.
- **select('+memberPassword')** = yashirin parolni faqat login'da olib kelish.
