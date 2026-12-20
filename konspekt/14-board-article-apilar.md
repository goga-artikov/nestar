# 14-dars — Board Article: 7 ta GraphQL API (18-dekabr)

## Dars rejasi

1. Board Article'ga daxldor DTO'larni loyihamizga yuklaymiz
2. createBoardArticle, getBoardArticle, updateBoardArticle va getBoardArticles GraphQL API'larini develop qilamiz
3. getAllBoardArticlesByAdmin, updateBoardArticleByAdmin va removeBoardArticleByAdmin GraphQL API'larini develop qilamiz

Commit: `feat: develop boardArticle related and admin boardArticle GraphQL APIs`

---

## 0. Board Article nima?

Saytdagi **forum / jamoa doskasi** postlari — uy e'lonlaridan alohida bo'lim.

|            | Property                    | Board Article                      |
| ---------- | --------------------------- | ---------------------------------- |
| Nima       | uy e'loni                   | oddiy post / maqola                |
| Kim yozadi | faqat **AGENT**             | login qilgan **har qanday** member |
| Maydonlar  | narx, xona, shahar, rasmlar | sarlavha, matn, rasm               |

Kategoriyalar (`BoardArticleCategory`): `FREE`, `RECOMMEND`, `NEWS`, `HUMOR`.
Statuslar (`BoardArticleStatus`): `ACTIVE`, `DELETE` (property'dagi `SOLD` yo'q).

## 1. O'zgargan fayllar

| Fayl                                                 | Nima                                                                                              |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `libs/dto/board-article/board-article.input.ts`      | `BoardArticleInput`, `BAISearch`, `BoardArticlesInquiry`, `ABAISearch`, `AllBoardArticlesInquiry` |
| `libs/dto/board-article/board-article.ts`            | `BoardArticle` (+ `memberData`), `BoardArticles`                                                  |
| `libs/dto/board-article/board-article.update.ts`     | `BoardArticleUpdate`                                                                              |
| `libs/config.ts`                                     | `availableBoardArticleSorts`                                                                      |
| `components/board-article/board-article.module.ts`   | sxema + Auth, Member, View modullari, `exports: [BoardArticleService]`                            |
| `components/board-article/board-article.resolver.ts` | 7 ta API                                                                                          |
| `components/board-article/board-article.service.ts`  | 7 ta metod + `boardArticleStatsEditor`                                                            |

## 2. DTO'lar

**`BoardArticleInput`** — yaratish: `articleCategory`, `articleTitle`, `articleContent`, `articleImage?`.
`memberId?` — **`@Field` yo'q** → frontend yubora olmaydi, backend tokendan qo'yadi.

**`BoardArticleUpdate`** — `_id` majburiy, qolgani ixtiyoriy: `articleStatus?`, `articleTitle?`, `articleContent?`, `articleImage?`.

**`BAISearch`** (foydalanuvchi qidiruvi): `articleCategory?`, `text?`, `memberId?`.
**`ABAISearch`** (admin qidiruvi): `articleStatus?`, `articleCategory?`.

**`availableBoardArticleSorts`** (`config.ts`):

```ts
export const availableBoardArticleSorts = ['createdAt', 'updatedAt', 'articleLikes', 'articleViews'];
```

`@IsIn(availableBoardArticleSorts)` — `sort` ga faqat shu 4 tasi keladi.
Nega `config.ts` da: **xavfsizlik** (ixtiyoriy maydon bo'yicha saralab bo'lmaydi) + **bitta joyda** (ikki DTO ishlatadi) + property/member/comment bilan **bir xil uslub**.

## 3. Modul

```ts
imports: [
	MongooseModule.forFeature([{ name: 'BoardArticle', schema: BoardArticleSchema }]),
	AuthModule,   // guard'lar uchun
	MemberModule, // memberArticles hisoblagichi + memberData
	ViewModule,   // ko'rishni yozish
],
exports: [BoardArticleService], // comment (articleComments) va like shu service'ni ishlatadi
```

## 4. Resolver — kim nima qila oladi

| API                          | Turi     | Guard                          | Kim                            |
| ---------------------------- | -------- | ------------------------------ | ------------------------------ |
| `createBoardArticle`         | Mutation | `AuthGuard`                    | login qilgan har qanday member |
| `getBoardArticle`            | Query    | `WithoutGuard`                 | hamma                          |
| `updateBoardArticle`         | Mutation | `AuthGuard`                    | faqat muallif                  |
| `getBoardArticles`           | Query    | `WithoutGuard`                 | hamma                          |
| `getAllBoardArticlesByAdmin` | Query    | `@Roles(ADMIN)` + `RolesGuard` | admin                          |
| `updateBoardArticleByAdmin`  | Mutation | `@Roles(ADMIN)` + `RolesGuard` | admin                          |
| `removeBoardArticleByAdmin`  | Mutation | `@Roles(ADMIN)` + `RolesGuard` | admin                          |

**Property'dan farqi:** yaratish `AuthGuard` bilan (har qanday member), property'da `RolesGuard` + `AGENT` edi.

⚠️ **`updateBoardArticleByAdmin`** da `@UseGuards(RolesGuard)` **shart**.Guard bo'lmasa `@Roles(ADMIN)` hech narsani tekshirmaydi → API'ni **istalgan odam** chaqira oladi.

## 5. Service

### 5.1. createBoardArticle

```ts
input.memberId = memberId; // muallif — tokendan
const result = await this.boardArticleModel.create(input);
await this.memberService.memberStatsEditor({ _id: memberId, targetKey: 'memberArticles', modifier: 1 });
```

Maqola yaratildi → muallifning `memberArticles +1`.

### 5.2. getBoardArticle

`getProperty` bilan bir xil mantiq:

1. Faqat `ACTIVE` maqola, `.lean()` bilan
2. Login bo'lsa → `recordView` (`viewGroup: ViewGroup.ARTICLE`) → yangi view bo'lsa `articleViews +1` (bazada ham, qo'ldagi obyektda ham)
3. `// meLiked` — keyingi darslarda
4. `memberData = getMember(null, memberId)` — `null` → muallif profiliga view yozilmasin

### 5.3. updateBoardArticle

```ts
findOneAndUpdate({ _id, memberId, articleStatus: ACTIVE }, input, { new: true });
```

- `memberId` sharti → faqat **o'zining** maqolasi
- `articleStatus === DELETE` → `memberArticles -1`
- Property'dagi `soldAt` xatosi bu yerda **yo'q** — sana yozilmaydi.

### 5.4. getBoardArticles

Filtrlar alohida `shapeMatchQuery` da emas, **shu metodning o'zida** (maydon kam):

```ts
const match: T = { articleStatus: BoardArticleStatus.ACTIVE };
if (articleCategory) match.articleCategory = articleCategory;
if (text) match.articleTitle = { $regex: new RegExp(text, 'i') };
if (input.search?.memberId) match.memberId = shapeIntoMongoObjectId(input.search.memberId);
```

Keyin aggregation: `$match` → `$sort` → `$facet { list: [$skip, $limit, lookupMember, $unwind], metaCounter: [$count] }`.

**Ikki xil `memberId` — chalkashtirma:**

|                         | Qayerdan                 | Vazifasi                                                             |
| ----------------------- | ------------------------ | -------------------------------------------------------------------- |
| 1-argument `memberId`   | tokendan (`@AuthMember`) | **kim ko'ryapti** → `meLiked` uchun (hozircha ishlatilmaydi)         |
| `input.search.memberId` | frontenddan              | **kimning maqolalari** → filtr (masalan, Martinning profil sahifasi) |

Birinchisi "**men** kimman" — soxtalashtirib bo'lmaydi. Ikkinchisi "**kimni** qidiryapman" — oddiy ochiq filtr, frontendga ishonsa bo'ladi.

### 5.5. Admin metodlari

- **getAllBoardArticlesByAdmin** — `match = {}` (cheklovsiz, `DELETE` ham ko'rinadi); filtr: `articleStatus`, `articleCategory`.
  Tekshiruv `if (!result.length)` — Yahyoda `if (!result)` edi, `aggregate` doim massiv qaytargani uchun u **hech qachon ishlamaydi**.
- **updateBoardArticleByAdmin** — `memberId` sharti yo'q (istalgan maqola); `DELETE` bo'lsa `memberArticles -1` — `_id: result.memberId` (maqola **muallifi**, admin emas).
- **removeBoardArticleByAdmin** — faqat `articleStatus: DELETE` bo'lganini `findOneAndDelete` bilan butunlay o'chiradi. `memberArticles` kamaymaydi — `DELETE` paytida allaqachon `-1` bo'lgan.

### 5.6. boardArticleStatsEditor

`propertyStatsEditor` nusxasi: `findByIdAndUpdate(_id, { $inc: { [targetKey]: modifier } }, { new: true })`.
Ishlatiladi: `articleViews` (shu darsda), `articleComments` (15-dars), `articleLikes` (keyingi dars).

## 6. Maqolaning hayot sikli

```
createBoardArticle                       → ACTIVE  (memberArticles +1)
updateBoardArticle / ...ByAdmin (DELETE) → DELETE  (memberArticles -1)
removeBoardArticleByAdmin                → bazadan butunlay o'chadi
```

## 7. Postman'da sinash

**CreateBoardArticle** (istalgan member tokeni):

```json
{ "input": { "articleCategory": "FREE", "articleTitle": "Salom", "articleContent": "Birinchi maqolam" } }
```

**GetBoardArticles:**

```json
{
	"input": { "page": 1, "limit": 5, "sort": "createdAt", "direction": "DESC", "search": { "articleCategory": "FREE" } }
}
```

**UpdateBoardArticle** — o'chirish: `{ "input": { "_id": "...", "articleStatus": "DELETE" } }`
**RemoveBoardArticleByAdmin** (admin tokeni) — avval `DELETE` qiling, keyin o'chiring.

> Javobda muallif ko'rinishi uchun so'rovga `memberData { ... }` ni qo'shishni unutma.

---

## Eslab qol

- Board article = forum posti; yozish — **har qanday** login qilgan member (`AuthGuard`).
- `@Roles(...)` faqat `@UseGuards(RolesGuard)` bilan birga ishlaydi.
- Maqola yaratildi → `memberArticles +1`, `DELETE` → `-1`.
- Ko'rish → `ViewGroup.ARTICLE`, `articleViews +1`.
- Saralash ro'yxati → `config.ts` dagi `availableBoardArticleSorts`.
- `aggregate` doim massiv → `if (!result.length)`.
- Tokendagi `memberId` = **kim**; `search.memberId` = **kimniki**.
