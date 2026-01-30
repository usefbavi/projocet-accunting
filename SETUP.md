# راهنمای راه‌اندازی پروژه

## پیش‌نیازها

- Node.js >= 18.0.0
- npm >= 9.0.0
- Docker & Docker Compose (برای دیتابیس)

## نصب و راه‌اندازی

### 1. نصب Dependencies

```bash
# نصب dependencies برای root و workspace ها
npm install

# یا به صورت جداگانه:
cd backend && npm install
cd ../frontend && npm install
```

### 2. راه‌اندازی دیتابیس

```bash
# راه‌اندازی PostgreSQL و Redis با Docker
docker-compose up -d

# بررسی وضعیت
docker-compose ps
```

### 3. تنظیم Environment Variables

```bash
# کپی فایل نمونه
cp backend/.env.example backend/.env

# ویرایش فایل .env و تنظیم مقادیر مورد نیاز
```

### 4. راه‌اندازی دیتابیس و Migration

```bash
cd backend

# Generate Prisma Client
npm run generate

# اجرای Migration
npm run migrate:dev

# (اختیاری) مشاهده دیتابیس با Prisma Studio
npm run studio
```

### 5. راه‌اندازی سرورها

#### روش 1: اجرای همزمان (توصیه می‌شود)

```bash
# از root directory
npm run dev
```

این دستور هم Backend (پورت 3001) و هم Frontend (پورت 3000) را همزمان اجرا می‌کند.

#### روش 2: اجرای جداگانه

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### 6. دسترسی به سیستم

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- API Health Check: http://localhost:3001/health

## ساختار پروژه

```
projocet-accunting/
├── backend/              # Backend API (Node.js + Express + TypeScript)
│   ├── src/
│   │   ├── routes/      # API Routes
│   │   ├── middleware/  # Middleware (Auth, Error Handling)
│   │   ├── utils/       # Utilities (Prisma Client)
│   │   └── index.ts     # Entry Point
│   ├── prisma/
│   │   └── schema.prisma # Database Schema
│   └── package.json
│
├── frontend/             # Frontend (React + TypeScript + Vite)
│   ├── src/
│   │   ├── components/  # React Components
│   │   ├── pages/       # Page Components
│   │   ├── store/       # State Management (Zustand)
│   │   ├── utils/       # Utilities
│   │   └── App.tsx      # Main App Component
│   └── package.json
│
├── docker-compose.yml    # Docker Services (PostgreSQL, Redis)
├── package.json          # Root Package (Workspace Manager)
└── README.md
```

## دستورات مفید

### Backend

```bash
cd backend

# Development
npm run dev              # Run with hot reload

# Database
npm run generate         # Generate Prisma Client
npm run migrate:dev      # Create and apply migration
npm run migrate          # Apply migrations (production)
npm run studio           # Open Prisma Studio

# Build
npm run build            # Build TypeScript
npm start                # Run production build
```

### Frontend

```bash
cd frontend

# Development
npm run dev              # Run dev server

# Build
npm run build            # Build for production
npm run preview          # Preview production build
```

## تست سیستم

### 1. ثبت‌نام کاربر جدید

```bash
POST http://localhost:3001/api/auth/register
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "123456",
  "firstName": "علی",
  "lastName": "احمدی",
  "tenantName": "شرکت تست"
}
```

### 2. ورود به سیستم

```bash
POST http://localhost:3001/api/auth/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "123456"
}
```

### 3. استفاده از API

بعد از ورود، توکن JWT را در header قرار دهید:

```bash
Authorization: Bearer <your-token>
```

## مشکلات رایج

### مشکل: دیتابیس متصل نمی‌شود

```bash
# بررسی وضعیت Docker
docker-compose ps

# بررسی لاگ‌ها
docker-compose logs postgres

# راه‌اندازی مجدد
docker-compose restart postgres
```

### مشکل: Port در حال استفاده است

```bash
# تغییر پورت در backend/.env
PORT=3002

# یا تغییر پورت در frontend/vite.config.ts
server: { port: 3001 }
```

### مشکل: Prisma Client پیدا نمی‌شود

```bash
cd backend
npm run generate
```

## نکات مهم

1. **Multi-Tenant**: هر کاربر به یک Tenant متصل است و تمام داده‌ها بر اساس `tenantId` فیلتر می‌شوند.

2. **Authentication**: تمام API های محافظت شده نیاز به JWT Token دارند.

3. **RTL Support**: Frontend به صورت کامل راست‌چین است و از فونت فارسی پشتیبانی می‌کند.

4. **Glassmorphism UI**: طراحی UI بر اساس Glassmorphism است که در `frontend/src/index.css` تعریف شده.

5. **Database Schema**: Schema کامل در `backend/prisma/schema.prisma` تعریف شده و شامل تمام جداول مورد نیاز است.

## مراحل بعدی

پس از راه‌اندازی اولیه، می‌توانید:

1. ماژول‌های مختلف را تکمیل کنید
2. UI Components را توسعه دهید
3. گزارشات را پیاده‌سازی کنید
4. تست‌های واحد و یکپارچه‌سازی اضافه کنید
