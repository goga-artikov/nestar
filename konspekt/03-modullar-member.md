# 3-dars — Komponent modullar va Member (4-dekabr)

## Commit'lar
1. `3d319dc` 19:10 — feat: create components related modules
2. `39f6670` 19:25 — feat: create member resolver & service model
3. `6a6b2af` 19:38 — feat: create member schema model

---

## 1. Komponent modullar
Har bir bo'lim uchun alohida modul yaratildi:
auth, member, property, board-article, comment, like, view, follow.

Hammasi **ComponentsModule**'ga yig'iladi, u esa **AppModule**'ga ulanadi.

Daraxt ko'rinishida:
- AppModule
  - ComponentsModule
    - MemberModule, AuthModule, PropertyModule, ...
  - DatabaseModule

## 2. Har bir modulning 3 qismi
**Restoran misoli:**
- **Resolver** — ofitsiant: buyurtmani (so'rovni) qabul qiladi va javobni olib keladi.
- **Service** — oshpaz: asosiy ishni (biznes mantiqni) bajaradi.
- **Model** — omborxona: bazadagi ma'lumot.

Resolver o'zi ish qilmaydi, service'ga beradi. Service bazaga murojaat qiladi.

## 3. Modelni service'ga ulash
- Modulda: `MongooseModule.forFeature([{ name: 'Member', schema: MemberSchema }])` → "Member" nomli modelni ro'yxatdan o'tkazadi.
- Service'da: `@InjectModel('Member') private readonly memberModel` → modelni DI orqali oladi.
- Shundan keyin service ichida `this.memberModel.create(...)`, `findOne(...)` kabi metodlar ishlaydi.

## 4. DI (Dependency Injection) — qisqa
"Kerakli narsani o'zing yaratma, senga tayyor berishadi."
- Biz konstruktorda **"menga X kerak"** deymiz.
- Nest uni o'zi yaratib, beradi (`new` yozmaymiz).
- Shart: klass `@Injectable()` bo'lsin va modulning `providers` ro'yxatida tursin.

---

## Eslab qol
- **Resolver** = qabul qiladi, **Service** = ishlaydi, **Model** = baza.
- **forFeature** = modelni modulga ulaydi; **@InjectModel** = service'ga beradi.
- **DI** = Nest kerakli klasslarni o'zi yaratib, ulab beradi.
