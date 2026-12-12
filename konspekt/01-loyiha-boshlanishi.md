# 1-dars — Loyiha boshlanishi (30-noyabr)

## Commit'lar
1. `0233e17` 20:19 — first commit
2. `d7e47cf` 21:03 — switch to commonjs and nest 10
3. `7d0971a` 21:12 — feat: develop nestar monorepo project
4. `66fd1b7` 21:27 — feat: configure env variables
5. `f820d8a` 21:34 — fix: installation packages & modify format standards
6. `b9bad73` 22:06 — feat: integration GraphQLModule and build first GraphQL query api
7. `522f6f4` 22:23 — feat: build project standards

---

## 1. Monorepo nima?
Bitta repo ichida **ikkita ilova**:
- **nestar-api** — asosiy server (GraphQL API). Klient shu bilan gaplashadi.
- **nestar-batch** — fon ishlari uchun alohida server (keyinchalik: hisob-kitob, reyting va h.k.).

Ikkalasi `apps/` papkasida turadi, lekin bitta `package.json` va `node_modules`'ni bo'lishadi.

**Buyruqlar:**
- `npm run start:dev` → nestar-api'ni ishga tushiradi (`--watch` — fayl o'zgarsa o'zi qayta yuklanadi)
- `npm run start:dev:batch` → nestar-batch

## 2. .env — maxfiy sozlamalar
- Port, MongoDB manzili, maxfiy kalitlar `.env` faylida turadi.
- `ConfigModule.forRoot()` — `.env`'ni o'qib, `process.env`'ga yuklaydi.
- `main.ts`'da: `app.listen(process.env.PORT_API ?? 3000)` → .env'da port bo'lsa o'sha, bo'lmasa 3000.
- `.env` GitHub'ga chiqmaydi (`.gitignore`'da).

## 3. Prettier — kod uslubi
- Tab bilan yozish, bitta qo'shtirnoq `'...'`, qator oxirida `;`, qator uzunligi 120.
- Maqsad: hamma fayl bir xil ko'rinishda bo'lsin.

## 4. Birinchi GraphQL query
- `GraphQLModule.forRoot({ driver: ApolloDriver, playground: true, autoSchemaFile: true })`
  - **Apollo** — GraphQL serveri.
  - **playground** — brauzerda test oynasi.
  - **autoSchemaFile** — schema'ni decorator'lardan o'zi yasaydi (biz qo'lda yozmaymiz).
- `AppResolver` → `sayHello` query → `"GraphQL API Server"` qaytaradi.

## 5. Loyiha standartlari (papka tuzilishi)
- `components/` — har bir bo'lim alohida modul (member, property ...). `components.module.ts` hammasini yig'adi.
- `database/` — MongoDB ulanishi.
- `libs/enums/` — o'zgarmas qiymatlar ro'yxati (masalan xato xabarlari `Message`).
- `libs/types/common.ts` — `T` turi: "istalgan kalit, istalgan qiymat" obyekti.
- `libs/config.ts` — yordamchi funksiyalar.

---

## Eslab qol
- **Monorepo** = bitta repo, ikkita server (api + batch).
- **.env** = maxfiy sozlamalar, GitHub'ga chiqmaydi.
- **GraphQL** = bitta manzil (`/graphql`), klient o'ziga kerak maydonlarni o'zi tanlaydi.
- **AppModule** = ilovaning ildizi, hamma modullar shu yerga ulanadi.
