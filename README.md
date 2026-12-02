# GFit — Full-Stack Fitness Application

A production-ready, AI-powered fitness platform built with Next.js, Express.js, PostgreSQL (Prisma ORM), and OpenAI.

---

## 🏗️ Project Structure

```
GFit/
├── backend/                   ← Express.js Backend API
│   ├── server.js              ← Entry point
│   ├── src/
│   │   ├── controllers/       ← Route handlers
│   │   ├── middleware/        ← JWT & validation middleware
│   │   ├── routes/            ← API routes
│   │   └── lib/               ← Prisma database client
│   ├── prisma/                ← Prisma Schema & Seeder
│   ├── package.json
│   └── .env
├── frontend/                  ← Next.js App
│   ├── app/                   ← App router pages
│   ├── components/            ← UI components
│   ├── context/               ← Auth context
│   ├── lib/                   ← API client
│   ├── package.json
│   └── .env.local
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- PostgreSQL (local or Docker)
- npm

### 1. Install Dependencies

```bash
# Backend dependencies
cd backend && npm install && cd ..

# Frontend dependencies
cd frontend && npm install && cd ..
```

### 2. Environment Setup

**Backend** — Copy `backend/.env.example` to `backend/.env`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/gfit?schema=public
JWT_SECRET=your_strong_random_secret_32chars
JWT_REFRESH_SECRET=another_strong_random_secret
OPENAI_API_KEY=sk-...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PREMIUM_PRICE_ID=price_...
CLIENT_URL=http://localhost:3000
PORT=5000
```

**Frontend** — Copy `frontend/.env.local.example` to `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### 3. Seed the Database

```bash
cd backend && npx prisma db push && npm run seed
```

### 4. Start the App

```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- API Health: http://localhost:5000/api/health

---

## 🔑 API Overview

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Create account |
| POST | `/api/auth/login` | — | Login |
| POST | `/api/auth/refresh` | — | Refresh JWT |
| POST | `/api/auth/logout` | ✓ | Logout |
| GET | `/api/users/profile` | ✓ | Get profile |
| PUT | `/api/users/profile` | ✓ | Update name/avatar |
| PUT | `/api/users/fitness-profile` | ✓ | Update fitness data |
| GET | `/api/users/stats` | ✓ | Dashboard stats |
| GET | `/api/workouts` | ✓ | List workouts |
| GET | `/api/workouts/plan` | ✓ | Personalized plan |
| POST | `/api/workouts` | ✓ | Create custom workout |
| PUT | `/api/workouts/:id` | ✓ | Edit custom workout |
| DELETE | `/api/workouts/:id` | ✓ | Delete custom workout |
| POST | `/api/logs/workout` | ✓ | Log workout |
| GET | `/api/logs/workout` | ✓ | Workout history |
| POST | `/api/logs/weight` | ✓ | Log weight |
| GET | `/api/logs/weight` | ✓ | Weight history |
| GET | `/api/logs/analytics` | ✓ | Charts data |
| POST | `/api/chat` | ✓ | AI chat |
| POST | `/api/stripe/checkout` | ✓ | Create Stripe session |
| GET | `/api/stripe/status` | ✓ | Subscription status |
| POST | `/api/stripe/webhook` | — | Stripe webhook |

---

## 💳 Stripe Setup

1. Create a product in your [Stripe Dashboard](https://dashboard.stripe.com)
2. Set price to $9.99/month recurring
3. Copy the `Price ID` → `STRIPE_PREMIUM_PRICE_ID`
4. For local webhook testing: `stripe listen --forward-to localhost:5000/api/stripe/webhook`

---

## 🤖 OpenAI Setup

1. Get your API key from [platform.openai.com](https://platform.openai.com)
2. Add to backend `.env` as `OPENAI_API_KEY`
3. Free users get `gpt-4o-mini`, Premium users get `gpt-4o`
4. **The app works without an API key** — a placeholder response is shown instead

---

## 🐳 Docker (optional)

```yaml
# Coming soon — docker-compose.yml
```

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, Tailwind CSS, Recharts, Framer Motion |
| Backend | Express.js, Node.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (access + refresh) + bcrypt |
| AI | OpenAI (gpt-4o / gpt-4o-mini) |
| Payments | Stripe Checkout + Webhooks |
| State | React Context + Axios |

---

## 🔐 Security

- Passwords hashed with bcrypt (salt rounds: 12)
- JWT access tokens expire in 15 minutes
- Refresh tokens expire in 7 days (rotated on use)
- Rate limiting on all API routes (100 req/15min)
- Helmet.js security headers
- Input validation on all routes (express-validator)
- CORS restricted to frontend origin

---

## 📝 License

MIT
