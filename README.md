# SplitEasy — Week 3 (Login & Private Groups)

A multi-user expense splitting app built with the MERN stack (**MongoDB, Express, React, Node.js**), using `bcryptjs` password hashing and `jsonwebtoken` (JWT) authentication. Every user has their own private groups and expenses, and cannot view or modify anyone else's data.

## Features

- **Authentication**: Register, login, and session validation (`GET /api/auth/me`) with hashed passwords (`bcryptjs`) and expiring JWTs (`7d` by default).
- **No leaked secrets**: Passwords are stored hashed (`select: false`) and stripped from all JSON responses.
- **Private groups**: `Person` model is replaced by a `members` list (2–6 unique names) directly inside each `Group` owned by a `User`.
- **Ownership protection**: Every group and expense route verifies `Authorization: Bearer <token>` and filters by `owner: req.user.id`. Missing/invalid tokens return `401`; nonexistent or someone else's group returns `404`.
- **Group expenses**: Add, edit, and delete expenses inside a group (`paidBy` must match a group member), plus automatic balance & simplified settlement calculation.
- **Stretch goals included**:
  - Friendly error messages for wrong email/password and already-registered email.
  - Rename a group and add a member to an existing group (up to 6 members) via `PUT /api/groups/:id`.
- **React frontend**: Login & Register screens, Group list (create, open, delete), Expense view inside a group, Logout button, automatic `Authorization` header, and automatic logout on `401`.

## Project Structure

```
splitease-week3/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js
│       ├── server.js
│       ├── config/db.js
│       ├── middleware/auth.js
│       ├── models/
│       │   ├── User.js
│       │   ├── Group.js
│       │   └── Expense.js
│       └── routes/
│           ├── auth.js
│           └── groups.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── api/client.js
        ├── context/AuthContext.jsx
        ├── utils/balances.js
        ├── components/
        │   ├── Navbar.jsx
        │   ├── BalanceSummary.jsx
        │   ├── ExpenseForm.jsx
        │   └── ExpenseList.jsx
        └── pages/
            ├── AuthPage.jsx
            ├── GroupsPage.jsx
            └── GroupDetailPage.jsx
```

## Getting Started

### 1. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set your own `MONGO_URI` and a strong random `JWT_SECRET`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/splitease_week3
JWT_SECRET=your_long_random_secret_here
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

Start the API server:

```bash
npm run dev
```

### 2. Frontend setup

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` requests to `http://localhost:5000`.

## API Reference

Send the JWT on protected routes as:

```http
Authorization: Bearer <token>
```

| Method & Path | Description | Auth Required |
| --- | --- | --- |
| `POST /api/auth/register` | Create an account (`{ name, email, password }`). Returns `{ token, user }`. | No |
| `POST /api/auth/login` | Log in (`{ email, password }`). Returns `{ token, user }`. | No |
| `GET /api/auth/me` | Return the logged-in user. | Yes |
| `GET /api/groups` | List only the logged-in user's groups. | Yes |
| `POST /api/groups` | Create a group (`{ name, members }` — 2 to 6 unique names). | Yes |
| `GET /api/groups/:id` | Get a single group owned by the user. | Yes |
| `PUT /api/groups/:id` | Stretch: rename group (`{ name }`) or add member (`{ newMember }`). | Yes |
| `DELETE /api/groups/:id` | Delete a group and all its expenses. | Yes |
| `GET /api/groups/:id/expenses` | List expenses in a group. | Yes |
| `POST /api/groups/:id/expenses` | Add an expense (`paidBy` must be a group member). | Yes |
| `PUT /api/groups/:id/expenses/:expenseId` | Edit an expense. | Yes |
| `DELETE /api/groups/:id/expenses/:expenseId` | Delete an expense. | Yes |

### Status Codes

- `401 Unauthorized`: Missing, invalid, or expired token; or wrong email/password on login.
- `400 Bad Request`: Validation error (bad input, invalid member count, `paidBy` not a member).
- `404 Not Found`: Group or expense does not exist, **or belongs to another user**.
- `409 Conflict`: Email is already registered during sign-up.

## Verification Checklist (Two Accounts)

1. Register **Account A** and create a group (e.g., `Goa Trip` with members `Aarav, Priya`). Copy the group ID.
2. Call `GET /api/groups` without a token → confirm you receive `401`.
3. Log in with a wrong password → confirm you receive `401` and a friendly message.
4. Register **Account B** in an incognito window (or via Postman).
5. Confirm Account B's `GET /api/groups` does **not** include Account A's group.
6. With Account B's token, call `GET /api/groups/<accountA_group_id>` and `GET /api/groups/<accountA_group_id>/expenses` → confirm both return `404`.
7. Check the `users` collection in MongoDB → confirm passwords are stored as `$2a$...` / `$2b$...` bcrypt hashes and never appear in API responses.
8. Log out in React and refresh the page → confirm you stay on the login screen.
