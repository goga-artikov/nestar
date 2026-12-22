# 16-dars — Like: 3 ta GraphQL API va meLiked (21-dekabr)

## Dars rejasi
1. Like moduliga daxldor DTO'larni loyihamizga yuklaymiz
2. likeTargetMember, likeTargetProperty va likeTargetBoardArticle GraphQL API'larini develop qilamiz
3. Ma'lum bir member, property yoki board article yoqtirilganligi haqida ma'lumotlarni olish mexanizmini (meLiked) tashkil etamiz

Commit: `feat: develop likeTargetMember, likeTargetProperty and likeTargetBoardArticle GraphQL APIs and meLiked logic`

---

## 0. Asosiy g'oya
Like = Instagram'dagi **yurakcha**. Har bir like — bazadagi bitta hujjat: "**kim** (`memberId`) **nimaga** (`likeRefId`) like bosdi".

Like tugmasi — **chiroq tugmasi (toggle)**: bir bossang yonadi, yana bossang o'chadi. Shuning uchun `unlike` degan alohida API **yo'q**.

| Holat | Bazada | Hisoblagich |
|---|---|---|
| 1-marta bosildi | like hujjati **yaratiladi** | `+1` |
| 2-marta bosildi | like hujjati **o'chiriladi** | `-1` |

## 1. O'zgargan fayllar
| Fayl | Nima |
|---|---|
| `libs/dto/like/like.input.ts` | `LikeInput` (yangi) |
| `libs/dto/like/like.ts` | `MeLiked`, `Like` (yangi) |
| `libs/dto/member/member.ts`, `property.ts`, `board-article.ts` | `meLiked?: MeLiked[]` maydoni |
| `schemas/Like.model.ts` | `enum: ViewGroup` → `enum: LikeGroup` |
| `components/like/like.module.ts` | sxema + `exports: [LikeService]` |
| `components/like/like.service.ts` | `toggleLike`, `checkLikeExistence` (yangi) |
| member / property / board-article: `module`, `resolver`, `service` | `LikeModule` import, `likeTarget...` API, `meLiked` |

## 2. Schema va DTO
**`Like.model.ts`:**
- `likeGroup` — `MEMBER` / `PROPERTY` / `ARTICLE` (qaysi turdagi narsa)
- `likeRefId` — aynan qaysi hujjat (uy, maqola yoki member `_id` si)
- `memberId` — like bosgan odam
- `LikeSchema.index({ memberId: 1, likeRefId: 1 }, { unique: true })` — bitta odam bitta narsaga faqat **bitta** like

**`LikeInput`** — `memberId`, `likeRefId`, `likeGroup`. Uni **frontend yubormaydi**, backend o'zi yig'adi: `memberId` tokendan, `likeRefId` resolver argumentidan, `likeGroup` qaysi service ekanidan.

**`MeLiked`** — `memberId`, `likeRefId`, `myFavorite`. "**Men** bunga like bosganmanmi?" degan savolga javob.

## 3. Modul — nega Like'ning resolver'i yo'q
`LikeModule` — **yordamchi** modul. Undagi `LikeService` ni uchta boshqa modul ishlatadi:
```ts
@Module({
	imports: [MongooseModule.forFeature([{ name: 'Like', schema: LikeSchema }])],
	providers: [LikeService],
	exports: [LikeService], // Member, Property, BoardArticle modullari uchun
})
```
API'lar esa o'z joyida: `likeTargetMember` → member.resolver, `likeTargetProperty` → property.resolver, `likeTargetBoardArticle` → board-article.resolver. Sababi: har biri o'zining hisoblagichini o'zgartiradi va o'zining tipini qaytaradi.

## 4. Resolver
| API | Argument | Qaytaradi | Guard |
|---|---|---|---|
| `likeTargetMember` | `memberId: String` | `Member` | `AuthGuard` |
| `likeTargetProperty` | `propertyId: String` | `Property` | `AuthGuard` |
| `likeTargetBoardArticle` | `articleId: String` | `BoardArticle` | `AuthGuard` |

```ts
@UseGuards(AuthGuard)
@Mutation(() => Member)
public async likeTargetMember(
	@Args('memberId') input: string,       // KIMGA like bosilyapti
	@AuthMember('_id') memberId: ObjectId, // KIM bosyapti — tokendan
): Promise<Member> {
	const likeRefId = shapeIntoMongoObjectId(input); // string → ObjectId
	return await this.memberService.likeTargetMember(memberId, likeRefId);
}
```
**`shapeIntoMongoObjectId` ni service'da chaqirsa ham bo'ladimi?** Ishlaydi, lekin vazifalar taqsimoti shunday: **resolver** ma'lumotni tayyorlaydi (string → ObjectId), **service** faqat tayyor ObjectId bilan ishlaydi. Shunda service'ni istalgan joydan qayta ishlatsa bo'ladi.

## 5. LikeService

### 5.1. toggleLike — like'ning "yuragi"
```ts
public async toggleLike(input: LikeInput): Promise<number> {
	const search: T = { memberId: input.memberId, likeRefId: input.likeRefId };
	const exist = await this.likeModel.findOne(search).exec(); // oldin bosganmi?
	let modifier = 1;

	if (exist) {
		await this.likeModel.findOneAndDelete(search).exec();  // bor ekan → unlike
		modifier = -1;
	} else {
		try {
			await this.likeModel.create(input);                // yo'q ekan → like
		} catch (err) {
			throw new BadRequestException(Message.CREATE_FAILED);
		}
	}
	return modifier; // +1 yoki -1
}
```
- `let modifier` — `const` emas, chunki `if` ichida `-1` ga o'zgaradi.
- Metod like hujjatini boshqaradi, lekin `memberLikes` / `propertyLikes` ga **tegmaydi**. U faqat **sonni** qaytaradi, hisoblagichni chaqirgan service o'zgartiradi. Shu sabab bitta metod uchala joyga ishlaydi.

### 5.2. checkLikeExistence — faqat tekshiradi
```ts
const result = await this.likeModel.findOne({ memberId, likeRefId }).exec();
return result ? [{ memberId, likeRefId, myFavorite: true }] : [];
```
- **Ternary operator:** `shart ? rost bo'lsa : yolg'on bo'lsa`
- Like bosgan → bitta elementli massiv, bosmagan → **bo'sh massiv** `[]`

## 6. likeTarget... metodlari — 3 qadam
Uchalasining mantiqi bir xil. Misol — member:
```ts
public async likeTargetMember(memberId: ObjectId, likeRefId: ObjectId): Promise<Member> {
	// 1) bunday ACTIVE member bormi?
	const target = await this.memberModel.findOne({ _id: likeRefId, memberStatus: MemberStatus.ACTIVE }).exec();
	if (!target) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

	const input: LikeInput = { memberId, likeRefId, likeGroup: LikeGroup.MEMBER };

	// 2) toggle → +1 yoki -1
	const modifier = await this.likeService.toggleLike(input);
	// 3) hisoblagich
	const result = await this.memberStatsEditor({ _id: likeRefId, targetKey: 'memberLikes', modifier });

	if (!result) throw new InternalServerErrorException(Message.SOMETHING_WENT_WRONG);
	return result;
}
```
**1-qadam nega kerak:** yo'q, o'chirilgan yoki bloklangan narsaga like bosib bo'lmasligi kerak. Bu tekshiruv bo'lmasa, bazada "hech narsaga bog'lanmagan" like qolib ketardi.

**Uchalasining farqi:**
| | Model va status | `likeGroup` | Hisoblagich |
|---|---|---|---|
| Member | `memberStatus: ACTIVE` | `MEMBER` | `memberLikes` |
| Property | `propertyStatus: ACTIVE` | `PROPERTY` | `propertyLikes` |
| Article | `articleStatus: ACTIVE` | `ARTICLE` | `articleLikes` |

## 7. meLiked — "men like bosganmanmi?"
Oldingi darslarda `// meLiked` deb qoldirilgan joylar to'ldirildi: `getMember`, `getProperty`, `getBoardArticle`.
```ts
if (memberId) {
	// ... view yozish ...
	const likeInput = { memberId: memberId, likeRefId: targetId, likeGroup: LikeGroup.MEMBER };
	targetMember.meLiked = await this.likeService.checkLikeExistence(likeInput);
}
```
- `if (memberId)` ichida — faqat **login qilganlar** uchun. Mehmon uchun `meLiked` = `null`.
- Frontend: `myFavorite: true` → yurakcha **qizil**, `[]` → **bo'sh**.
- `.lean()` tufayli obyektga `meLiked` maydonini qo'shish mumkin (oddiy JS obyekt).

**Hozircha yo'q:** ro'yxatlarda (`getProperties`, `getBoardArticles`, `getComments`) `// meLiked` izohi turibdi — keyingi darslarda.

## 8. Postman'da sinash
Token: `{{user}}`. URL: `localhost:3007/graphql`.
```graphql
mutation LikeTargetMember($input: String!) {
	likeTargetMember(memberId: $input) { _id memberNick memberLikes }
}
```
```json
{ "input": "<member _id>" }
```
1. Birinchi yuborish → `memberLikes: 1`
2. `GetMember` → `meLiked: [{ myFavorite: true }]`
3. Ikkinchi yuborish → `memberLikes: 0`
4. `GetMember` → `meLiked: []`

> `GetMember` da `input` ga **like bosilgan odamning** id'sini qo'y. O'z id'ing bo'lsa, `meLiked` bo'sh chiqadi.

---

## Eslab qol
- Like = **toggle**: bitta API ham like, ham unlike.
- `toggleLike` `+1` / `-1` **qaytaradi**, hisoblagichni esa `...StatsEditor` o'zgartiradi.
- `LikeModule` ning resolver'i yo'q — u **yordamchi** modul, `exports: [LikeService]`.
- Like bosishdan oldin: narsa **bor** va **ACTIVE** ekanini tekshir.
- Unique index → bitta odam, bitta narsa, **bitta like**.
- `meLiked`: bosgan → `[{ myFavorite: true }]`, bosmagan → `[]`, login qilmagan → `null`.
- Resolver ma'lumotni **tayyorlaydi**, service **mantiqni** bajaradi.
