# 7-dars — Authentication va Authorization (10-dekabr)

## Commit'lar
1. `af7db14` 00:41 — feat: create getAllMembersByAdmin and updateMemberByAdmin GraphQL APIs
2. `0d97161` 01:40 — feat; integration of Authentication and Authorization
3. `d8a71a9` 01:57 — feat: create checkAuthRoles for testing

---

## 0. Ikki savol
- **Authentication** — "Sen **kimsan**?" (token orqali aniqlash)
- **Authorization** — "Senga **nima ruxsat**?" (rol orqali tekshirish)

## 1. Bino qo'riqchisi misoli
- **Token** — propusk karta (login'da beriladi).
- **Guard** — eshikdagi qo'riqchi.
- **@Roles(ADMIN)** — xona eshigidagi "Faqat ADMIN" yozuvi.
- **@AuthMember** — qo'riqchi ichkaridagi xodimga "bu Goga, ID'si mana bu" deb uzatishi.

## 2. Uchta guard
**AuthGuard** — "Kartang bormi va haqiqiymi?"
1. Header'dan tokenni oladi (`Bearer` so'zidan keyingi qism).
2. Token yo'q → **400 "Bearer Token is not provided!"**
3. `verifyToken` → member.
4. Member'ni `request.body.authMember`'ga yozadi → o'tkazadi.

**RolesGuard** — "Kartang bor, lekin bu xonaga ruxsating bormi?"
1. `Reflector` orqali metoddagi `@Roles` ro'yxatini o'qiydi. `@Roles` yo'q → hamma o'tadi.
2. Token → member.
3. `hasRole` — member'ning roli ro'yxatda bormi? (`includes` / `indexOf > -1`)
4. Yo'q → **403 "Allowed only for members with specific roles!"**

**WithoutGuard** — "Karta bo'lmasa ham kiraver, bo'lsa ismingni yozib qo'yaman."
- Token bor va to'g'ri → member yoziladi.
- Token yo'q yoki noto'g'ri (`try/catch`) → `authMember = null`.
- **Hech qachon to'smaydi.**

## 3. Ikki o'z decorator'imiz
**@Roles(...)** — `SetMetadata('roles', [...])`
- O'zi **hech narsa tekshirmaydi**, faqat metodga "yorliq" (metadata) yopishtiradi.
- Yorliqni **RolesGuard** o'qiydi.

**@AuthMember()** — `createParamDecorator`
- Guard yozgan member'ni resolver **parametriga** olib keladi.
- `@AuthMember('_id')` → faqat _id
- `@AuthMember('memberNick')` → faqat nick
- `@AuthMember()` → butun member
- Guard ishlamagan bo'lsa → `null`.

## 4. shapeIntoMongoObjectId
JWT ichida `_id` oddiy **string** bo'lib qoladi → Mongo uchun qayta **ObjectId**'ga aylantiramiz.
String kelsa → ObjectId; allaqachon ObjectId bo'lsa → o'zini qaytaradi.

## 5. Kim qayerga kira oladi
- signup, login → **hamma**
- checkAuth, updateMember → **login bo'lgan har kim** (AuthGuard)
- checkAuthRoles → faqat **USER, AGENT** (RolesGuard)
- getAllMembersByAdmin → faqat **ADMIN** (RolesGuard)

## 6. Xato kodlari
- **401 Unauthorized** — "seni tanimayman" (authentication)
- **403 Forbidden** — "taniyman, lekin ruxsating yo'q" (authorization)

## 7. Postman'dan saboq
- 403 "specific roles" chiqsa → kodni emas, avval **tokenni** tekshir (kim nomidan kirgansan?).
- Bitta so'rovda bir nechta query so'rash mumkin (`checkAuthRoles` + `sayHello`).
- Biri `String!` bo'lib xato bersa → butun `data: null` bo'ladi.

---

## Eslab qol
- **AuthGuard** = kimligini, **RolesGuard** = ruxsatni, **WithoutGuard** = to'smaydi.
- **@Roles** = yorliq yozadi; **Reflector** = yorliqni o'qiydi.
- **@AuthMember** = guard topgan member'ni parametrga beradi.
- **401** = tanimayman, **403** = ruxsat yo'q.
