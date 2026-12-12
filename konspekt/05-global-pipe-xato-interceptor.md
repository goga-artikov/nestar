# 5-dars — Global pipe, xato ushlagich, Logging interceptor (7-dekabr)

## Commit'lar
1. `6b2e4df` 19:31 — fix integrate global pipe validation
2. `1253219` 19:59 — feat: develop global GraphQL error handling system
3. `eb61e42` 20:06 — feat: standard intagration of logging interceptor
4. `ee86249` 20:30 — feat: develop logging via global intercertors

---

## 1. Global ValidationPipe
- Oldin pipe har bir metodga alohida qo'yilardi.
- Endi `main.ts`'da: `app.useGlobalPipes(new ValidationPipe())`
- Natija: **barcha** so'rovlardagi input'lar avtomatik tekshiriladi.

## 2. Global xato ushlagich (formatError)
`app.module.ts` → GraphQLModule ichida `formatError`.

**Vazifasi:** qayerda xato bo'lmasin, klientga **bir xil, toza** ko'rinishda qaytarish:
`{ code, message }`

`message` 3 joydan navbat bilan qidiriladi (birinchi topilgani olinadi):
1. Nest exception xabari (eski format)
2. `response.message` — bizning `throw new ...Exception(Message.XXX)` va ValidationPipe xatolari
3. Oddiy GraphQL xatosi (masalan, query noto'g'ri yozilsa)

Terminalga: **GRAPHQL GLOBAL ERR: ...** deb ham chiqadi.

**Message enum** — barcha xato matnlari bitta joyda (`common.enum.ts`). O'zgartirish kerak bo'lsa — faqat shu yerda.

## 3. Logging interceptor
Interceptor = so'rovning **oldidan va keyin** ishlaydigan "kuzatuvchi".

Ish tartibi:
1. Vaqtni yozib oladi (`Date.now()`).
2. So'rov turini aniqlaydi: http yoki graphql.
3. GraphQL bo'lsa → **[REQUEST]** log: so'rov tanasi (birinchi 75 belgi).
4. `next.handle()` → so'rov resolver'ga o'tadi.
5. Javob qaytgach (`tap`) → **[RESPONSE]** log: javob + necha **ms** ketgani.

`main.ts`'da: `app.useGlobalInterceptors(new LoggingInterceptor())` → hamma so'rovga ulanadi.

---

## Eslab qol
- **Pipe** = kiruvchi ma'lumot filtri.
- **formatError** = hamma xatoni `{ code, message }` ga keltiradi.
- **Interceptor** = so'rovdan oldin + keyin ishlaydi (log, vaqt o'lchash).
- `useGlobal...` = bitta joyda ulab, butun loyihaga qo'llash.
