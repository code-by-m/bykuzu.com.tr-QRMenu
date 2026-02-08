<p align="center">
  <a href="https://www.instagram.com/codebym_" target="_blank">
    <img src="https://img.shields.io/badge/Built%20by-Codebym-00bcd4?style=for-the-badge" alt="Built by Codebym">
  </a>
</p>

 # By Kuzu QR Menu

**Language:**  
[English](#english) | [Türkçe](#türkçe)

---

## English

### Overview

ByKuzu QR Menu is a fully static QR menu and admin panel application developed exclusively for **By Kuzu Restaurant**.  
Visitors can browse the menu via QR code, while restaurant staff manage products, categories, and site configuration through a separate static admin panel.  
The project does not use a traditional backend server; all data and authentication operations are handled client-side via Supabase.

### Features

- Fully static architecture (no backend server)
- QR-based menu experience
- Category and product-based menu structure
- Product detail modal (image, description, tags, serving info, price)
- Separate static admin panel
- Client-side CRUD operations
- Supabase authentication (login / logout)
- Client-side role-based authorization
- Branch-based data handling
- Pageview logging
- LocalStorage caching
- Custom Apache error pages via `.htaccess`

### Architecture

- Frontend-only application
- All logic runs in the browser using Vanilla JavaScript
- Supabase used for database, authentication, and storage
- Authorization enforced at UI level (client-side)

### Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- Supabase (Auth, Database, Storage)
- Bootstrap (CDN)
- Apache (.htaccess)

### Project Folder Structure

```text
root/
├── admin/
│   ├── css/
│   │   └── admin.css
│   ├── js/
│   │   └── admin.js
│   └── index.html
│
├── bykuzu-qrmenu/
│   ├── css/
│   │   └── style.css
│   ├── img/
│   └── js/
│       ├── auth.js
│       ├── crud.js
│       ├── supabase.js
│       └── ui.js
│
├── .htaccess
├── 400.html
├── 401.html
├── 403.html
├── 404.html
├── 503.html
└── index.html
```

### Authorization & Roles

- developer: Full access

- admin: Menu, category, and configuration management

- productmanager: Product management only

### Notes

- Developed specifically for By Kuzu Restaurant

- No backend server is used

- Supabase Row Level Security (RLS) configuration is critical

- Some UI rendering uses innerHTML

- Large datasets may affect initial render performance

### License

This project is licensed under a **Source-Available License (Non-Commercial)**.

Copyright (c) 2026 CodeByM

- The source code is available for viewing, copying, modification, and distribution  
  **for non-commercial purposes only**.
- Commercial use of this software, in whole or in part, is **strictly prohibited**
  without explicit permission.
- Any redistribution must include the original copyright
  and license notice.
- The software is provided **“as is”**, without warranty of any kind.

For commercial licensing, please contact **CodeByM**.

See the `LICENSE` file for full license text.

## Türkçe

### Genel Bakış

ByKuzu QR Menu, By Kuzu Restaurant için özel olarak geliştirilmiş, tamamen statik bir QR menü ve admin paneli uygulamasıdır.
Ziyaretçiler menüyü QR kod üzerinden görüntülerken, işletme tarafı ürün, kategori ve site ayarlarını ayrı bir statik admin paneli üzerinden yönetir.
Projede geleneksel bir backend sunucusu bulunmaz; tüm işlemler tarayıcı tarafında yürütülür.

### Özellikler

- Tamamen statik yapı (backend yok)

- QR menü deneyimi

- Kategori ve ürün bazlı menü yapısı

- Ürün detay penceresi

- Ayrı statik admin paneli

- Client-side CRUD işlemleri

- Supabase ile giriş / çıkış

- Rol bazlı yetkilendirme (client-side)

- Şube (branch) bazlı veri yönetimi

- Sayfa görüntüleme kayıtları

- LocalStorage cache kullanımı

- .htaccess ile özel hata sayfaları

### Mimari

- Uygulama tamamen frontend tabanlıdır

- Tüm iş mantığı tarayıcıda Vanilla JavaScript ile çalışır

- Supabase veritabanı, kimlik doğrulama ve dosya saklama için kullanılır

- Yetkilendirme UI seviyesinde uygulanır

### Yetkilendirme & Roller

- developer: Tüm yetkiler

- admin: Menü, kategori ve ayar yönetimi

- productmanager: Sadece ürün yönetimi

### Notlar

- Proje By Kuzu Restaurant için özel olarak geliştirilmiştir

- Backend sunucusu yoktur

- Supabase RLS ayarları güvenlik açısından kritiktir

- Bazı UI render işlemlerinde innerHTML kullanılır

### Lisans

Bu proje **Source-Available (Ticari Olmayan)** bir lisans ile sunulmaktadır.

Copyright (c) 2026 CodeByM

- Kaynak kod, **ticari olmayan amaçlarla** görüntülenebilir, kopyalanabilir,
  değiştirilebilir ve dağıtılabilir.
- Yazılımın tamamının veya bir kısmının **ticari amaçlarla kullanımı**
  açıkça yasaktır.
- Yeniden dağıtım durumunda telif hakkı ve lisans metni korunmalıdır.
- Yazılım **“olduğu gibi”** sunulur ve herhangi bir garanti içermez.

Ticari kullanım ve lisanslama için **CodeByM** ile iletişime geçilmelidir.

Detaylar için `LICENSE` dosyasına bakınız.

---

<p align="center">
  Designed & Built by <strong><a href="https://www.instagram.com/codebym_" target="_blank">Codebym</a></strong>
</p>
