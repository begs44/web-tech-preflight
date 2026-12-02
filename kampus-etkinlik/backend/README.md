# Kampüs Etkinlikleri — Backend (Sprint 10)

Frontend'in yanında çalışan, etkinlikleri JSON olarak veren Express REST API'si. Veri MongoDB'de (Mongoose) durur. Etkinlik eklenir, okunur, güncellenir (`PATCH`), silinir (`DELETE`); başlıkta aranır ve yaklaşan etkinlikler ayrı listelenir. Sprint 10 ile kullanıcılar kaydolur, giriş yapıp JWT token alır; etkinlik oluşturmak token ister ve bir etkinliği yalnızca sahibi değiştirip silebilir. Okuma (GET) herkese açık.

Bengüsu İlhan · 2416501083

## Çalıştırma

```bash
cd kampus-etkinlik/backend
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
                         # .env içindeki MONGODB_URI'ye kendi veritabanı adresini yaz
npm run seed             # veritabanını 6 örnek etkinlikle doldurur
npm run dev              # dosya değişince sunucu yeniden başlar
```

Sunucu önce veritabanına bağlanır, sonra `http://localhost:3000` adresinde açılır. Terminalde `MongoDB bağlandı (Atlas)` ya da `(yerel)` yazısı görünür; bağlantı adresi şifre içerdiği için yazdırılmaz. Üretim gibi çalıştırmak için `npm start`.

## Ortam değişkenleri

| Değişken | Anlamı | Varsayılan |
|---|---|---|
| `PORT` | Sunucunun dinleyeceği port | `3000` |
| `MONGODB_URI` | MongoDB bağlantı adresi (Atlas ya da yerel), sonunda veritabanı adı `/kampus` | yok, zorunlu |
| `JWT_SECRET` | Token'ları imzalayan gizli anahtar; uzun ve rastgele olmalı | yok, zorunlu (yoksa sunucu açılmaz) |
| `JWT_EXPIRES_IN` | Token'ın geçerlilik süresi | `1h` önerilir |

`.env` GitHub'a gitmez; hangi değişkenlerin gerektiği `.env.example`'da yazar. Oradaki değerler yer tutucudur; gerçek Atlas adresi, şifresi ve `JWT_SECRET` sadece `.env`'de durur. Kodda yedek bir secret yoktur, değer her zaman `process.env`'den okunur. Rastgele bir secret üretmek için:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Port doluysa `.env` içindeki `PORT` değiştirilir.

## Seed

`npm run seed` önce `events` ve `users` collection'larını boşaltır (`deleteMany`). Sonra bir seed kullanıcısı (`seed@kampus.local`) oluşturur; parolası rastgele üretilir ve veritabanına sadece bcrypt hash'i yazılır. Ardından `src/data/seed-events.js`'teki 6 etkinliği, owner'ı bu kullanıcı olacak şekilde ekler (`insertMany`). Kaç kez çalıştırılırsa çalıştırılsın sonuç 1 kullanıcı ve 6 etkinliktir. İlk iki etkinliğin tarihi geçmişte; bu yüzden `/events/upcoming` listesinde görünmezler.

## Tarih biçimi

API'de tarih her yerde **`GG-AA-YYYY`**: `"15-10-2026"`. Veritabanında gerçek `Date` olarak durur, böylece tarih olarak sıralanır ve karşılaştırılır (metin olsaydı `"05-11-2026"`, `"15-10-2026"`'dan önce gelirdi). Dönüşümü `src/utils/date.js` yapar: schema'daki `set: parseDate` gelen metni `Date`'e, `get: formatDate` yanıtta yeniden metne çevirir. `"2026-12-20"` ya da `"31-02-2026"` gibi tarihler `400` döner.

## REST sözleşmesi

| Method | Endpoint | Amaç | Token | Başarı | Hata |
|---|---|---|---|---|---|
| GET | `/health` | Sunucu ayakta mı | — | 200 | — |
| POST | `/auth/register` | Kayıt: `{ name, email, password }` | — | 201 | 400, 409 |
| POST | `/auth/login` | Giriş: `{ email, password }` → `{ token, user }` | — | 200 | 401 |
| GET | `/auth/me` | Token sahibi kullanıcı | gerekir | 200 | 401 |
| GET | `/events` | Liste, tarihe göre sıralı; `?search=` başlıkta arar, `?category=` süzer, ikisi birlikte de olur | — | 200 | — |
| GET | `/events/upcoming` | Bugün ve sonrası, en yakın önce | — | 200 | — |
| GET | `/events/:id` | Tek etkinlik | — | 200 | 404 |
| POST | `/events` | Yeni etkinlik; owner token'dan gelir | gerekir | 201 | 400, 401 |
| PATCH | `/events/:id` | Sadece gönderilen alanları güncelle, güncel kaydı döndür | gerekir, sahibi | 200 | 400, 401, 403, 404 |
| DELETE | `/events/:id` | Sil, gövde yok | gerekir, sahibi | 204 | 401, 403, 404 |

`/events/upcoming` route'u `/events/:id`'den önce yazılı; yoksa Express "upcoming"i bir id sanar ve 404 döner.

### Status code'lar

- **200** tamam
- **201** oluşturuldu
- **204** işlem başarılı, yanıt gövdesi yok
- **400** eksik ya da yanlış veri
- **401** seni tanımıyorum: token yok, bozuk, başka secret'la imzalanmış ya da süresi dolmuş; girişte yanlış e-posta/parola
- **403** seni tanıyorum ama bu senin değil: başkasının etkinliği
- **404** bulunamadı
- **409** çakışma: bu e-posta zaten kayıtlı
- **500** beklenmeyen sunucu hatası (ayrıntı sadece terminalde)

### Hata biçimi

Bütün hatalar aynı biçimde döner:

```json
{ "error": { "message": "Event not found" } }
```

Geçersiz ya da olmayan id (`/events/yok`, silinmiş bir `_id`) her yerde `404` döner, 500 değil. Tanımsız adreslerde `404` ve `Route not found` döner. Beklenmeyen bir hata olursa hata yakalayıcı middleware `500` ve `Server error` döner; sunucu çökmez.

## Kimlik ve yetki

### Kayıt

`POST /auth/register` → `201`

```json
{ "name": "Ayşe", "email": "ayse@ornek.com", "password": "gizli123" }
```

```json
{ "_id": "…", "name": "Ayşe", "email": "ayse@ornek.com", "createdAt": "…", "updatedAt": "…" }
```

- `name`, `email` ya da `password` eksikse `400`; parola 6 karakterden kısaysa `400`.
- Aynı e-posta ikinci kez kaydedilirse `409`. E-posta küçük harfe çevrilip kırpılarak saklanır, yani `AYSE@ornek.com ` de aynı sayılır.
- Parola `bcryptjs` ile hash'lenir (maliyet 10); veritabanına sadece `passwordHash` yazılır, düz parola hiçbir yerde durmaz.
- User modelindeki `toJSON` ayarı `passwordHash` ve `__v`'yi siler; register, login ve `/auth/me` dahil hiçbir yanıtta `passwordHash` görünmez.

### Giriş

`POST /auth/login` → `200`

```json
{ "token": "eyJhbGciOi…", "user": { "_id": "…", "name": "Ayşe", "email": "ayse@ornek.com" } }
```

- Parola `bcrypt.compare` ile kayıtlı hash'le karşılaştırılır.
- Kayıtsız e-posta da yanlış parola da aynı kodu ve aynı mesajı alır: `401` `Invalid email or password`. Böylece sitede kimin kayıtlı olduğu dışarıdan öğrenilemez.
- Token `jsonwebtoken` ile imzalanır: payload'da sadece kullanıcının `_id`'si (`sub`) ve süre bilgisi var, secret `JWT_SECRET`, süre `JWT_EXPIRES_IN`.

### Token'ı gönderme

Korumalı isteklerde başlığa eklenir:

```
Authorization: Bearer eyJhbGciOi…
```

`src/middleware/auth.js` başlığı okur, `Bearer ` öneki yoksa `401` döner, token'ı `jwt.verify` ile doğrular (imza ve süre) ve başarılıysa `req.user = { id }` yazıp isteği controller'a geçirir. Token yoksa, bozuksa, başka bir secret'la imzalanmışsa ya da süresi dolmuşsa `401` döner.

### Sahiplik

- Her etkinliğin `owner` alanı var: `User`'a referans veren `ObjectId`, zorunlu.
- `POST /events`'te owner body'den değil token'dan gelir (`req.user.id`). Body'ye `"owner"` yazılsa bile yok sayılır.
- `PATCH` ve `DELETE` önce etkinliği bulur (yoksa `404`), sonra owner'ı token sahibiyle karşılaştırır (değilse `403`), en son günceller (`200`) ya da siler (`204`). `owner` bir ObjectId, `req.user.id` metin olduğu için karşılaştırmadan önce ikisi de metne çevrilir.
- `owner` PATCH ile değiştirilemez (`400`).

## Örnekler

`GET /health` → `200`

```json
{ "status": "ok", "time": "2026-11-25T06:47:07.764Z", "student": "2416501083" }
```

`GET /events/<listeden kopyalanan _id>` → `200`

```json
{
  "_id": "6afd49e46a370d5c3cd92c6b",
  "title": "Sıfırdan React Uygulama Atölyesi",
  "category": "Atölye",
  "capacity": 25,
  "date": "21-11-2026",
  "time": "10:00",
  "location": "Bilgisayar Laboratuvarı 3",
  "description": "Bileşen, props ve state kavramlarını adım adım uygulayarak basit bir yapılacaklar listesi yapıyoruz.",
  "createdAt": "2026-11-25T06:47:05.112Z",
  "updatedAt": "2026-11-25T06:47:05.112Z",
  "__v": 0
}
```

`POST /events` → `201`

```json
{
  "title": "Git Atölyesi",
  "category": "Atölye",
  "capacity": 30,
  "date": "01-12-2026",
  "time": "14:00",
  "location": "Bilgisayar Laboratuvarı 1",
  "description": "Git ve GitHub ile ilk adımlar."
}
```

Yanıtta MongoDB'nin verdiği `_id` ile `createdAt` ve `updatedAt` gelir. Doğrulamayı Mongoose schema'sı yapar, controller `ValidationError`'ı `400`'e çevirir:

| Alan | Kural |
|---|---|
| `title` | zorunlu, baştaki/sondaki boşluk kırpılır, 3–100 karakter |
| `category` | zorunlu; Seminer, Atölye, Söyleşi, Yarışma, Sosyal |
| `date` | zorunlu, `GG-AA-YYYY` |
| `capacity` | sayı, en az 0, yoksa 0 |
| `time`, `location` | yoksa boş metin |
| `description` | en çok 500 karakter, yoksa boş metin |

Sadece `title` gönderilirse `400`:

```json
{ "error": { "message": "Event validation failed: date: Path `date` is required., category: Path `category` is required." } }
```

`PATCH /events/:id` sadece gönderilen alanları değiştirir. `findByIdAndUpdate` iki ayarla çalışır: `returnDocument: "after"` yanıtta güncel kaydı döndürür, `runValidators: true` schema kurallarını güncellemede de uygular.

| PATCH gövdesi | Sonuç |
|---|---|
| `{ "capacity": 55 }` | 200, sadece `capacity` değişti |
| `{ "title": "  Yeni Başlık  " }` | 200, `"Yeni Başlık"` (trim) |
| `{ "date": "25-12-2026" }` | 200 |
| `{ }` | 400, `Body is empty` |
| `{ "category": "Parti" }` | 400, enum |
| `{ "_id": "abc" }` | 400, `_id cannot be changed` (`owner`, `createdAt`, `updatedAt`, `__v` de değiştirilemez) |
| `{ "date": "2026-12-20" }` | 400, tarih biçimi |
| `/events/yok` ya da silinmiş id | 404, `Event not found` |

`DELETE /events/:id` → `204`, gövde yok. Aynı istek bir daha gönderilirse `404`.

`GET /events?search=atölye&category=Atölye`: arama büyük/küçük harfe bakmaz (`$regex`, `$options: "i"`); `(`, `*`, `?` gibi işaretler kaçırıldığı için aramayı bozmaz.

`GET /events/upcoming`: `date` bugünün başına eşit ya da sonraki (`$gte`) etkinlikler, tarih ve saate göre artan sırada.

## Klasör yapısı

```
backend/
├─ src/
│  ├─ app.js                       Express uygulaması, route'lar, 404 ve hata yakalayıcı
│  ├─ server.js                    .env'yi okur, JWT_SECRET yoksa durur, önce veritabanına bağlanır, sonra portu dinler
│  ├─ seed.js                      npm run seed: sil, seed kullanıcısı + 6 etkinlik ekle
│  ├─ config/database.js           MongoDB bağlantısı (MONGODB_URI)
│  ├─ utils/date.js                "GG-AA-YYYY" ↔ Date, bugünün başı
│  ├─ middleware/auth.js           Bearer token'ı doğrular, req.user'ı doldurur
│  ├─ models/user-model.js         User: name, email (unique), passwordHash; yanıtta hash gizli
│  ├─ models/event-model.js        Event schema'sı (+ owner) → "events" collection'ı
│  ├─ data/seed-events.js          Örnek 6 etkinlik (2'si geçmiş tarihli)
│  ├─ routes/auth-routes.js        /auth/register, /auth/login, /auth/me
│  ├─ routes/event-routes.js       Etkinlik adresleri; POST, PATCH, DELETE önünde auth
│  ├─ controllers/auth-controller.js   register / login / me
│  └─ controllers/event-controller.js  Etkinlik CRUD, arama, /upcoming, sahiplik kontrolü
├─ requests/kampus-api.json        Postman collection (20 istek: etkinlik, kayıt, giriş, sahiplik)
├─ requests/run-results.json       Sprint 9 Collection Runner sonucu
├─ .env.example
├─ .gitignore
└─ package.json
```

Kurallar schema'da, işlemler modelde, istek/yanıt controller'da: her dosyanın tek bir işi var.

## Test

### Postman collection'ı

1. `npm run seed`, sonra `npm run dev`.
2. Postman'de **Import** ile `requests/kampus-api.json` dosyasını açın.
3. Collection › **Run** ile 20 isteği sırayla çalıştırın. Hedef: 42 test, hepsi yeşil.

Aynı collection terminalden de çalışır (backend açıkken): `newman run requests/kampus-api.json`.

Token'ları ve id'leri collection kendisi taşır: 5. istek her çalıştırmada yeni iki e-posta üretir (tekrar tekrar çalıştırılabilsin diye), giriş istekleri yanıttaki token'ı `tokenA` / `tokenB` değişkenine kaydeder, korumalı isteklerin **Authorization** sekmesinde **Bearer Token** olarak bu değişkenler yazılıdır.

| # | İstek | Beklenen |
|---|---|---|
| 1 | GET `/health` | 200, `status: ok` ve `student` |
| 2 | GET `/events` | 200, 6 kayıt (seed sonrası), `_id`, `createdAt`, `updatedAt` |
| 3 | GET `/events/{{eventId}}` | 200, listedeki etkinlik |
| 4 | GET `/events/111111` | 404 |
| 5 | POST `/auth/register` (A) | 201, `passwordHash` yok |
| 6 | POST `/auth/register` (aynı e-posta) | 409 |
| 7 | POST `/auth/register` (sadece `name`) | 400 |
| 8 | POST `/auth/login` (A) | 200, `token` ve `user` |
| 9 | POST `/auth/login` (yanlış parola) | 401 |
| 10–11 | B kaydolur ve giriş yapar | 201, 200 |
| 12 | GET `/auth/me` (A'nın token'ı) | 200, A |
| 13 | GET `/auth/me` (token'sız) | 401 |
| 14 | POST `/events` (token'sız) | 401 |
| 15 | POST `/events` (A, body'de sahte `owner`) | 201, owner = A |
| 16 | POST `/events` (A, sadece `title`) | 400 |
| 17–18 | B, A'nın etkinliğine PATCH / DELETE | 403, 403 |
| 19–20 | A kendi etkinliğine PATCH / DELETE | 200, 204 |

### Sprint 9 collection'ı

`newman run https://webdersi.vercel.app/test.json` Sprint 9 için yazılmıştır ve token göndermez. Sprint 10'dan sonra GET istekleri (01–04, 14–16) geçmeye devam eder; POST, PATCH ve DELETE istekleri token istediği için 401 alır. Bu beklenen davranıştır.

### Kalıcılık testi

1. `npm run seed`, sonra `npm run dev`.
2. Giriş yapıp token alın, POST `/events` (Bearer token ile) → 201, `_id`'yi not alın.
3. Terminalde `Ctrl+C` ile sunucuyu durdurun, tekrar `npm run dev`.
4. GET `/events` → 7 kayıt, yeni etkinlik listede; Atlas › Browse Collections › `events`'te de görünür.

Frontend (`localhost:5173`) bu API'ye Sprint 11'de bağlanacak; `cors` paketi frontend'in istek atmasına şimdiden izin verir.
