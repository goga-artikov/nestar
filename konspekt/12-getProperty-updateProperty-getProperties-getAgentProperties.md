# 12-dars: getProperty, updateProperty, getProperties, getAgentProperties

## Dars rejasi
1. `getProperty` GraphQL API — bitta uyni olish
2. `updateProperty` GraphQL API — agent o'z uyini yangilaydi
3. `getProperties` GraphQL API — hamma aktiv uylarni filtr, saralash va sahifalash bilan olish
4. `getAgentProperties` GraphQL API — agent o'zining uylarini oladi

Commit: `feat: develop getProperty, updateProperty, getProperties and getAgentProperties GraphQL APIs`

---

## O'zgargan fayllar

| Fayl | Nima qo'shildi |
|---|---|
| `libs/config.ts` | `availableOptions`, `availablePropertySorts`, `lookupMember` |
| `libs/dto/property/property.ts` | `memberData` maydoni, `Properties` tipi |
| `libs/dto/property/property.input.ts` | `PricesRange`, `SquaresRange`, `PeriodsRange`, `PISearch`, `PropertiesInquiry`, `APISearch`, `AgentPropertiesInquiry` |
| `libs/dto/property/property.update.ts` | **yangi fayl** — `PropertyUpdate` |
| `components/property/property.resolver.ts` | 4 ta yangi API |
| `components/property/property.service.ts` | 4 ta metod + `propertyStatsEditor`, `shapeMatchQuery`; konstruktorga `ViewService` |

---

## 1. Tayyorgarlik: config va DTO'lar

### 1.1. `config.ts`

```ts
export const availableOptions = ['propertyBarter', 'propertyRent'];
export const availablePropertySorts = [
	'createdAt', 'updatedAt', 'propertyLikes',
	'propertyViews', 'propertyRank', 'propertyPrice',
];
```
- `availableOptions` — qidiruvda `options` ga faqat shu ikki qiymat kelishi mumkin.
- `availablePropertySorts` — `sort` ga faqat shu maydonlar keladi. Boshqa maydon yuborilsa, DTO'dagi `@IsIn` xato beradi. Bu xavfsizlik uchun: foydalanuvchi ixtiyoriy maydon bo'yicha saralay olmaydi.

```ts
export const lookupMember = {
	$lookup: {
		from: 'members',         // qaysi kolleksiyadan
		localField: 'memberId',  // property dagi maydon
		foreignField: '_id',     // members dagi maydon
		as: 'memberData',        // natija shu nomli yangi maydonga yoziladi
	},
};
```
Bu tayyor aggregation bosqichi: uyga uni joylagan agentni ulaydi. Bir necha joyda ishlatilgani uchun `config.ts` ga chiqarilgan.

### 1.2. `property.ts` — `memberData` va `Properties`

```ts
/** from aggregation **/
@Field(() => Member, { nullable: true })
memberData?: Member;
```
- `memberData` bazada (schema'da) **yo'q**. U faqat aggregation (`$lookup`) yoki qo'lda to'ldirilganda keladi.
- Shu sabab `nullable: true` va `?`.
- DTO'da e'lon qilingani uchun Postman'da `memberData { memberNick ... }` deb so'rash mumkin.

> ⚠️ GraphQL faqat so'ralgan maydonlarni qaytaradi. Postman'da `list { ... }` ichida `memberData { ... }` yozilmasa, agent ma'lumoti javobda ko'rinmaydi — backend qaytarayotgan bo'lsa ham.

```ts
@ObjectType()
export class Properties {
	@Field(() => [Property])
	list: Property[];               // shu sahifadagi uylar

	@Field(() => [TotalCounter], { nullable: true })
	metaCounter: TotalCounter[];    // [{ total: 25 }] — jami nechta uy
}
```
`Properties` — ro'yxat qaytaradigan API'lar uchun javob tipi. `TotalCounter` member DTO'sidan olinadi (`getAgents` darsida yaratilgan).

### 1.3. `property.update.ts` — `PropertyUpdate`

- `_id` — **majburiy** (`@IsNotEmpty`): qaysi uyni yangilash.
- Qolgan hamma maydonlar **ixtiyoriy** (`@IsOptional`, `nullable: true`): faqat yuborilgani o'zgaradi.
- `propertyStatus` ham bor — shu orqali agent uyni `SOLD` yoki `DELETE` qiladi.
- `soldAt?` va `deletedAt?` da `@Field` **yo'q** — ularni foydalanuvchi yubora olmaydi, faqat backend o'zi yozadi.

### 1.4. `property.input.ts` — qidiruv DTO'lari

**Oraliq (range) klasslari:**
```ts
PricesRange   { start: Int,  end: Int }   // narx oralig'i
SquaresRange  { start: Int,  end: Int }   // maydon (kv.m) oralig'i
PeriodsRange  { start: Date, end: Date }  // yaratilgan sana oralig'i
```

**`PISearch` (Properties Inquiry Search)** — `getProperties` uchun qidiruv maydonlari, hammasi ixtiyoriy:

| Maydon | Tipi | Ma'nosi |
|---|---|---|
| `memberId` | String | faqat shu agentning uylari |
| `locationList` | [PropertyLocation] | shaharlar ro'yxati |
| `typeList` | [PropertyType] | uy turlari |
| `roomsList` | [Int] | xonalar soni |
| `bedsList` | [Int] | yotoqxonalar soni |
| `options` | [String] | `propertyBarter`, `propertyRent` (`@IsIn(availableOptions, { each: true })`) |
| `pricesRange` | PricesRange | narx oralig'i |
| `periodsRange` | PeriodsRange | sana oralig'i |
| `squaresRange` | SquaresRange | maydon oralig'i |
| `text` | String | sarlavhada qidiriladigan so'z |

> `{ each: true }` — massivning **har bir elementi** tekshiriladi.

**`PropertiesInquiry`** — `getProperties` ning to'liq inputi:
```ts
page: Int          // @Min(1) — nechanchi sahifa
limit: Int         // @Min(1) — sahifada nechta
sort?: String      // @IsIn(availablePropertySorts)
direction?: Direction
search: PISearch   // majburiy (bo'sh {} bo'lsa ham yuborish kerak)
```

**`APISearch`** (Agent Properties Inquiry Search) — faqat bitta maydon: `propertyStatus?`.
**`AgentPropertiesInquiry`** — tuzilishi `PropertiesInquiry` bilan bir xil, faqat `search: APISearch`.

> `PISearch` va `APISearch` `export` qilinmagan — ular faqat shu fayl ichida ishlatiladi.

---

## 2. Resolver

```ts
@UseGuards(WithoutGuard)
@Query(() => Property)
public async getProperty(@Args('propertyId') input: string, @AuthMember('_id') memberId: ObjectId)
```

| API | Turi | Guard | Kim chaqiradi |
|---|---|---|---|
| `getProperty` | Query | `WithoutGuard` | hamma (login ixtiyoriy) |
| `updateProperty` | Mutation | `@Roles(AGENT)` + `RolesGuard` | faqat agent |
| `getProperties` | Query | `WithoutGuard` | hamma |
| `getAgentProperties` | Query | `@Roles(AGENT)` + `RolesGuard` | faqat agent |

- **`WithoutGuard`** — token bo'lsa memberni aniqlaydi, bo'lmasa ham o'tkazib yuboradi. Shu sabab `memberId` login qilmagan odam uchun `null` bo'ladi.
- **`shapeIntoMongoObjectId`** — string id'ni `ObjectId` ga aylantiradi. `getProperty` da `propertyId` uchun, `updateProperty` da `input._id` uchun ishlatiladi.
- Ma'lumot o'qiydigan API — `@Query`, o'zgartiradigan — `@Mutation`.

---

## 3. Service

Konstruktorga `ViewService` qo'shildi (`getProperty` da ko'rishni yozish uchun). `PropertyModule` da `ViewModule` oldindan import qilingan edi.

### 3.1. `getProperty`

```ts
public async getProperty(memberId: ObjectId, propertyId: ObjectId): Promise<Property> {
	const search: T = { _id: propertyId, propertyStatus: PropertyStatus.ACTIVE };

	const targetProperty: Property = await this.propertyModel.findOne(search).lean().exec();
	if (!targetProperty) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

	if (memberId) {
		const viewInput = { memberId: memberId, viewRefId: propertyId, viewGroup: ViewGroup.PROPERTY };
		const newView = await this.viewService.recordView(viewInput);
		if (newView) {
			await this.propertyStatsEditor({ _id: propertyId, targetKey: 'propertyViews', modifier: 1 });
			targetProperty.propertyViews++;
		}
		// meLiked
	}

	targetProperty.memberData = await this.memberService.getMember(null, targetProperty.memberId);
	return targetProperty;
}
```

**Bosqichlar:**
1. Faqat `ACTIVE` uy qidiriladi — sotilgan yoki o'chirilgan uy ko'rinmaydi.
2. `.lean()` — Mongoose hujjati emas, oddiy JS obyekt qaytaradi. Shu sabab keyin obyektga `memberData` qo'shish va `propertyViews++` qilish mumkin.
3. Login qilgan bo'lsa — `recordView` tekshiradi: bu odam bu uyni oldin ko'rganmi?
   - Ko'rmagan → yangi `View` yaratadi → `propertyViews` bazada `+1` va qo'ldagi obyektda ham `+1`.
   - Ko'rgan → `null` → hech narsa o'zgarmaydi. Shuning uchun bitta odam qayta-qayta ochsa ham view oshmaydi.
4. `getMember(null, ...)` — agentni olib `memberData` ga yozadi. Birinchi argument `null`, chunki bu yerda agent sahifasiga view yozish kerak emas.
5. `// meLiked` — keyingi darslarda "men like bosganmanmi" mantiqi qo'shiladi.

> **Nega `targetProperty.propertyViews++` qo'lda?** Obyekt bazadan **oshirishdan oldin** olingan. Bazadagi son oshdi, lekin qo'ldagi obyektdagi eski son qolgan — shuni ham yangilaymiz.

### 3.2. `propertyStatsEditor`

```ts
public async propertyStatsEditor(input: StatisticModifier): Promise<Property> {
	const { _id, targetKey, modifier } = input;
	return await this.propertyModel
		.findByIdAndUpdate(_id, { $inc: { [targetKey]: modifier } }, { new: true })
		.exec();
}
```
- Universal hisoblagich: istalgan raqamli maydonni oshiradi yoki kamaytiradi.
- `$inc` — MongoDB operatori, qiymatga qo'shadi (`modifier: -1` bo'lsa ayiradi).
- `[targetKey]` — computed key (pastda tushuntirilgan).
- `memberService.memberStatsEditor` ning property uchun nusxasi.

### 3.3. `updateProperty`

```ts
public async updateProperty(memberId: ObjectId, input: PropertyUpdate): Promise<Property> {
	const { propertyStatus } = input;
	const search: T = {
		_id: input._id,
		memberId: memberId,                    // faqat o'zining uyi
		propertyStatus: PropertyStatus.ACTIVE, // faqat aktiv uy
	};

	if (propertyStatus === PropertyStatus.SOLD) input.soldAt = moment().toDate();
	else if (propertyStatus === PropertyStatus.DELETE) input.deletedAt = moment().toDate();

	const result = await this.propertyModel.findOneAndUpdate(search, input, { new: true }).exec();
	if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

	if (input.soldAt || input.deletedAt) {
		await this.memberService.memberStatsEditor({
			_id: memberId, targetKey: 'memberProperties', modifier: -1,
		});
	}
	return result;
}
```

**Bosqichlar:**
1. `search` da `memberId` bor — agent **boshqa agentning uyini o'zgartira olmaydi**.
2. Status `SOLD` bo'lsa `soldAt`, `DELETE` bo'lsa `deletedAt` ga hozirgi vaqt yoziladi.
   - `moment()` — funksiya, hozirgi vaqt; `.toDate()` — metod, JS `Date` ga aylantiradi.
3. `findOneAndUpdate(search, input, { new: true })` — `{ new: true }` bo'lmasa, **eski** holat qaytadi.
4. `result` yo'q bo'lsa `UPDATE_FAILED`: uy boshqaniki, aktiv emas yoki umuman yo'q.
5. Sotilgan yoki o'chirilgan bo'lsa, agentning `memberProperties` (aktiv uylari soni) `-1`.

> 🐞 **Yahyoning kodidagi xato tuzatildi.** U yerda `let { soldAt, deletedAt } = input` qilib, sana oddiy o'zgaruvchiga yozilgan edi — `input` ga emas. Natijada `soldAt`/`deletedAt` bazaga hech qachon saqlanmasdi. Bizda `input.soldAt = ...` — to'g'ridan-to'g'ri `input` ga yoziladi.

### 3.4. Soft delete — `DELETE` nima qiladi?

`DELETE` statusi uyni bazadan **o'chirmaydi** — bu "soft delete". Hujjat MongoDB'da qoladi, faqat `propertyStatus: 'DELETE'` va `deletedAt` yoziladi.

| API | `DELETE` uyni ko'radimi? | Sababi |
|---|---|---|
| `getProperty` | ❌ | `propertyStatus: ACTIVE` |
| `getProperties` | ❌ | `propertyStatus: ACTIVE` |
| `getAgentProperties` | ❌ | `{ $ne: DELETE }`, `DELETE` so'ralsa xato |
| `getAllPropertiesByAdmin` | ✅ | faqat admin |

- Agent o'chirgan uyini **qayta tiklay olmaydi** — `updateProperty` faqat `ACTIVE` uyni topadi.
- Butunlay o'chirish faqat admin'ning `removePropertyByAdmin` API'si orqali (13-dars).

### 3.5. `getProperties`

```ts
public async getProperties(memberId: ObjectId, input: PropertiesInquiry): Promise<Properties> {
	const match: T = { propertyStatus: PropertyStatus.ACTIVE };
	const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

	this.shapeMatchQuery(match, input);
	console.log('match:', match);

	const result = await this.propertyModel
		.aggregate([
			{ $match: match },
			{ $sort: sort },
			{
				$facet: {
					list: [
						{ $skip: (input.page - 1) * input.limit },
						{ $limit: input.limit },
						// meLiked
						lookupMember,
						{ $unwind: '$memberData' },
					],
					metaCounter: [{ $count: 'total' }],
				},
			},
		])
		.exec();
	if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

	return result[0];
}
```

**Bosqichlar:**
1. `match` — boshlang'ich filtr: faqat aktiv uylar.
2. `sort` — saralash obyekti (standart: `{ createdAt: -1 }`).
3. `shapeMatchQuery` — qidiruv maydonlarini `match` ga qo'shadi.
4. `aggregate` — pipeline (pastda batafsil).
5. `result[0]` — `$facet` hammasini bitta hujjatga yig'adi: `{ list: [...], metaCounter: [{ total }] }`.

### 3.6. `shapeMatchQuery`

```ts
private shapeMatchQuery(match: T, input: PropertiesInquiry): void {
	const { memberId, locationList, roomsList, bedsList, typeList,
		periodsRange, pricesRange, squaresRange, options, text } = input.search;

	if (memberId) match.memberId = shapeIntoMongoObjectId(memberId);
	if (locationList) match.propertyLocation = { $in: locationList };
	if (roomsList) match.propertyRooms = { $in: roomsList };
	if (bedsList) match.propertyBeds = { $in: bedsList };
	if (typeList) match.propertyType = { $in: typeList };

	if (pricesRange) match.propertyPrice = { $gte: pricesRange.start, $lte: pricesRange.end };
	if (periodsRange) match.createdAt = { $gte: periodsRange.start, $lte: periodsRange.end };
	if (squaresRange) match.propertySquare = { $gte: squaresRange.start, $lte: squaresRange.end };

	if (text) match.propertyTitle = { $regex: new RegExp(text, 'i') };
	if (options) {
		match['$or'] = options.map((ele) => {
			return { [ele]: true };
		});
	}
}
```

- **`private`** — faqat shu klass ichida ishlatiladi.
- **`async` yo'q** — bazaga murojaat yo'q, faqat obyekt yig'iladi.
- **`void`** — hech narsa qaytarmaydi. JS'da obyekt **havola (reference)** orqali uzatiladi, shuning uchun metod ichidagi `match.x = ...` o'zgarishi `getProperties` dagi asl `match` da ham ko'rinadi.
- Har bir `if` — faqat foydalanuvchi **yuborgan** maydon filtrga qo'shiladi.

**Ishlatilgan MongoDB operatorlari:**

| Operator | Ma'nosi | Misol |
|---|---|---|
| `$in` | ro'yxatdagilardan biri | `{ propertyLocation: { $in: ['SEOUL', 'BUSAN'] } }` |
| `$gte` | ≥ (katta yoki teng) | `{ propertyPrice: { $gte: 100 } }` |
| `$lte` | ≤ (kichik yoki teng) | `{ propertyPrice: { $lte: 500 } }` |
| `$regex` | matn ichida qidirish | `new RegExp('villa', 'i')` — `'i'` = katta-kichik harf farqlanmaydi |
| `$or` | shartlardan kamida bittasi | `[{ propertyBarter: true }, { propertyRent: true }]` |
| `$ne` | teng emas | `{ $ne: 'DELETE' }` |

`shapeIntoMongoObjectId(memberId)` kerak, chunki **aggregation'da** Mongoose string'ni avtomatik `ObjectId` ga aylantirmaydi (`findOne` da aylantiradi).

**Yakuniy `match` misoli:**
```js
{
	propertyStatus: 'ACTIVE',
	propertyLocation: { $in: ['SEOUL'] },
	propertyPrice: { $gte: 100, $lte: 500 },
	$or: [{ propertyRent: true }],
}
```

### 3.7. `getAgentProperties`

```ts
public async getAgentProperties(memberId: ObjectId, input: AgentPropertiesInquiry): Promise<Properties> {
	const { propertyStatus } = input.search;
	if (propertyStatus === PropertyStatus.DELETE) throw new BadRequestException(Message.NOT_ALLOWED_REQUEST);

	const match: T = {
		memberId: memberId,
		propertyStatus: propertyStatus ?? { $ne: PropertyStatus.DELETE },
	};
	const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

	// aggregate — getProperties dagi bilan bir xil
}
```

- Agent o'chirilgan uylarini so'rasa → `NOT_ALLOWED_REQUEST`.
- `match.memberId` — faqat o'zining uylari (`memberId` tokendan keladi, input'dan emas).
- Status berilsa (`ACTIVE` yoki `SOLD`) — faqat shu status; berilmasa — `DELETE` dan boshqa hammasi.
- `getProperties` dan farqi: agent o'zining **sotilgan** uylarini ham ko'ra oladi.

---

## 4. Aggregation pipeline batafsil

```
propertyModel.aggregate([ 1-bosqich, 2-bosqich, 3-bosqich ])
```
Har bir bosqich oldingisining **natijasi** ustida ishlaydi.

| Bosqich | Vazifasi |
|---|---|
| `$match` | filtr — faqat shartga mos hujjatlar o'tadi |
| `$sort` | tartiblash |
| `$facet` | bitta natijadan bir nechta **parallel** natija yasaydi |

**`$facet` ichida:**
- `list` — sahifalangan ro'yxat:
  - `$skip: (page - 1) * limit` — oldingi sahifalarni tashlab ketadi. `page: 3, limit: 5` → 10 ta tashlanadi.
  - `$limit: limit` — shu sahifadagi miqdor.
  - `lookupMember` — agentni ulaydi (`memberData: [ {...} ]`).
  - `$unwind: '$memberData'` — massivni ochadi: `[ {...} ]` → `{...}`. `'$memberData'` dagi `$` = "shu maydonning qiymati".
- `metaCounter` — `$count: 'total'` → `[{ total: 25 }]`. Frontend shu bilan sahifalar sonini hisoblaydi.

> `$lookup` sahifalashdan **keyin** qo'yilgan — 1000 ta uy bo'lsa ham, faqat 5 tasi uchun agent qidiriladi. Bu tezroq.

---

## 5. Yangi JS/TS tushunchalar

### 5.1. Optional chaining `?.`
```ts
input?.direction
```
`input` `null`/`undefined` bo'lsa xato bermasdan `undefined` qaytaradi. Oddiy `.` bo'lsa: `Cannot read property 'direction' of undefined`.

### 5.2. Nullish coalescing `??`
```ts
input?.direction ?? Direction.DESC
```
Chap tomon `null`/`undefined` bo'lsa, o'ng tomonni oladi.

| Kelgan | Natija |
|---|---|
| `"ASC"` | `1` |
| `"DESC"` | `-1` |
| yo'q | `-1` (standart) |

`||` dan farqi: `||` `0`, `''`, `false` da ham ishlaydi. `??` faqat `null`/`undefined` da — standart qiymat uchun xavfsizroq.

### 5.3. `Direction` enum
```ts
export enum Direction {
	ASC = 1,   // o'sish: eskidan yangiga, arzondan qimmatga
	DESC = -1, // kamayish: yangidan eskiga
}
registerEnumType(Direction, { name: 'Direction' });
```
- MongoDB `$sort` aynan `1` va `-1` ni tushunadi. Enum ularga o'qiladigan nom beradi.
- `registerEnumType` — funksiya, enum'ni GraphQL sxemasiga qo'shadi. Postman'da `"DESC"` yuborasiz, NestJS uni `-1` ga aylantiradi.

### 5.4. Computed key `{ [x]: ... }`
Obyekt kalitining nomini o'zgaruvchining **qiymatidan** oladi.
```ts
const ele = 'propertyRent';
{ ele: true }   // → { ele: true }           (so'zma-so'z)
{ [ele]: true } // → { propertyRent: true }  (qiymati)
```
Bizda 3 joyda:
```ts
{ [input?.sort ?? 'createdAt']: ... }  // sort
{ $inc: { [targetKey]: modifier } }    // propertyStatsEditor
options.map((ele) => ({ [ele]: true })) // shapeMatchQuery
```

### 5.5. Destructuring
```ts
const { propertyStatus } = input;          // = input.propertyStatus
const { _id, targetKey, modifier } = input;
```

### 5.6. `.lean()`
Mongoose hujjati o'rniga oddiy JS obyekt. Tezroq va obyektga yangi maydon (`memberData`) qo'shish mumkin.

---

## 6. Postman'da sinash

**GetProperty**
```graphql
query GetProperty($input: String!) {
	getProperty(propertyId: $input) {
		_id
		propertyTitle
		propertyViews
		memberData { _id memberNick memberType }
	}
}
```
Login qilib (Authorization'da token bilan) birinchi marta ochilsa `propertyViews` +1, qayta ochilsa o'zgarmaydi.

**UpdateProperty** (agent tokeni bilan)
```json
{ "input": { "_id": "...", "propertyStatus": "SOLD" } }
```
Javobda `soldAt` sana bilan chiqishi kerak.

**GetProperties**
```json
{
	"input": {
		"page": 1,
		"limit": 5,
		"sort": "createdAt",
		"direction": "DESC",
		"search": {
			"locationList": ["SEOUL"],
			"pricesRange": { "start": 0, "end": 1000000 },
			"options": ["propertyRent"],
			"text": "villa"
		}
	}
}
```
`search: {}` bo'sh yuborsa ham bo'ladi, lekin uni umuman tushirib qoldirib bo'lmaydi — u majburiy.

**GetAgentProperties** (agent tokeni bilan)
```json
{ "input": { "page": 1, "limit": 5, "search": { "propertyStatus": "ACTIVE" } } }
```

> Javobda agent ma'lumoti ko'rinishi uchun so'rovning `list { ... }` qismiga `memberData { ... }` ni albatta qo'shing.

---

## Xulosa
- **getProperty** — aktiv uyni topadi, login qilgan foydalanuvchi birinchi marta ko'rsa view'ni +1 qiladi, agent ma'lumotini qo'shib qaytaradi.
- **updateProperty** — agent faqat o'zining aktiv uyini yangilaydi; `SOLD`/`DELETE` bo'lsa sanani yozib, `memberProperties` ni -1 qiladi.
- **getProperties** — aktiv uylarni filtr (`shapeMatchQuery`), saralash va sahifalash bilan aggregation orqali qaytaradi.
- **getAgentProperties** — agent o'zining o'chirilmagan uylarini status bo'yicha oladi.
