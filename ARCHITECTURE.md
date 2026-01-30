# معماری سیستم حسابداری ابری

## 🏛️ معماری کلی

### لایه‌های سیستم

```
┌─────────────────────────────────────────────────────────┐
│                    Presentation Layer                    │
│  React SPA | RTL Support | Glassmorphism UI Components  │
└────────────────────┬────────────────────────────────────┘
                     │ HTTPS/REST API
┌────────────────────▼────────────────────────────────────┐
│                    Application Layer                     │
│  Express.js | Authentication | Authorization | Business  │
│  Logic | Validation | Error Handling                     │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                    Domain Layer                          │
│  Accounting Rules | Ledger Logic | Report Engine        │
│  Error Detection | Financial Calculations                │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                    Data Access Layer                     │
│  Prisma ORM | Database Queries | Multi-Tenant Filter    │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                    Database Layer                        │
│  PostgreSQL | Multi-Tenant Schema | Indexes | Views     │
└─────────────────────────────────────────────────────────┘
```

## 🗄️ معماری دیتابیس

### Multi-Tenant Strategy

استفاده از **Row-Level Security (RLS)** با فیلد `tenant_id` در تمام جداول.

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
- `person_types` - نوع شخص (مشتری، تامین‌کننده، پرسنل)
- `companies` - شرکت‌ها

#### 4. Accounting Ledger
- `chart_of_accounts` - کدینگ حساب‌ها (درختی)
- `account_types` - نوع حساب (دارایی، بدهی، سرمایه، درآمد، هزینه)

#### 5. Journal Entries
- `journal_entries` - اسناد حسابداری
- `journal_entry_lines` - ردیف‌های سند
- `entry_attachments` - پیوست‌های سند
- `entry_logs` - لاگ تغییرات

#### 6. Financial Periods
- `fiscal_periods` - دوره‌های مالی
- `period_status` - وضعیت دوره (باز، بسته موقت، بسته دائم)

#### 7. Payroll
- `employees` - پرسنل
- `payroll_calculations` - محاسبات حقوق
- `payroll_slips` - فیش‌های حقوقی
- `payroll_settlements` - تسویه‌های حقوق

#### 8. Reports & Analytics
- `report_cache` - کش گزارشات
- `dashboard_widgets` - ویجت‌های داشبورد

## 🔄 Flow های اصلی

### 1. ثبت سند حسابداری

```
User Input → Validation → Balance Check → 
Create Entry → Create Lines → Calculate Balances → 
Error Detection → Save → Audit Log
```

### 2. گزارش‌گیری

```
User Request → Period Filter → Tenant Filter → 
Query Database → Calculate Aggregations → 
Format Report → Cache (Optional) → Return
```

### 3. کشف خطا

```
Before Save → Check Balance → Check Account Validity → 
Check Unusual Activity → Generate Warnings → 
User Confirmation → Save or Reject
```

## 🔐 امنیت

### Authentication Flow
```
Login → Validate Credentials → Generate JWT → 
Set Tenant Context → Return Token
```

### Authorization
- Role-Based Access Control (RBAC)
- Permission-based actions
- Tenant isolation (RLS)

### Data Security
- Encryption at rest
- HTTPS only
- SQL Injection prevention (Prisma)
- XSS protection
- CSRF tokens

## 📊 Performance

### Caching Strategy
- Report caching
- Dashboard data caching
- Account balance caching

### Database Optimization
- Indexes on foreign keys
- Indexes on tenant_id
- Indexes on date ranges
- Materialized views for reports

### API Optimization
- Pagination
- Field selection
- Query optimization
- Response compression

## 🚀 Scalability

### Horizontal Scaling
- Stateless API servers
- Load balancer ready
- Database connection pooling
- Redis for session management

### Vertical Scaling
- Database read replicas
- Report generation queue
- Background jobs

## 🔄 Deployment

### Development
- Docker Compose
- Hot reload
- Development database

### Production
- Container orchestration (K8s)
- Database migrations
- Health checks
- Monitoring & Logging
