# NESTAR — konspekt (mundarija)

Bu papka faqat o'qish uchun. Loyiha kodiga hech qanday ta'siri yo'q.
Har bir fayl — bitta dars kuni. Ichida: qaysi commit'lar, nima qilindi, mantiq va "eslab qol".

| № | Fayl | Sana | Mavzu |
|---|------|------|-------|
| 1 | [01-loyiha-boshlanishi.md](01-loyiha-boshlanishi.md) | 30-noyabr | Monorepo, .env, Prettier, birinchi GraphQL query, loyiha standartlari |
| 2 | [02-mongodb-schema-enum.md](02-mongodb-schema-enum.md) | 2-dekabr | MongoDB ulanishi, Schema modellar, enum'lar |
| 3 | [03-modullar-member.md](03-modullar-member.md) | 4-dekabr | Komponent modullar, Member resolver + service + model |
| 4 | [04-pipe-signup-login.md](04-pipe-signup-login.md) | 5-dekabr | DTO + validatsiya (pipe), signup, login |
| 5 | [05-global-pipe-xato-interceptor.md](05-global-pipe-xato-interceptor.md) | 7-dekabr | Global ValidationPipe, global xato ushlagich, Logging interceptor |
| 6 | [06-bcrypt-jwt.md](06-bcrypt-jwt.md) | 9-dekabr | Parolni hash qilish (bcrypt), JWT token |
| 7 | [07-guard-auth-roles.md](07-guard-auth-roles.md) | 10-dekabr | Authentication va Authorization: guard'lar, @Roles, @AuthMember |
| 8 | [08-updateMember-getMember-view.md](08-updateMember-getMember-view.md) | 12-dekabr | updateMember, getMember, View (ko'rishlar soni) |
| 9 | [09-getAgents-admin-apilar.md](09-getAgents-admin-apilar.md) | 13-dekabr | getAgents, getAllMembersByAdmin, updateMemberByAdmin, aggregation, sahifalash |
| 10 | [10-image-uploader.md](10-image-uploader.md) | 14-dekabr | imageUploader, imagesUploader, graphql-upload, stream |
| 11 | [11-property-createProperty.md](11-property-createProperty.md) | 14-dekabr | Property moduli, createProperty, memberStatsEditor ($inc) |
| 12 | [12-getProperty-updateProperty-getProperties-getAgentProperties.md](12-getProperty-updateProperty-getProperties-getAgentProperties.md) | 16-dekabr | getProperty, updateProperty, getProperties, getAgentProperties, shapeMatchQuery, soft delete |
| 13 | [13-admin-property-apilar.md](13-admin-property-apilar.md) | 16-dekabr | getAllPropertiesByAdmin, updatePropertyByAdmin, removePropertyByAdmin, uy hayot sikli |
| 14 | [14-board-article-apilar.md](14-board-article-apilar.md) | 18-dekabr | Board Article: 4 ta foydalanuvchi + 3 ta admin API, memberArticles, articleViews |
| 15 | [15-comment-apilar.md](15-comment-apilar.md) | 19-dekabr | Comment: create/update/getComments, removeCommentByAdmin, switch, hisoblagich tuzatishi |
| 16 | [16-like-apilar.md](16-like-apilar.md) | 21-dekabr | Like: likeTargetMember/Property/BoardArticle, toggleLike, meLiked |
| 17 | [17-follow-apilar.md](17-follow-apilar.md) | 21-dekabr | Follow: subscribe, unsubscribe, followings/followers ro'yxati, meFollowed, circular dependency |

---

## Butun loyiha bitta rasmda (so'rov yo'li)

Klient (Postman) → **Guard** (ruxsat) → **Interceptor** (REQUEST log) → **Pipe** (input tekshiruvi) → **Resolver** → **Service** → **MongoDB** → **Interceptor** (RESPONSE log + ms) → klient.

Xato bo'lsa → **formatError** → klientga `{ code, message }`.

Formula: **Guard → Interceptor → Pipe → Resolver → Service → Interceptor**
