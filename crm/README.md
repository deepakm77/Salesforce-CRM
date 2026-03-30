# SalesForge CRM — Sales Lead Management System

A full-stack CRM application for managing sales leads, tracking interactions, and monitoring conversion pipelines.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router, Zustand, Chart.js, date-fns |
| Backend | Node.js, Express.js |
| Database | PostgreSQL via Prisma ORM |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| File Upload | Multer |
| CSV/Excel | csv-parser, SheetJS (xlsx) |

---

## Features

### Lead Management
- Lead capture form with auto-calculated lead score (0–100)
- Bulk import via CSV or Excel with duplicate detection
- Kanban board with native HTML5 drag-and-drop across 7 stages
- List view with advanced filters (status, source, search, sort)
- Lead detail page with interaction timeline, meetings, documents, notes, status history

### Interaction Tracking
- Log calls, emails, meetings, notes, tasks
- Meeting scheduler with auto-generated meeting links (Zoom/Google Meet)
- Document attachments per lead
- Activity log with full audit trail

### Pipeline & Analytics
- Funnel visualization with stage-wise lead count and deal value
- Conversion rate calculations between stages
- Average time per stage
- Lead source performance (win rate, revenue by source)
- Team leaderboard with individual performance metrics
- Win/Loss analysis with configurable loss reasons
- Export leads to Excel

### User Management
- Role-based access: Admin, Manager, Sales Rep
- Sales Reps see only their assigned leads
- Admin can create/edit/deactivate users
- Activity tracking per user

---

## Setup Instructions

### Prerequisites
- Node.js v18+
- PostgreSQL 14+
- npm or yarn

### 1. Clone the repository

```bash
git clone https://github.com/your-username/salesforge-crm.git
cd salesforge-crm
```

### 2. Backend Setup

```bash
cd backend
npm install

# Copy environment variables
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL="postgresql://YOUR_USER:YOUR_PASSWORD@localhost:5432/crm_db"
JWT_SECRET="your-super-secret-key-change-this"
JWT_EXPIRES_IN="7d"
PORT=5000
NODE_ENV=development
FRONTEND_URL="http://localhost:3000"
```

Create the database:
```bash
# In PostgreSQL
createdb crm_db
```

Run migrations and seed:
```bash
npx prisma migrate dev --name init
node src/utils/seed.js
```

Create upload directories:
```bash
mkdir -p uploads/imports uploads/documents
```

Start the backend:
```bash
npm run dev
# Server runs on http://localhost:5000
```

### 3. Frontend Setup

```bash
cd ../frontend
npm install

cp .env.example .env
# REACT_APP_API_URL=http://localhost:5000/api

npm start
# App runs on http://localhost:3000
```

---

## Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@crm.com | admin123 |
| Manager | manager@crm.com | rep123 |
| Sales Rep | sarah@crm.com | rep123 |

---

## API Reference

Base URL: `http://localhost:5000/api`

All protected routes require: `Authorization: Bearer <token>`

### Authentication
| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/login | Login and receive JWT |
| POST | /auth/register | Register new user |
| GET | /auth/me | Get current user profile |
| PUT | /auth/me | Update profile / change password |

### Leads
| Method | Endpoint | Description |
|---|---|---|
| GET | /leads | List leads (paginated, filterable) |
| GET | /leads/kanban | Leads grouped by status |
| GET | /leads/:id | Lead detail with all relations |
| POST | /leads | Create lead (with duplicate detection) |
| PUT | /leads/:id | Update lead |
| PATCH | /leads/:id/status | Update status only |
| DELETE | /leads/:id | Delete lead (Admin/Manager) |
| POST | /leads/import | Bulk import CSV/Excel |

**Query params for GET /leads:**
- `page`, `limit` — pagination
- `status` — filter by status (NEW, CONTACTED, etc.)
- `source` — filter by source
- `search` — search name, email, company
- `sortBy`, `sortOrder` — sorting
- `minScore`, `maxScore` — score range filter

### Interactions
| Method | Endpoint | Description |
|---|---|---|
| GET | /interactions | List interactions (optionally ?leadId=) |
| POST | /interactions | Log new interaction |
| PUT | /interactions/:id | Update interaction |
| DELETE | /interactions/:id | Delete interaction |

### Meetings
| Method | Endpoint | Description |
|---|---|---|
| GET | /meetings | List meetings (?upcoming=true) |
| POST | /meetings | Schedule meeting |
| PUT | /meetings/:id | Update meeting |
| DELETE | /meetings/:id | Cancel meeting |

### Analytics
| Method | Endpoint | Description |
|---|---|---|
| GET | /analytics/summary | Dashboard summary stats |
| GET | /analytics/pipeline | Funnel data with conversion rates |
| GET | /analytics/source-performance | Win rate by lead source |
| GET | /analytics/team-performance | Per-user stats (Manager/Admin) |
| GET | /analytics/win-loss | Win/loss breakdown and reasons |
| GET | /analytics/export?type=leads | Export to Excel file |

### Users
| Method | Endpoint | Description |
|---|---|---|
| GET | /users | List active users |
| POST | /users | Create user (Admin only) |
| PUT | /users/:id | Update user (Admin only) |
| DELETE | /users/:id | Deactivate user (Admin only) |
| GET | /users/activity-log | Activity audit log |

### Documents
| Method | Endpoint | Description |
|---|---|---|
| POST | /uploads/leads/:leadId/documents | Upload document |
| DELETE | /uploads/documents/:id | Delete document |

---

## Lead Score Algorithm

The lead score (0–100) is auto-calculated based on:

| Factor | Max Points | Details |
|---|---|---|
| Profile completeness | 30 | Name, email, phone, company, industry |
| Lead source | 25 | Referral=25, Trade Show=20, Website=15... |
| Deal value | 25 | >$100k=25, >$50k=20, >$10k=15... |
| Industry | 20 | Tech/Finance/Healthcare=20, Retail/Education=12... |

---

## Duplicate Detection

When creating a lead, the system checks for duplicates using:
- **Exact email match** → HIGH confidence
- **Same phone number** → HIGH confidence
- **Same name + company** → MEDIUM confidence

If duplicates are found, the API returns HTTP 409 with the duplicate records. The frontend shows a warning and allows the user to save anyway (`forceSave: true`).

---

## CSV Import Format

Required columns: `name`, `email`

Optional: `phone`, `company`, `source`, `industry`, `deal_value`

See `sample_leads_import.csv` for an example. The importer:
- Skips rows missing name or email (logs as failed)
- Skips duplicate records (logs count)
- Auto-calculates lead score for each row

---

## Project Structure

```
salesforge-crm/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # Database schema
│   ├── src/
│   │   ├── config/database.js     # Prisma client
│   │   ├── controllers/           # Business logic
│   │   │   ├── authController.js
│   │   │   ├── leadController.js
│   │   │   ├── interactionController.js
│   │   │   ├── analyticsController.js
│   │   │   └── userController.js
│   │   ├── middleware/
│   │   │   ├── auth.js            # JWT authenticate + authorize
│   │   │   ├── errorHandler.js    # Global error handling
│   │   │   └── rateLimiter.js
│   │   ├── routes/                # Express routers
│   │   ├── utils/
│   │   │   ├── leadScore.js       # Score calculation
│   │   │   ├── duplicateDetection.js
│   │   │   └── seed.js
│   │   └── index.js               # Server entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/Layout.js   # Sidebar + topbar
│   │   │   └── leads/LeadModal.js
│   │   ├── pages/
│   │   │   ├── LoginPage.js
│   │   │   ├── DashboardPage.js
│   │   │   ├── LeadsPage.js
│   │   │   ├── LeadDetailPage.js
│   │   │   ├── KanbanPage.js
│   │   │   ├── PipelinePage.js
│   │   │   ├── AnalyticsPage.js
│   │   │   ├── MeetingsPage.js
│   │   │   └── UsersPage.js
│   │   ├── store/authStore.js     # Zustand auth state
│   │   ├── utils/api.js           # Axios client + all API calls
│   │   ├── App.js                 # Router + protected routes
│   │   ├── index.css              # Global design system
│   │   └── index.js
│   └── package.json
├── ER_DIAGRAM.mermaid
├── salesforge-crm.postman_collection.json
├── sample_leads_import.csv
└── README.md
```

---

## Security

- Passwords hashed with bcrypt (12 rounds)
- JWT tokens expire in 7 days
- Rate limiting on all API routes (200 req/15min) and auth routes (10 req/15min)
- Helmet.js for HTTP security headers
- CORS restricted to frontend URL
- Role-based access control on sensitive routes
- Sales Reps can only view/edit their own leads

---

## Error Handling

All API errors return:
```json
{
  "success": false,
  "message": "Human-readable error message",
  "field": "optional: which field caused the issue"
}
```

HTTP status codes used: 200, 201, 400, 401, 403, 404, 409, 500
