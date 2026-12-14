# 11-dars — Property moduli, createProperty, memberStatsEditor (14-dekabr, kechqurun)

## Dars rejasi
1. Property Module uchun Property Resolver va Property Service hosil qilamiz
2. createProperty GraphQL API'ni develop qilamiz
3. Member collection hujjatlarining statistik ma'lumotlarini o'zgartirish tizimini (memberStatsEditor) hosil qilamiz

---

## 1. Property moduli
**`property.module.ts` — imports:**
- `MongooseModule.forFeature([{ name: 'Property', schema: PropertySchema }])` — 'Property' modelini ro'yxatga oladi
- `AuthModule` — RolesGuard ichidagi AuthService uchun
- `ViewModule` — keyinchalik property ko'rishlari uchun
- `MemberModule` — **MemberService**'dan foydalanish uchun

**Muhim:** bir modul boshqa modulning service'ini ishlatishi uchun o'sha modul uni **export** qilishi shart.
→ `member.module.ts` ga `exports: [MemberService]` qo'shildi.
(ViewModule ham shunday: `exports: [ViewService]` — MemberService uni ishlatadi.)

## 2. DTO'lar
**`PropertyInput` (`@InputType`) — klient yuboradi, ValidationPipe tekshiradi:**
- `propertyType`, `propertyLocation` — enum
- `propertyAddress`, `propertyTitle` — `@Length(3, 100)`
- `propertyPrice`, `propertySquare` — `Number` (kasr son bo'lishi mumkin)
- `propertyBeds`, `propertyRooms` — `@IsInt()` + `@Min(1)`, GraphQL'da `Int`
- `propertyImages` — `[String]` (uploader qaytargan yo'llar)
- ixtiyoriy: `propertyDesc` (`@Length(5, 500)`), `propertyBarter`, `propertyRent`, `constructedAt`
- `memberId` — **`@Field` yo'q**: klient yubora olmaydi, resolver tokendan qo'yadi

**`Property` (`@ObjectType`)** — javob shakli: bazadagi hamma maydon (`propertyViews`, `propertyLikes`, `propertyRank`, `createdAt` ...).

## 3. createProperty
**Resolver:**
- `@Roles(MemberType.AGENT)` + `@UseGuards(RolesGuard)` — faqat **AGENT** kira oladi
- `@AuthMember('_id') memberId` — token egasining `_id`'si
- `input.memberId = memberId` — property **o'zini yaratgan agentga** bog'lanadi (boshqa birov nomidan yaratib bo'lmaydi)

**Service:**
1. `propertyModel.create(input)` — bazaga yoziladi (Mongoose sxemasi tekshiradi: required, enum, unique index)
2. `memberService.memberStatsEditor({ _id: result.memberId, targetKey: 'memberProperties', modifier: 1 })` — agentning property soni +1
3. Xato bo'lsa → **"Create failed!"**

**Unique index:** `propertyType + propertyLocation + propertyTitle + propertyPrice` birga takrorlanmasligi kerak → bir xil ma'lumot bilan ikkinchi marta yaratilsa "Create failed!".

## 4. memberStatsEditor — statistikani o'zgartirish tizimi
**`libs/types/common.ts` — yangi interface:**
```ts
export interface StatisticModifier {
	_id: ObjectId;      // kimning statistikasi
	targetKey: string;  // qaysi maydon: 'memberProperties', 'memberArticles', 'memberLikes' ...
	modifier: number;   // qanchaga: +1 yoki -1
}
```

**`member.service.ts`:**
```ts
findOneAndUpdate({ _id }, { $inc: { [targetKey]: modifier } }, { new: true })
```
- **`$inc`** — maydonni berilgan son qadar oshiradi (manfiy bo'lsa kamaytiradi)
- **`[targetKey]`** — computed key: maydon nomi o'zgaruvchidan olinadi → bitta metod **hamma** statistik maydon uchun ishlaydi
- Topilmasa → **"Update failed!"**

Keyingi darslarda: maqola yozilganda `memberArticles +1`, like bosilganda `memberLikes +1`, o'chirilganda `-1` — hammasi shu bitta metod orqali.

## 5. Postman'da sinash
- NESTAR → property → **CreateProperty** (GraphQL so'rov), URL: `localhost:3007/graphql`
- Query: `mutation CreateProperty($input: PropertyInput!) { createProperty(input: $input) { _id propertyType ... } }`
- Variables: `{ "input": { "propertyType": "APARTMENT", "propertyLocation": "SEOUL", "propertyAddress": "...", "propertyTitle": "...", "propertyPrice": 350000, "propertySquare": 120, "propertyBeds": 2, "propertyRooms": 4, "propertyImages": ["uploads/property/....jpeg"] } }`
- Authorization → Bearer `{{agent}}` (**AGENT** tokeni shart, aks holda 403)
- Tekshirish: `GetMember` bilan agentni olib, `memberProperties` oshganini ko'r.

**Postman tuzog'i:** chapdagi Query explorer'da checkbox bosilsa, Postman query'ni qayta yaratib `login(input: null)` qilib qo'yishi mumkin → "Expected value of type LoginInput!, found null". Birinchi qatorda `($input: ...)`, argumentda `$input` borligini tekshir.

---

## Eslab qol
- Boshqa modul service'i kerak → o'sha modulda **exports**, o'zingda **imports**.
- `memberId` klientdan emas, **tokendan** (`@AuthMember('_id')`).
- createProperty = faqat **AGENT**.
- **memberStatsEditor** = `$inc` + `[targetKey]` → bitta metod, hamma statistika.
- Property yaratildi → `memberProperties +1`.
