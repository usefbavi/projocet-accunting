# سامانه جامع حسابداری ابری (Cloud Accounting SaaS)

## 🎯 درباره پروژه

یک نرم‌افزار حسابداری خدماتی تحت وب (SaaS) که برای کاربر نهایی بسیار ساده و در لایه فنی کاملاً حرفه‌ای و استاندارد طراحی شده است.

### ویژگی‌های کلیدی

- ✅ **کاملاً آنلاین**: استفاده ۱۰۰٪ از طریق مرورگر بدون نیاز به نصب
- ✅ **Multi-Tenant**: هر شرکت دیتای مستقل
- ✅ **RTL Support**: راست‌چین و مناسب زبان فارسی
- ✅ **Glassmorphism UI**: طراحی مدرن و جذاب
- ✅ **Responsive**: سازگار با دسکتاپ، موبایل و تبلت
- ✅ **Secure**: امنیت بالا با RBAC و رمزنگاری

## 🏗️ معماری

```
┌─────────────────────────────────────────┐
│         Frontend (React + RTL)          │
│     Glassmorphism UI + Responsive       │
└──────────────┬──────────────────────────┘
               │ REST API
┌──────────────▼──────────────────────────┐
│      Backend API (Node.js/Express)      │
│    Authentication | Business Logic      │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│    Database (PostgreSQL)                │
│    Multi-Tenant + Accounting Schema     │
└─────────────────────────────────────────┘
```

## 📚 ماژول‌ها

### 1. اطلاعات پایه
- تعریف اشخاص (حقیقی/حقوقی)
- مشتریان، تامین‌کنندگان، پرسنل
- گردش حساب اشخاص

### 2. سیستم کدینگ حسابداری
- ساختار درختی: کل → معین → تفضیل ۱ → تفضیل ۲
- تفضیل شناور
- کنترل فعال/غیرفعال

### 3. ثبت اسناد حسابداری
- ثبت دوطرفه (Debit/Credit)
- کنترل تراز لحظه‌ای
- پیوست اسناد
- لاگ تغییرات

### 4. گزارشات و دفاتر
- دفتر روزانه
- مرور حساب (کل، معین، تفضیلی)
- تراز آزمایشی (۴، ۶، ۸ ستونی)
- صورت سود و زیان
- ترازنامه

### 5. کشف خطاهای مالی
- تشخیص عدم تراز
- ثبت اشتباه تفضیل
- گردش غیرعادی
- هشدار هوشمند

### 6. حقوق و دستمزد
- تعریف پرسنل
- محاسبه حقوق (ساعتی/ماهانه)
- فیش حقوقی
- تسویه حقوق

### 7. مدیریت دوره‌های مالی
- ایجاد دوره مالی
- بستن موقت/دائم
- سند افتتاحیه/اختتامیه

### 8. داشبورد مدیریتی
- مانده بانک و صندوق
- درآمد و هزینه
- نمودار Cash Flow
- روند ماهانه

## 🛠️ تکنولوژی‌ها

### Frontend
- React 18+
- TypeScript
- Tailwind CSS (Glassmorphism)
- React Router
- RTL Support (rtlcss)
- Chart.js / Recharts

### Backend
- Node.js + Express
- TypeScript
- PostgreSQL
- Prisma ORM
- JWT Authentication
- Multi-Tenant Architecture

### DevOps
- Docker & Docker Compose
- CI/CD Ready
- Cloud Deployment Ready

## 📦 نصب و راه‌اندازی

```bash
# Clone repository
git clone <repository-url>
cd projocet-accunting

# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with your configuration

# Start database (Docker)
docker-compose up -d postgres

# Run migrations
npm run migrate

# Start development server
npm run dev
```

## 🎨 UI/UX Design Principles

### Glassmorphism Style
- Blur effects
- Transparency
- Subtle shadows
- Modern cards

### Financial Reports
- High contrast
- Readability priority
- Semi-flat design
- Accurate number display

### User Experience
- Wizard-based flows
- Smart forms
- Drag & Drop
- No complex menus

## 🔐 امنیت

- Role-Based Access Control (RBAC)
- JWT Authentication
- Data Encryption
- Audit Logs
- Cloud Backup

## 📝 اصل طلایی

> **کاربر حسابدار نباشد، اما سیستم باید حسابدار حرفه‌ای باشد.**

## 📄 لایسنس

MIT License
