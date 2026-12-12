# 8-dars — updateMember, getMember, View (12-dekabr, bugun)

## Commit'lar
1. `f29c7d9` 20:45 — fix: modify updateMember GraphQl api
2. `d6c80aa` 21:16 — feat: develop getMember GraphQL api
3. `c0a2f6b` 22:00 — modify view module to record visits

---

## 1. updateMember — o'z profilini yangilash
**Kim:** faqat login bo'lgan member (**AuthGuard**).

**Kiruvchi:** `MemberUpdate` DTO — hamma maydonlar ixtiyoriy (`@IsOptional`), faqat `_id` majburiy.

**Mantiq:**
1. Resolver `@AuthMember('_id')` bilan **token egasining** ID'sini oladi.
2. `delete input._id` → klient yuborgan `_id` **tashlab yuboriladi**.
   Sabab: boshqa odamning profilini o'zgartira olmasin — ID faqat tokendan olinadi.
3. Service: `findOneAndUpdate({ _id, memberStatus: ACTIVE }, input, { new: true })`
   - faqat **ACTIVE** member yangilanadi
   - `new: true` → **yangilangan** holatini qaytaradi
4. Topilmasa → **"Upload failed!"**
5. Yangi ma'lumot bilan **yangi token** yaratiladi va javobda qaytadi.

**Turi o'zgardi:** endi `String` emas, **`Member`** qaytaradi →
Postman'da maydonlarni tanlash va `input` berish shart.

## 2. getMember — boshqa member profilini ko'rish
**Kim:** hamma (**WithoutGuard**) — login bo'lmasa ham ko'ra oladi.

**Kiruvchi:** `memberId` (string) → `shapeIntoMongoObjectId` bilan ObjectId'ga.

**Mantiq:**
1. Qidiruv sharti: `_id = targetId` va status **ACTIVE yoki BLOCK** (`$in`). DELETE bo'lganlar chiqmaydi.
2. `.lean()` → oddiy JS obyekt qaytaradi (yengil, keyin `memberViews++` qilish mumkin).
3. Topilmasa → **"No data found!"**
4. Ko'rayotgan odam login bo'lgan bo'lsa (`memberId` bor) → **View yoziladi** (pastda).

Ikki ID'ni adashtirmang:
- **memberId** — kim **ko'ryapti** (tokendan)
- **targetId** — kimni **ko'ryapti** (argumentdan)

## 3. View — ko'rishlar soni
**Maqsad:** profil necha marta ko'rilganini sanash, lekin bitta odam **bir marta** hisoblansin.

**ViewModule:** View modelini ulaydi va `ViewService`'ni **exports** qiladi → MemberModule uni import qiladi.

**ViewService.recordView(input):**
1. `checkViewExistence` → shu member shu narsani avval ko'rganmi? (`memberId + viewRefId`)
2. Ko'rmagan → **"- New View Insert -"** log, yangi view yaratiladi va qaytadi.
3. Ko'rgan → `null`.

**getMember ichida:**
1. `viewInput = { memberId, viewRefId: targetId, viewGroup: MEMBER }`
2. `recordView` yangi view qaytarsa:
   - bazada `$inc: { memberViews: 1 }` → son 1 ga oshadi
   - javobda ham `targetMember.memberViews++` → klient yangi sonni darhol ko'radi

**Natija:**
- 1-marta ko'rsa → views +1
- qayta ko'rsa → o'zgarmaydi
- tokensiz ko'rsa → view yozilmaydi (`memberId` yo'q)

## 4. Bugungi Postman saboqlari
- **"must have a selection of subfields"** → obyekt qaytaradigan query'da maydonlarni yozish kerak.
- **"argument input is required"** → `input`'ni Variables'da berish kerak.
- Postman'da tur eski ko'rinsa (`String!` o'rniga `Member!`) → **🔄 Refresh** schema.
- **"Variable $input of type String used in position expecting String!"** → `String!` deb `!` qo'yish kerak.
- `memberNick[without] => none` → token yuborilmagan → view yozilmaydi.
- Funksiya nomi bitta harfga farq qilsa → **"Cannot find name"** (`shapeIntoMongodbObjectId` → `shapeIntoMongoObjectId`).

---

## Eslab qol
- **updateMember** = faqat o'zini, ID **tokendan**, `new: true` → yangilangan holat.
- **getMember** = hamma ko'radi (WithoutGuard), DELETE ko'rinmaydi.
- **memberId** = kim ko'ryapti, **targetId** = kimni.
- **View** = bir odam bir marta; yangi bo'lsa `$inc` bilan +1.
- Postman xato bersa → avval xato **matnini** o'qi, odatda javob o'sha yerda.
