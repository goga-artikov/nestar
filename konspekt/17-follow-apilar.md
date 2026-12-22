# 17-dars — Follow: 4 ta GraphQL API va meFollowed (21-dekabr)

## Dars rejasi
1. Follow moduliga daxldor DTO'larni loyihamizga yuklaymiz
2. subscribe, unsubscribe, getMemberFollowings va getMemberFollowers GraphQL API'larini develop qilamiz
3. getMember GraphQL API'ga daxldor subscription'ni tekshiruvchi mantiqni (meFollowed) joriy etamiz

Commit: `feat: develop subscribe, unsubscribe, getMemberFollowings and getMemberFollowers GraphQL APIs and checkSubscription logic`

---

## 0. Eng muhim ikki so'z
Butun konspektda bitta misol: **Goga Martinni kuzatadi** (Goga "Follow" tugmasini bosdi).

| So'z | Kim | Ma'nosi |
|---|---|---|
| `followerId` | **Goga** | kuzat**ayotgan** (obunachi) |
| `followingId` | **Martin** | kuzat**ilayotgan** |

Bazadagi hujjat: `{ followerId: Goga, followingId: Martin }`

Bitta obuna **ikki odamning** soniga ta'sir qiladi:
| Kim | Maydon | O'zgarish |
|---|---|---|
| Goga | `memberFollowings` (men kuzatayotganlar) | +1 |
| Martin | `memberFollowers` (meni kuzatayotganlar) | +1 |

## 1. O'zgargan fayllar
| Fayl | Nima |
|---|---|
| `libs/dto/follow/follow.input.ts` | `FollowSearch`, `FollowInquiry` (yangi) |
| `libs/dto/follow/follow.ts` | `MeFollowed`, `Follower`, `Following`, `Followers`, `Followings` (yangi) |
| `libs/dto/member/member.ts` | `meFollowed?: MeFollowed[]` |
| `libs/config.ts` | `lookupFollowingData`, `lookupFollowerData` |
| `components/follow/follow.module.ts` | sxema + Auth, Member modullari |
| `components/follow/follow.resolver.ts` | 4 ta API (yangi) |
| `components/follow/follow.service.ts` | 4 ta metod + `registerSubscription` (yangi) |
| `components/member/member.module.ts` | `Follow` modeli ro'yxatga olindi |
| `components/member/member.service.ts` | `checkSubscription`, `meFollowed` |

## 2. DTO'lar
**`FollowInquiry`:** `page`, `limit`, `search: { followingId?, followerId? }`.
**`Follower`** — obunachilar ro'yxatidagi qator, ichida `followerData` (obunachining profili).
**`Following`** — kuzatayotganlarim ro'yxatidagi qator, ichida `followingData` (kuzatilayotganning profili).
**`MeFollowed`** — `followingId`, `followerId`, `myFollowing`. "**Men** bu odamni kuzatyapmanmi?"

## 3. Resolver
| API | Turi | Guard | Nima qiladi |
|---|---|---|---|
| `subscribe` | Mutation | `AuthGuard` | obuna bo'lish |
| `unsubscribe` | Mutation | `AuthGuard` | obunani bekor qilish |
| `getMemberFollowings` | Query | `WithoutGuard` | X **kimlarni** kuzatyapti |
| `getMemberFollowers` | Query | `WithoutGuard` | X **ni kimlar** kuzatyapti |

`subscribe` da: `@Args('input')` → `followingId` (kimga), `@AuthMember('_id')` → `followerId` (kim, tokendan).

## 4. Service

### 4.1. subscribe — 4 qadam
```ts
public async subscribe(followerId: ObjectId, followingId: ObjectId): Promise<Follower> {
	// 1) o'ziga o'zi obuna bo'lish mumkin emas
	if (followerId.toString() === followingId.toString()) {
		throw new InternalServerErrorException(Message.SELF_SUBSCRIPTION_DENIED);
	}

	// 2) Martin bormi?
	const targetMember = await this.memberService.getMember(null, followingId);
	if (!targetMember) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

	// 3) Follow hujjatini yozish
	const result = await this.registerSubscription(followerId, followingId);

	// 4) ikkala odamning hisoblagichi
	await this.memberService.memberStatsEditor({ _id: followerId, targetKey: 'memberFollowings', modifier: 1 });
	await this.memberService.memberStatsEditor({ _id: followingId, targetKey: 'memberFollowers', modifier: 1 });

	return result;
}
```

**1) Nega `.toString()`?** `ObjectId` — obyekt. JS'da ikki xil obyekt `===` bilan solishtirilsa, ichi bir xil bo'lsa ham `false` chiqadi. Shuning uchun matnga aylantirib solishtiramiz.

**2) Nega `getMember(null, ...)`?** `getMember(kim ko'ryapti, kimni ko'ryapti)`. Goga profilni **ochmadi**, faqat tugmani bosdi. `null` berilsa `if (memberId)` bloki ishlamaydi → Martinning `memberViews` soni bekorga oshmaydi. Martin topilmasa, xatoni `getMember` ning o'zi tashlaydi.

**3) `registerSubscription`** — `private` yordamchi metod, `followModel.create(...)` ni `try/catch` bilan o'raydi.

**4) Tartib muhim:** hisoblagich **hujjat yaratilgandan keyin** oshadi. 3-qadamda xato chiqsa, 4-qadamga yetib bormaydi va sonlar buzilmaydi.

### 4.2. Ikki marta subscribe bosilsa?
1. 1- va 2-qadamdan o'tadi
2. `create` → **unique index** (`{ followingId: 1, followerId: 1 }`) rad etadi: `E11000 duplicate key`
3. `catch` → `Create failed!`
4. Hisoblagichlar **o'zgarmaydi**

### 4.3. unsubscribe — teskarisi
```ts
const result = await this.followModel.findOneAndDelete({ followingId, followerId }).exec();
if (!result) throw new InternalServerErrorException(Message.NO_DATA_FOUND); // obuna bo'lmagan ekan
// memberFollowings -1, memberFollowers -1
```
Obuna bo'lmagan odamdan chiqmoqchi bo'lsa → `No data found!`, sonlar o'zgarmaydi.

### 4.4. Like va Follow farqi
| | Like | Follow |
|---|---|---|
| API | bitta (toggle) | ikkita: `subscribe` / `unsubscribe` |
| 2-marta bosish | bekor bo'ladi (-1) | xato: `Create failed!` |
| Hisoblagich | 1 ta (like bosilgan narsada) | 2 ta (ikkala odamda) |
| O'ziga o'zi | cheklov yo'q | `Self subscription is denied!` |

### 4.5. Ro'yxatlar: Followings va Followers
Ikkalasi bir xil aggregation, faqat **uchta** joyi farq qiladi:

| | `getMemberFollowings` | `getMemberFollowers` |
|---|---|---|
| Savol | Goga **kimlarni** kuzatyapti? | Martin**ni kimlar** kuzatyapti? |
| `$match` | `{ followerId: Goga }` | `{ followingId: Martin }` |
| lookup | `lookupFollowingData` | `lookupFollowerData` |
| `$unwind` | `$followingData` | `$followerData` |

```ts
aggregate([
	{ $match: match },
	{ $sort: { createdAt: Direction.DESC } }, // eng oxirgi obuna birinchi
	{ $facet: {
		list: [{ $skip }, { $limit }, lookupFollowingData, { $unwind: '$followingData' }],
		metaCounter: [{ $count: 'total' }],
	} },
])
```
**Mantiq:** ro'yxat egasini `$match` qilamiz, **qarama-qarshi** tomonni lookup qilamiz. Goga kuzatayotganlarni so'rasak, Goganing o'zi emas, u kuzatayotgan odamlarning profili kerak.

- `search` da kerakli id bo'lmasa → `Bad Request`.
- Resolver'da id `shapeIntoMongoObjectId` qilinadi — aggregation `$match` string'ni ObjectId'ga o'zi aylantirmaydi.
- Saralash qat'iy: `sort` / `direction` input'da yo'q.

## 5. meFollowed — getMember'dagi tekshiruv
```ts
// member.service.ts
targetMember.meFollowed = await this.checkSubscription(memberId, targetId);

private async checkSubscription(followerId: ObjectId, followingId: ObjectId): Promise<MeFollowed[]> {
	const result = await this.followModel.findOne({ followingId, followerId }).exec();
	return result ? [{ followerId, followingId, myFollowing: true }] : [];
}
```
Frontend: `myFollowing: true` → tugma "**Following**", `[]` → "**Follow**".

**Nega `FollowService` emas, `Follow` modeli ishlatilgan?**
`FollowModule` allaqachon `MemberModule` ni import qiladi. Agar `MemberModule` ham `FollowModule` ni import qilsa, ikkalasi bir-birini kutib qoladi → **circular dependency**, server ishga tushmaydi. Shuning uchun `member.module.ts` da `Follow` **modelining o'zi** ro'yxatga olingan:
```ts
MongooseModule.forFeature([{ name: 'Follow', schema: FollowSchema }]),
```

## 6. Postman'da sinash
Token: `{{user}}` (kuzatayotgan odam).
```graphql
mutation Subscribe($input: String!) {
	subscribe(input: $input) { _id followingId followerId }
}
```
```json
{ "input": "<kuzatiladigan member _id>" }
```
**GetMemberFollowers:**
```json
{ "input": { "page": 1, "limit": 5, "search": { "followingId": "<kuzatilayotgan _id>" } } }
```
**GetMemberFollowings:** `"search": { "followerId": "<kuzatayotgan _id>" }`

**Tekshirish tartibi:**
1. `Subscribe` → Follow hujjati qaytadi
2. `Subscribe` yana → `Create failed!`
3. `GetMember` (kuzatilayotgan odam id'si bilan) → `meFollowed: [{ myFollowing: true }]`, `memberFollowers: 1`
4. `GetMemberFollowers` / `GetMemberFollowings` → `total: 1`
5. `Unsubscribe` → `GetMember` da `meFollowed: []`, `memberFollowers: 0`

---

## Eslab qol
- `followerId` = kuzat**ayotgan** (Goga), `followingId` = kuzat**ilayotgan** (Martin).
- Bitta obuna → **ikkita** hisoblagich: `memberFollowings` va `memberFollowers`.
- ObjectId'larni solishtirish → `.toString()`.
- `getMember(null, id)` → faqat "bormi?" tekshiruvi, view yozilmaydi.
- Avval hujjat, **keyin** hisoblagich.
- Follow toggle **emas**: 2-marta → `Create failed!` (unique index).
- Ro'yxatda: egasini `$match`, qarama-qarshi tomonni `lookup`.
- Modullar bir-birini import qilsa → **circular dependency**; yechim — kerakli **modelni** to'g'ridan-to'g'ri olish.
