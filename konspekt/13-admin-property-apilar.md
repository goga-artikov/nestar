# 13-dars: getAllPropertiesByAdmin, updatePropertyByAdmin, removePropertyByAdmin

## Dars rejasi
1. `getAllPropertiesByAdmin` GraphQL API — admin hamma uylarni ko'radi
2. `updatePropertyByAdmin` GraphQL API — admin istalgan uyni yangilaydi
3. `removePropertyByAdmin` GraphQL API — admin uyni bazadan butunlay o'chiradi

Commit: `feat: develop getAllPropertiesByAdmin, updatePropertyByAdmin and removePropertyByAdmin GraphQL APIs`

---

## O'zgargan fayllar

| Fayl | Nima qo'shildi |
|---|---|
| `libs/dto/property/property.input.ts` | `ALPISearch`, `AllPropertiesInquiry` |
| `components/property/property.resolver.ts` | 3 ta admin API (`/** ADMIN **/` ostida) |
| `components/property/property.service.ts` | 3 ta metod |

Yangi fayl yo'q — 12-darsda yaratilgan `PropertyUpdate`, `Properties`, `lookupMember` qayta ishlatiladi.

---

## 1. DTO: `AllPropertiesInquiry`

```ts
@InputType()
class ALPISearch {
	@IsOptional()
	@Field(() => PropertyStatus, { nullable: true })
	propertyStatus?: PropertyStatus;

	@IsOptional()
	@Field(() => [PropertyLocation], { nullable: true })
	propertyLocationList?: PropertyLocation[];
}

@InputType()
export class AllPropertiesInquiry {
	page: number;        // @Min(1)
	limit: number;       // @Min(1)
	sort?: string;       // @IsIn(availablePropertySorts)
	direction?: Direction;
	search: ALPISearch;  // majburiy
}
```
- `ALPISearch` = **A**l**L** **P**roperties **I**nquiry **Search**.
- Admin qidiruvi ikki maydon bo'yicha: status va shaharlar ro'yxati.
- Tuzilishi `PropertiesInquiry` va `AgentPropertiesInquiry` bilan bir xil: `page`, `limit`, `sort`, `direction`, `search`. Faqat `search` ichi farq qiladi.

**Uchala "Inquiry" ni solishtirish:**

| Inquiry | Search | Kim uchun |
|---|---|---|
| `PropertiesInquiry` | `PISearch` — 10 ta filtr | hamma |
| `AgentPropertiesInquiry` | `APISearch` — `propertyStatus` | agent |
| `AllPropertiesInquiry` | `ALPISearch` — `propertyStatus`, `propertyLocationList` | admin |

---

## 2. Resolver

```ts
/** ADMIN **/

@Roles(MemberType.ADMIN)
@UseGuards(RolesGuard)
@Query(() => Properties)
public async getAllPropertiesByAdmin(
	@Args('input') input: AllPropertiesInquiry,
	@AuthMember('_id') memberId: ObjectId,
): Promise<Properties> {
	console.log('Query: getAllPropertiesByAdmin');
	return await this.propertyService.getAllPropertiesByAdmin(input);
}

@Roles(MemberType.ADMIN)
@UseGuards(RolesGuard)
@Mutation(() => Property)
public async updatePropertyByAdmin(@Args('input') input: PropertyUpdate): Promise<Property> {
	console.log('Mutation: updatePropertyByAdmin');
	input._id = shapeIntoMongoObjectId(input._id);
	return await this.propertyService.updatePropertyByAdmin(input);
}

@Roles(MemberType.ADMIN)
@UseGuards(RolesGuard)
@Mutation(() => Property)
public async removePropertyByAdmin(@Args('propertyId') input: string): Promise<Property> {
	console.log('Mutation: removePropertyByAdmin');
	const propertyId = shapeIntoMongoObjectId(input);
	return await this.propertyService.removePropertyByAdmin(propertyId);
}
```

| API | Turi | Guard | Argument |
|---|---|---|---|
| `getAllPropertiesByAdmin` | Query | `@Roles(ADMIN)` + `RolesGuard` | `input: AllPropertiesInquiry` |
| `updatePropertyByAdmin` | Mutation | `@Roles(ADMIN)` + `RolesGuard` | `input: PropertyUpdate` |
| `removePropertyByAdmin` | Mutation | `@Roles(ADMIN)` + `RolesGuard` | `propertyId: string` |

**E'tibor bering:**
- `RolesGuard` avval tokenni tekshiradi, keyin `memberType` ni `@Roles(...)` bilan solishtiradi. Admin bo'lmasa — `ONLY_SPECIFIC_ROLES_ALLOWED`.
- `getAllPropertiesByAdmin` da `memberId` olinadi, lekin service'ga **berilmaydi** — admin hamma uylarni ko'radi, uning id'si kerak emas.
- `updatePropertyByAdmin` va `removePropertyByAdmin` da `@AuthMember` umuman yo'q — admin kimning uyi ekanidan qat'i nazar ishlaydi.
- `updatePropertyByAdmin` agentning `updateProperty` bilan **bir xil DTO** (`PropertyUpdate`) ishlatadi.

---

## 3. Service

### 3.1. `getAllPropertiesByAdmin`

```ts
public async getAllPropertiesByAdmin(input: AllPropertiesInquiry): Promise<Properties> {
	const { propertyStatus, propertyLocationList } = input.search;
	const match: T = {};
	const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

	if (propertyStatus) match.propertyStatus = propertyStatus;
	if (propertyLocationList) match.propertyLocation = { $in: propertyLocationList };

	const result = await this.propertyModel
		.aggregate([
			{ $match: match },
			{ $sort: sort },
			{
				$facet: {
					list: [
						{ $skip: (input.page - 1) * input.limit },
						{ $limit: input.limit },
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

**Asosiy farq — `match` bo'sh obyektdan boshlanadi:**

| API | Boshlang'ich `match` |
|---|---|
| `getProperties` | `{ propertyStatus: ACTIVE }` |
| `getAgentProperties` | `{ memberId, propertyStatus: ... ?? { $ne: DELETE } }` |
| `getAllPropertiesByAdmin` | `{}` — **hech qanday cheklov yo'q** |

- Status berilmasa — `ACTIVE`, `SOLD`, `DELETE` hammasi keladi.
- Admin `DELETE` bo'lgan (soft delete qilingan) uylarni ko'ra oladigan **yagona** API shu.
- Shahar filtri `$in` bilan: `['SEOUL', 'BUSAN']` dan biri.
- Aggregation pipeline 12-darsdagi bilan bir xil (`$match` → `$sort` → `$facet`).

### 3.2. `updatePropertyByAdmin`

```ts
public async updatePropertyByAdmin(input: PropertyUpdate): Promise<Property> {
	const { propertyStatus } = input;
	const search: T = {
		_id: input._id,
		propertyStatus: PropertyStatus.ACTIVE,
	};

	if (propertyStatus === PropertyStatus.SOLD) input.soldAt = moment().toDate();
	else if (propertyStatus === PropertyStatus.DELETE) input.deletedAt = moment().toDate();

	const result = await this.propertyModel.findOneAndUpdate(search, input, { new: true }).exec();
	if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

	if (input.soldAt || input.deletedAt) {
		await this.memberService.memberStatsEditor({
			_id: result.memberId,
			targetKey: 'memberProperties',
			modifier: -1,
		});
	}

	return result;
}
```

**Agentning `updateProperty` dan farqlari:**

| | `updateProperty` (agent) | `updatePropertyByAdmin` |
|---|---|---|
| `search` da `memberId` | ✅ bor — faqat o'z uyi | ❌ yo'q — istalgan uy |
| `memberStatsEditor` ga `_id` | `memberId` (tokendan) | `result.memberId` (uy egasi) |

- `search` da `memberId` yo'q — admin **har qanday agentning** uyini o'zgartiradi.
- Statistikani kamaytirishda `result.memberId` ishlatiladi — ya'ni yangilangan uyning **egasi**. Admin'ning id'si emas! Chunki `memberProperties` agentning soni, adminniki emas.
- Bu ham faqat `ACTIVE` uyni topadi — `DELETE` uyni admin ham qayta tiklay olmaydi.

> 🐞 Yahyoning kodida bu yerda ham `soldAt`/`deletedAt` xatosi bor edi (`let { soldAt, deletedAt } = input`) — sana bazaga saqlanmasdi. Bizda `input.soldAt = ...` qilib tuzatilgan.

### 3.3. `removePropertyByAdmin`

```ts
public async removePropertyByAdmin(propertyId: ObjectId): Promise<Property> {
	const search: T = { _id: propertyId, propertyStatus: PropertyStatus.DELETE };
	const result = await this.propertyModel.findOneAndDelete(search).exec();
	if (!result) throw new InternalServerErrorException(Message.REMOVE_FAILED);

	return result;
}
```

- `propertyModel` ning `findOneAndDelete` metodi, argumenti `search` — hujjatni topib **bazadan butunlay o'chiradi** va o'chirilgan hujjatni qaytaradi.
- `search` da `propertyStatus: DELETE` — faqat oldin soft delete qilingan uyni o'chiradi. Aktiv yoki sotilgan uyni bu API bilan o'chirib bo'lmaydi.
- Bu "ikki bosqichli o'chirish" himoyasi: tasodifan aktiv uy yo'qolib ketmaydi.
- Topilmasa — `REMOVE_FAILED`.
- `memberStatsEditor` chaqirilmaydi, chunki `memberProperties` soni uy `DELETE` qilinganda allaqachon kamaytirilgan.

---

## 4. Uyning hayot sikli (lifecycle)

```
createProperty          →  ACTIVE   (memberProperties +1)
        │
        ├─ updateProperty / updatePropertyByAdmin (SOLD)    →  SOLD    (soldAt, memberProperties -1)
        │
        └─ updateProperty / updatePropertyByAdmin (DELETE)  →  DELETE  (deletedAt, memberProperties -1)
                                                                  │
                                              removePropertyByAdmin  →  bazadan butunlay o'chadi
```

| Status | Kim ko'radi |
|---|---|
| `ACTIVE` | hamma (`getProperty`, `getProperties`), agent, admin |
| `SOLD` | agentning o'zi (`getAgentProperties`), admin |
| `DELETE` | faqat admin (`getAllPropertiesByAdmin`) |
| o'chirilgan | hech kim |

---

## 5. Postman'da sinash

Hammasi **admin tokeni** bilan (Authorization → Bearer Token).

**GetAllPropertiesByAdmin**
```graphql
query GetAllPropertiesByAdmin($input: AllPropertiesInquiry!) {
	getAllPropertiesByAdmin(input: $input) {
		list {
			_id
			propertyTitle
			propertyStatus
			propertyLocation
			memberData { _id memberNick }
		}
		metaCounter { total }
	}
}
```
```json
{
	"input": {
		"page": 1,
		"limit": 10,
		"search": { "propertyStatus": "DELETE", "propertyLocationList": ["SEOUL"] }
	}
}
```
`search: {}` bo'sh bo'lsa — barcha statusdagi hamma uylar keladi.

**UpdatePropertyByAdmin**
```json
{ "input": { "_id": "...", "propertyStatus": "DELETE" } }
```
Javobda `propertyStatus: "DELETE"` va `deletedAt` sana bilan chiqadi.

**RemovePropertyByAdmin**
```graphql
mutation RemovePropertyByAdmin($input: String!) {
	removePropertyByAdmin(propertyId: $input) {
		_id
		propertyTitle
		propertyStatus
	}
}
```

> **Sinash tartibi:** avval `updatePropertyByAdmin` bilan statusni `DELETE` qiling → keyin `removePropertyByAdmin`. Aktiv uyni to'g'ridan-to'g'ri o'chirmoqchi bo'lsangiz, `Remove failed!` xatosi chiqadi.

**Tekshirish:** agent tokeni bilan shu API'larni chaqirsangiz — `Allowed only for members with specific roles!` xatosi chiqishi kerak.

---

## Xulosa
- **getAllPropertiesByAdmin** — cheklovsiz `match` bilan barcha statusdagi uylarni status va shahar bo'yicha filtrlab, sahifalab qaytaradi.
- **updatePropertyByAdmin** — admin egasidan qat'i nazar istalgan aktiv uyni yangilaydi; `SOLD`/`DELETE` bo'lsa uy egasining `memberProperties` ini -1 qiladi.
- **removePropertyByAdmin** — faqat soft delete qilingan (`DELETE`) uyni bazadan butunlay o'chiradi.
