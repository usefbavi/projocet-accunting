# ساختار پروژه و معماری

## 📋 خلاصه معماری

این پروژه یک سامانه حسابداری ابری (SaaS) است که با معماری Multi-Tenant طراحی شده است.

## 🏗️ معماری کلی

```
┌─────────────────────────────────────────────────────────┐
│              Frontend (React + TypeScript)              │
│         Glassmorphism UI | RTL | Responsive             │
│                    Port: 3000                           │
└────────────────────┬────────────────────────────────────┘
                     │ REST API (HTTPS)
┌────────────────────▼────────────────────────────────────┐
│           Backend API (Express + TypeScript)             │
│    Authentication | Authorization | Business Logic      │
│                    Port: 3001                           │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│         Database (PostgreSQL)                          │
│    Multi-Tenant Schema | Row-Level Security            │
│                    Port: 5432                          │
└─────────────────────────────────────────────────────────┘
```

## 📁 ساختار فایل‌ها

### Backend (`/backend`)

```
backend/
├── src/
│   ├── index.ts                 # Entry point - Express server
│   ├── middleware/
│   │   ├── auth.ts              # JWT Authentication middleware
│   │   ├── tenant.ts            # Multi-tenant context middleware
│   │   └── errorHandler.ts      # Global error handler
│   ├── routes/
│   │   ├── auth.ts              # Authentication (login/register)
│   │   ├── persons.ts           # اشخاص (CRUD)
│   │   ├── companies.ts         # شرکت‌ها (CRUD)
│   │   ├── accounts.ts          # کدینگ حساب (Tree structure)
│   │   ├── journal.ts           # اسناد حسابداری
│   │   ├── reports.ts           # گزارشات مالی
│   │   ├── payroll.ts           # حقوق و دستمزد (Placeholder)
│   │   ├── periods.ts           # دوره‌های مالی (Placeholder)
│   │   └── dashboard.ts         # داده‌های داشبورد
│   └── utils/
│       └── prisma.ts            # Prisma Client singleton
├── prisma/
│   └── schema.prisma            # Database schema (Prisma)
├── package.json
├── tsconfig.json
└── .env.example
```

### Frontend (`/frontend`)

```
frontend/
├── src/
│   ├── main.tsx                 # Entry point
│   ├── App.tsx                  # Main app component + routing
│   ├── index.css                # Global styles + Glassmorphism
│   ├── components/
│   │   └── Layout.tsx           # Main layout (Sidebar + Header)
│   ├── pages/
│   │   ├── Login.tsx            # صفحه ورود/ثبت‌نام
│   │   ├── Dashboard.tsx        # داشبورد (با نمودار)
│   │   ├── Persons.tsx           # اشخاص (Placeholder)
│   │   ├── Companies.tsx        # شرکت‌ها (Placeholder)
│   │   ├── Accounts.tsx         # کدینگ حساب (Placeholder)
│   │   ├── JournalEntries.tsx   # اسناد حسابداری (Placeholder)
│   │   └── Reports.tsx          # گزارشات (Placeholder)
│   ├── store/
│   │   └── authStore.ts         # Zustand store برای Authentication
│   └── utils/
│       └── api.ts               # Axios instance + interceptors
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
└── index.html
```

## 🗄️ ساختار دیتابیس

### جداول اصلی

#### 1. Authentication & Authorization
- `users` - کاربران سیستم
- `roles` - نقش‌ها
- `permissions` - دسترسی‌ها
- `user_roles` - ارتباط کاربر-نقش
- `role_permissions` - ارتباط نقش-دسترسی

#### 2. Tenant Management
- `tenants` - شرکت‌ها/سازمان‌ها
- `tenant_settings` - تنظیمات هر شرکت

#### 3. Base Information
- `persons` - اشخاص (حقیقی/حقوقی)
- `companies` - شرکت‌ها

#### 4. Accounting Ledger
- `chart_of_accounts` - کدینگ حساب‌ها (درختی)
  - سطح 1: حساب کل
  - سطح 2: حساب معین
  - سطح 3: تفضیل سطح 1
  - سطح 4: تفضیل سطح 2
- `sub_accounts` - تفضیل شناور (قابل اتصال به چند معین)

#### 5. Journal Entries
- `journal_entries` - اسناد حسابداری
- `journal_entry_lines` - ردیف‌های سند
- `entry_attachments` - پیوست‌های سند
- `entry_logs` - لاگ تغییرات

#### 6. Financial Periods
- `fiscal_periods` - دوره‌های مالی

#### 7. Payroll
- `employees` - پرسنل
- `payroll_slips` - فیش‌های حقوقی
- `payroll_settlements` - تسویه‌های حقوق

#### 8. Audit & Security
- `audit_logs` - لاگ امنیتی

## 🔐 امنیت

### Authentication Flow

```
1. User Login → POST /api/auth/login
2. Server validates credentials
3. Generate JWT token (includes userId, tenantId)
4. Return token to client
5. Client stores token in localStorage
6. Client sends token in Authorization header for all requests
```

### Authorization

- **Role-Based Access Control (RBAC)**
- هر کاربر می‌تواند چندین نقش داشته باشد
- هر نقش دارای دسترسی‌های خاص است
- دسترسی‌ها بر اساس Resource + Action تعریف می‌شوند

### Multi-Tenant Isolation

- تمام جداول دارای فیلد `tenant_id` هستند
- Middleware `tenantMiddleware` به صورت خودکار `tenantId` را از JWT استخراج می‌کند
- تمام Query ها به صورت خودکار بر اساس `tenantId` فیلتر می‌شوند

## 🎨 UI/UX Design

### Glassmorphism Style

- استفاده از `backdrop-blur` برای افکت شیشه‌ای
- شفافیت و Border های ظریف
- Shadow های ملایم
- تعریف شده در `frontend/src/index.css`

### کلاس‌های CSS سفارشی

- `.glass-card` - کارت شیشه‌ای پایه
- `.glass-card-hover` - کارت با افکت hover
- `.glass-input` - Input شیشه‌ای
- `.glass-button` - دکمه شیشه‌ای
- `.glass-button-primary` - دکمه اصلی
- `.report-card` - کارت گزارش (High Contrast)
- `.financial-table` - جدول مالی

### RTL Support

- HTML با `dir="rtl"` و `lang="fa"`
- استفاده از `postcss-rtlcss` برای تبدیل خودکار CSS
- فونت فارسی (Vazir) در CSS

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - ثبت‌نام
- `POST /api/auth/login` - ورود

### Persons
- `GET /api/persons` - لیست اشخاص
- `GET /api/persons/:id` - جزئیات شخص
- `POST /api/persons` - ایجاد شخص
- `PUT /api/persons/:id` - ویرایش شخص
- `DELETE /api/persons/:id` - حذف شخص

### Companies
- `GET /api/companies` - لیست شرکت‌ها
- `GET /api/companies/:id` - جزئیات شرکت
- `POST /api/companies` - ایجاد شرکت
- `PUT /api/companies/:id` - ویرایش شرکت
- `DELETE /api/companies/:id` - حذف شرکت

### Accounts
- `GET /api/accounts/tree` - ساختار درختی حساب‌ها
- `GET /api/accounts` - لیست حساب‌ها
- `GET /api/accounts/:id` - جزئیات حساب
- `POST /api/accounts` - ایجاد حساب
- `PUT /api/accounts/:id` - ویرایش حساب
- `DELETE /api/accounts/:id` - حذف حساب

### Journal Entries
- `GET /api/journal` - لیست اسناد
- `GET /api/journal/:id` - جزئیات سند
- `POST /api/journal` - ایجاد سند
- `PUT /api/journal/:id` - ویرایش سند
- `POST /api/journal/:id/approve` - تایید سند
- `POST /api/journal/:id/post` - ثبت سند

### Reports
- `GET /api/reports/journal` - دفتر روزانه
- `GET /api/reports/account/:accountId` - مرور حساب
- `GET /api/reports/trial-balance` - تراز آزمایشی
- `GET /api/reports/income-statement` - صورت سود و زیان
- `GET /api/reports/balance-sheet` - ترازنامه

### Dashboard
- `GET /api/dashboard` - داده‌های داشبورد

## 🔄 Flow های اصلی

### ثبت سند حسابداری

```
1. User creates journal entry form
2. Add lines (account, debit, credit)
3. Client validates balance (debit = credit)
4. POST /api/journal
5. Server validates:
   - Entry number uniqueness
   - Account validity
   - Account is not header
   - Account is active
   - Balance check
6. Create entry + lines
7. Create audit log
8. Return created entry
```

### گزارش‌گیری

```
1. User selects report type + date range
2. GET /api/reports/{report-type}
3. Server queries database with tenant filter
4. Calculate aggregations
5. Format response
6. Return to client
7. Client displays report (High contrast UI)
```

## 🚀 مراحل توسعه بعدی

### اولویت 1: تکمیل ماژول‌های پایه
- [ ] UI کامل برای اشخاص
- [ ] UI کامل برای شرکت‌ها
- [ ] UI کامل برای کدینگ حساب (Tree view)
- [ ] UI کامل برای ثبت اسناد

### اولویت 2: گزارشات
- [ ] UI دفتر روزانه
- [ ] UI مرور حساب
- [ ] UI تراز آزمایشی (4/6/8 ستونی)
- [ ] UI صورت سود و زیان
- [ ] UI ترازنامه

### اولویت 3: ویژگی‌های پیشرفته
- [ ] کشف خطاهای مالی
- [ ] ماژول حقوق و دستمزد
- [ ] مدیریت دوره‌های مالی
- [ ] سیستم تایید و رد اسناد

### اولویت 4: بهینه‌سازی
- [ ] Caching برای گزارشات
- [ ] Pagination بهبود یافته
- [ ] Search و Filter پیشرفته
- [ ] Export به Excel/PDF
