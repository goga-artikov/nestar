# 15-dars — Comment: 4 ta GraphQL API va hisoblagichlar (19-dekabr)

## Dars rejasi
1. Comment'ga daxldor DTO'larni loyihamizga yuklaymiz
2. createComment, updateComment va getComments GraphQL API'larini develop qilamiz
3. Admin bilan daxldor removeCommentByAdmin GraphQL API'ni develop qilamiz

Commit'lar:
- `feat: integrate comment module related DTOs`
- `fix: decrease comment counters on comment delete and removeCommentByAdmin` (o'zimiz qo'shgan tuzatish)

---

## 0. Asosiy g'oya
Comment bitta, lekin u **3 xil joyga** yozilishi mumkin:

| `commentGroup` | Nimaga | Hisoblagich |
|---|---|---|
| `PROPERTY` | uyga | `propertyComments` |
| `ARTICLE` | maqolaga | `articleComments` |
| `MEMBER` | member (agent) sahifasiga | `memberComments` |

- `commentGroup` → **qaysi kolleksiya**
- `commentRefId` → **aynan qaysi hujjat** (uy / maqola / member `_id` si)

## 1. O'zgargan fayllar
| Fayl | Nima |
|---|---|
| `libs/dto/comment/comment.input.ts` | `CommentInput`, `CISearch`, `CommentsInquiry` |
| `libs/dto/comment/comment.ts` | `Comment` (+ `memberData`), `Comments` |
| `libs/dto/comment/comment.update.ts` | `CommentUpdate` |
| `libs/config.ts` | `availableCommentSorts = ['createdAt', 'updatedAt']` |
| `components/comment/comment.module.ts` | sxema + Auth, Member, Property, BoardArticle modullari |
| `components/comment/comment.resolver.ts` | 4 ta API |
| `components/comment/comment.service.ts` | 4 ta metod + `commentStatsModifier` |
| `components/property/property.module.ts` | `exports: [PropertyService]` qo'shildi |

## 2. DTO'lar
**`CommentInput`:** `commentGroup`, `commentContent` (`@Length(1, 100)`), `commentRefId`; `memberId?` — `@Field` **yo'q**.
**`CommentUpdate`:** `_id` majburiy; `commentStatus?`, `commentContent?`. ⚠️ Unda `commentGroup` va `commentRefId` **yo'q**.
**`CommentsInquiry`:** `page`, `limit`, `sort?` (`@IsIn(availableCommentSorts)`), `direction?`, `search: { commentRefId }` (majburiy).

## 3. Modul — nega 3 ta modul import qilinadi
```ts
imports: [
	MongooseModule.forFeature([{ name: 'Comment', schema: CommentSchema }]),
	AuthModule,
	MemberModule,       // → memberStatsEditor (memberComments)
	PropertyModule,     // → propertyStatsEditor (propertyComments)
	BoardArticleModule, // → boardArticleStatsEditor (articleComments)
],
```
Har birining hisoblagichini oshirish uchun o'z service'i kerak.
→ **`PropertyModule` ga `exports: [PropertyService]` qo'shildi.** Usiz server ishga tushayotganda dependency xatosi chiqadi.

## 4. Resolver
| API | Turi | Guard | Kim |
|---|---|---|---|
| `createComment` | Mutation | `AuthGuard` | login qilgan har qanday member |
| `updateComment` | Mutation | `AuthGuard` | faqat muallif |
| `getComments` | Query | `WithoutGuard` | hamma |
| `removeCommentByAdmin` | Mutation | `@Roles(ADMIN)` + `RolesGuard` | admin |

`getComments` da: `input.search.commentRefId = shapeIntoMongoObjectId(...)` — aggregation `$match` string'ni ObjectId'ga o'zi aylantirmaydi.

## 5. Service

### 5.1. createComment
```ts
input.memberId = memberId; // muallif — tokendan

let result: Comment = null;
try {
	result = await this.commentModel.create(input);
} catch (err) {
	throw new BadRequestException(Message.CREATE_FAILED);
}

await this.commentStatsModifier(input.commentGroup, input.commentRefId, 1); // hisoblagich +1

if (!result) throw new InternalServerErrorException(Message.CREATE_FAILED);
return result;
```

**`input.memberId = memberId` — nega?**
1. Frontend faqat `commentGroup`, `commentContent`, `commentRefId` yuboradi. `memberId` ni yubora olmaydi — DTO'da `@Field` yo'q.
2. `AuthGuard` tokenni tekshirib, memberni `request.body.authMember` ga qo'yadi → `@AuthMember('_id')` undan `_id` ni oladi → resolver service'ga beradi.
3. `commentModel.create(input)` `input` ni **butunligicha** yozadi, sxemada `memberId` `required: true` → shuning uchun `create` dan oldin muallifni `input` ichiga qo'shamiz.
4. **Xavfsizlik:** frontend yuborganida, boshqa birovning nomidan comment yozish mumkin bo'lardi. Token esa JWT secret bilan imzolangan — soxtalashtirib bo'lmaydi.

**`let result: Comment = null` — nega?**
- `const`/`let` faqat o'z `{ }` blokida ko'rinadi (block scope). `try` ichida e'lon qilinsa, pastdagi `return result` uni ko'rmaydi → **tashqarida** e'lon qilamiz.
- Qiymat keyin beriladi → `const` emas, **`let`**.
- Boshida comment hali yo'q → **`null`** ("hozircha bo'sh"). Pastdagi `if (!result)` ham shunga tayanadi.

### 5.2. commentStatsModifier — switch mantig'i
```ts
private async commentStatsModifier(commentGroup: CommentGroup, commentRefId: ObjectId, modifier: number): Promise<void> {
	switch (commentGroup) {
		case CommentGroup.PROPERTY:
			await this.propertyService.propertyStatsEditor({ _id: commentRefId, targetKey: 'propertyComments', modifier });
			break;
		case CommentGroup.ARTICLE:
			await this.boardArticleService.boardArticleStatsEditor({ _id: commentRefId, targetKey: 'articleComments', modifier });
			break;
		case CommentGroup.MEMBER:
			await this.memberService.memberStatsEditor({ _id: commentRefId, targetKey: 'memberComments', modifier });
			break;
	}
}
```
- `switch (commentGroup)` — qiymatga qarab bitta `case` tanlanadi.
- **`break`** bo'lmasa keyingi `case` lar ham bajarilib ketadi (masalan, `PROPERTY` da `articleComments` va `memberComments` ham bekorga oshardi).
- `modifier` — `+1` (yaratildi) yoki `-1` (o'chirildi) → bitta `switch` ikkala ish uchun.
- Kursdagi asl kodda `switch` `createComment` ichida, `modifier: 1` bilan yozilgan edi; biz uni alohida metodga chiqardik.

### 5.3. updateComment
```ts
const { _id, commentStatus } = input;
const result = await this.commentModel
	.findOneAndUpdate({ _id, memberId, commentStatus: CommentStatus.ACTIVE }, input, { new: true }).exec();
if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

if (commentStatus === CommentStatus.DELETE) {
	await this.commentStatsModifier(result.commentGroup, result.commentRefId, -1);
}
```
**`DELETE` kelsa nima bo'ladi:**
1. Faqat **o'zining** `ACTIVE` commenti topiladi → status `DELETE` bo'ladi (soft delete)
2. `getComments` da endi ko'rinmaydi (`ACTIVE` filtri)
3. Hisoblagich **-1**
4. Qayta `DELETE` yuborilsa → comment `ACTIVE` emas → `Update failed!` → **ikki marta -1 bo'lmaydi**

⚠️ `commentGroup`, `commentRefId` — **`result` dan** olinadi, chunki `CommentUpdate` input'ida ular yo'q.

### 5.4. getComments
```ts
const match: T = { commentRefId, commentStatus: CommentStatus.ACTIVE };
```
Bitta narsaning (uy / maqola / member) aktiv commentlari → aggregation: `$match` → `$sort` → `$facet { list: [$skip, $limit, // meLiked, lookupMember, $unwind], metaCounter }`.

### 5.5. removeCommentByAdmin
```ts
const result = await this.commentModel.findByIdAndDelete(input).exec();
if (!result) throw new InternalServerErrorException(Message.REMOVE_FAILED);

if (result.commentStatus === CommentStatus.ACTIVE) {
	await this.commentStatsModifier(result.commentGroup, result.commentRefId, -1);
}
```
- Property / maqoladan farqli: `DELETE` statusi **tekshirilmaydi** — aktiv commentni ham darhol o'chiradi.
- Faqat **aktiv** comment o'chirilsa `-1`; `DELETE` bo'lgani uchun `-1` `updateComment` da allaqachon bajarilgan.

## 6. Bizning tuzatish (kursdagi koddan farq)
**Muammo:** asl kodda comment o'chirilganda (`updateComment` → `DELETE` yoki `removeCommentByAdmin`) hisoblagich **kamaymasdi** — uy / maqola / member'dagi `...Comments` soni o'sib boraverardi.
**Yechim:** `switch` → `commentStatsModifier(group, refId, modifier)` metodiga; `DELETE` va admin o'chirishida `-1`.

| Qadam | So'rov | `propertyComments` |
|---|---|---|
| boshida | — | 3 |
| `createComment` | `PROPERTY`, `commentRefId: 6af2...` | 4 (+1) |
| `updateComment` | `commentStatus: DELETE` | 3 (-1) |
| qayta `DELETE` | xuddi shu | o'zgarmaydi (`Update failed!`) |

## 7. Postman'da sinash
**CreateComment** (istalgan member tokeni):
```json
{ "input": { "commentGroup": "PROPERTY", "commentContent": "Zo'r uy ekan", "commentRefId": "6af2..." } }
```
**GetComments:**
```json
{ "input": { "page": 1, "limit": 5, "search": { "commentRefId": "6af2..." } } }
```
**UpdateComment** — o'chirish: `{ "input": { "_id": "...", "commentStatus": "DELETE" } }`
**Tekshirish:** `GetProperty` bilan `propertyComments` oshgan / kamayganini ko'r.

---

## Eslab qol
- `commentGroup` = **qaysi kolleksiya**, `commentRefId` = **qaysi hujjat**.
- Muallif — **tokendan**: `input.memberId = memberId` (`create` dan oldin).
- `let result = null` — `try` dan keyin ham kerak (block scope).
- `switch` + `break` → tegishli service'ning `...StatsEditor` metodi.
- Boshqa modul service'i kerak → o'sha modulda **exports** (`PropertyService`).
- Comment yaratildi → `+1`, o'chirildi → `-1` (bizning tuzatish).
- `CommentUpdate` da `commentGroup` yo'q → `result` dan olinadi.
