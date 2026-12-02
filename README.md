# Web Teknolojileri ve Programlama

Kampüs Etkinlikleri: fakültedeki seminer, atölye, söyleşi ve sosyal etkinlikleri listeleyen, arayan ve yöneten React uygulaması ve etkinlikleri JSON olarak veren Express REST API'si.

Bengüsu İlhan · 2416501083

## Canlı adres

https://bengusuilhan-frontend.vercel.app

## Kurulum

```bash
cd kampus-etkinlik/frontend
npm install
npm run dev
```

Üretim derlemesi için `npm run build`.

### Backend (Sprint 7–10)

```bash
cd kampus-etkinlik/backend
npm install
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
                         # MONGODB_URI'ye MongoDB adresini, JWT_SECRET'a uzun rastgele bir değer yaz
npm run seed             # 6 örnek etkinlik
npm run dev              # http://localhost:3000
```

Veri MongoDB'de (Mongoose) durur. Endpoint'ler: `GET /health`, `GET /events` (`?search`, `?category`), `GET /events/upcoming`, `GET /events/:id`, `POST /events`, `PATCH /events/:id`, `DELETE /events/:id`, `POST /auth/register`, `POST /auth/login`, `GET /auth/me`. Tarihler `GG-AA-YYYY`. Etkinlik oluşturmak, güncellemek ve silmek JWT token ister; bir etkinliği yalnızca sahibi değiştirebilir. REST sözleşmesi ve Postman adımları için `kampus-etkinlik/backend/README.md`.

## Route listesi

| Adres | Sayfa |
|---|---|
| `/` | Ana sayfa |
| `/events` | Etkinlik listesi, arama ve kategori filtresi |
| `/events/:id` | Etkinlik detayı |
| `/login` | Giriş |
| `/register` | Kayıt |
| `/forgot-password` | Şifremi unuttum |
| `/admin` | Yönetim: etkinlik tablosu, düzenle, sil |
| `/admin/add` | Yeni etkinlik ekle |
| `/admin/:id/edit` | Etkinlik güncelle |
| `*` | Sayfa bulunamadı |

## Proje yapısı

```
kampus-etkinlik/
├─ sprint1/    HTML iskeleti
├─ sprint2/    CSS ve responsive tasarım
├─ sprint3/    JavaScript ve DOM
├─ frontend/   Vite · TypeScript · React · React Router  ← yayınlanan ürün
└─ backend/    Node · Express · MongoDB/Mongoose · JWT  (Sprint 7–10, localhost:3000)
```

Dosya ayrıntıları için `kampus-etkinlik/frontend/README.md` ve `kampus-etkinlik/backend/README.md`.
