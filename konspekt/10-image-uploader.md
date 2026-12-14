# 10-dars — Rasm yuklash: imageUploader va imagesUploader (14-dekabr, kunduzi)

## Commit'lar
- `8c9b139` feat: develop single and multi image uploader mutation GraphQL APIs
- `13364ab` fix: modify upload images configurations

## Dars rejasi
1. Bitta rasm yuklaydigan `imageUploader` mutation
2. Bir nechta rasm yuklaydigan `imagesUploader` mutation
3. Upload sozlamalari (`main.ts`, `app.module.ts`)

---

## 1. Sozlamalar — rasm GraphQL orqali qanday keladi?
GraphQL odatda faqat JSON qabul qiladi. Fayl yuborish uchun **graphql-upload** paketi ishlatiladi.

**`main.ts`:**
- `app.use(graphqlUploadExpress({ maxFileSize: 15000000, maxFiles: 10 }))` — fayllarni qabul qiladi: bitta fayl ko'pi bilan ~15 MB, bir so'rovda ko'pi bilan 10 ta.
- `app.use('/uploads', express.static('./uploads'))` — `uploads` papkasidagi fayllarni brauzerdan ochish mumkin bo'ladi (`localhost:3007/uploads/...`).
- `app.enableCors({ origin: true, credentials: true })` — frontend boshqa portdan so'rov yubora oladi.

**`app.module.ts`:** `GraphQLModule` ichida `uploads: false` — Apollo'ning eski ichki upload'ini o'chiramiz, o'rniga graphql-upload ishlaydi.

**`config.ts`:**
- `validMimeTypes = ['image/png', 'image/jpg', 'image/jpeg']` — faqat shu turdagi rasmlarga ruxsat.
- `getSerialForImage(filename)` — fayl kengaytmasini (`.png`) saqlab, nomini `uuid` bilan almashtiradi → nomlar hech qachon takrorlanmaydi.

## 2. imageUploader — bitta rasm
- **Kim:** faqat login qilganlar (`AuthGuard`).
- **Kiruvchi:** `file` (turi `GraphQLUpload`) va `target` (qaysi papkaga: `member`, `property`, ...).
- **Qadamlar:**
  1. `filename` yo'q bo'lsa → **"Upload failed!"**
  2. `mimetype` ruxsat etilganlar ichida bo'lmasa → **"Please provide jpg, jpeg or png images!"**
  3. Yangi nom: `uploads/<target>/<uuid>.png`
  4. `createReadStream()` → `.pipe(createWriteStream(url))` — fayl oqim (stream) bo'lib diskka yoziladi
  5. `finish` bo'lsa → tayyor; `error` bo'lsa → "Upload failed!"
- **Qaytaradi:** fayl yo'li (`String`), masalan `uploads/member/1a2b...png`.

## 3. imagesUploader — bir nechta rasm
- Kiruvchi: `files` — `[GraphQLUpload]` (massiv) va `target`.
- `files.map(...)` — har bir rasm uchun yuqoridagi qadamlar alohida bajariladi.
- `uploadedImages[index] = url` — natija rasm tartibi bo'yicha joylanadi.
- `Promise.all(promisedList)` — hamma rasm yozib bo'linishini kutadi.
- Bitta rasm xato bo'lsa, qolganlari baribir yuklanadi (xato `catch` ichida ushlanadi).
- **Qaytaradi:** yo'llar massivi (`[String]`).

## 4. Postman'da sinash
- So'rov turi: **POST**, Body → **form-data** (GraphQL emas!).
- Kalitlar:
  - `operations` (Text) — `{ "query": "mutation ImagesUploader($files: [Upload!]!, $target: String!) { imagesUploader(files: $files, target: $target) }", "variables": { "files": [null, null], "target": "property" } }`
  - `map` (Text) — `{ "0": ["variables.files.0"], "1": ["variables.files.1"] }`
  - `0`, `1`, ... (File) — rasmlarning o'zi
- Authorization → Bearer token (login qilgan member).
- Headers'ga `apollo-require-preflight: true` kerak bo'lishi mumkin (CSRF himoyasi).

---

## Eslab qol
- Fayl GraphQL'ga **form-data** bilan keladi: `operations` + `map` + fayllar.
- **stream**: `createReadStream().pipe(createWriteStream(url))` — fayl bo'lib-bo'lib diskka yoziladi.
- Nom **uuid** bilan yasaladi → takrorlanmaydi.
- Faqat **png / jpg / jpeg**.
- Natija — fayl **yo'li**; keyin shu yo'l `memberImage` yoki `propertyImages` ga yoziladi.
