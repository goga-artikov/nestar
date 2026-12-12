# 9-dars — getAgents, getAllMembersByAdmin, updateMemberByAdmin (13-dekabr)

## Dars rejasi
1. getAgents GraphQL API
2. Adminga daxldor getAllMembersByAdmin GraphQL API
3. Adminga daxldor updateMemberByAdmin GraphQL API

---

## 1. Ro'yxat qaytaradigan API'larning umumiy qolipi
Ikkala "get" API (getAgents va getAllMembersByAdmin) bir xil tuzilgan:

**Kiruvchi (Inquiry) — "qanday ro'yxat kerak?":**
- **page** — nechanchi sahifa (kamida 1)
- **limit** — bir sahifada nechta (kamida 1)
- **sort** — nima bo'yicha tartiblash (ixtiyoriy, faqat ruxsat etilgan ro'yxatdan — `@IsIn`)
- **direction** — ASC (1, o'sish) yoki DESC (-1, kamayish). Standart: DESC
- **search** — qidiruv shartlari (ichki obyekt)

**Chiquvchi (Members):**
- **list** — topilgan member'lar
- **metaCounter** — jami soni (`total`) → frontend sahifalar sonini hisoblaydi

## 2. Yangi narsalar
**Direction enum** — `ASC = 1`, `DESC = -1` (Mongo'da sort shu raqamlar bilan ishlaydi).

**availableAgentSorts / availableMemberSorts** (`config.ts`) — sort uchun ruxsat etilgan maydonlar.
Klient boshqa narsa yuborsa → validatsiya xatosi.

**Int** — GraphQL'da butun son turi (page, limit, total uchun).

## 3. Aggregation — Mongo'da bosqichma-bosqich qidiruv
Konveyer kabi: ma'lumot bir bosqichdan keyingisiga o'tadi.
1. **$match** — filtr (kimlar kerak)
2. **$sort** — tartiblash
3. **$facet** — bitta so'rovda ikki natija:
   - **list**: `$skip` (oldingi sahifalarni tashlab o'tish) + `$limit` (nechta olish)
   - **metaCounter**: `$count` (jami nechta)

**Sahifalash formulasi:** `skip = (page - 1) * limit`
Masalan page=2, limit=5 → birinchi 5 tasi tashlab o'tiladi, keyingi 5 tasi olinadi.

**Qidiruv matni:** `$regex` + `'i'` → nick ichida shu so'z bor-yo'qligini **katta-kichik harfga qaramay** qidiradi.

## 4. getAgents
- **Kim:** hamma (WithoutGuard).
- **Filtr doim:** faqat **AGENT** va faqat **ACTIVE**.
- `search.text` bo'lsa → nick bo'yicha qidiradi.
- Sort: createdAt, updatedAt, memberLikes, memberViews, memberRank.

## 5. getAllMembersByAdmin
- **Kim:** faqat ADMIN (`@Roles(ADMIN)` + RolesGuard).
- `@Mutation` → **`@Query`** ga o'zgardi (chunki ma'lumot o'qiydi).
- Filtr bo'sh boshlanadi — admin **hammani** ko'ra oladi.
  - `search.memberStatus` bo'lsa → shu status bo'yicha
  - `search.memberType` bo'lsa → shu tur bo'yicha
  - `search.text` bo'lsa → nick bo'yicha

## 6. updateMemberByAdmin
- **Kim:** faqat ADMIN.
- **Kiruvchi:** `MemberUpdate` (bunda `_id` **o'chirilmaydi**!).
- Farqi: updateMember'da ID **tokendan** olinadi (faqat o'zini), bu yerda ID **input'dan** olinadi → admin **istalgan** member'ni o'zgartira oladi (masalan BLOCK qilish).
- Topilmasa → **"Update failed!"**

## 7. Postman'da sinash
- getAgents / getAllMembersByAdmin → Variables'da:
  `{ "input": { "page": 1, "limit": 5, "search": {} } }`
- Admin API'lar uchun Authorization'da **ADMIN** tokeni bo'lishi shart, aks holda 403.

---

## Eslab qol
- **Inquiry** = page + limit + sort + direction + search.
- **$match → $sort → $facet(list, metaCounter)** = ro'yxat API'ning qolipi.
- **skip = (page - 1) * limit**.
- **getAgents** = hamma uchun, faqat ACTIVE AGENT'lar.
- **ByAdmin** = faqat ADMIN; updateMemberByAdmin'da ID input'dan.
