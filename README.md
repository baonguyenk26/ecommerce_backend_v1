# 🚀 E-commerce API - Enterprise Authentication System

Production-ready authentication system for 1M+ users with Supabase, Redis, and JWT.

## ✨ Features

- ✅ **Secure Authentication** - JWT with access & refresh tokens
- ✅ **Rate Limiting** - Redis-based rate limiting per endpoint
- ✅ **Email Verification** - Verify email before account activation
- ✅ **Account Security** - Auto-lock after failed login attempts
- ✅ **Device Tracking** - Track user devices, browsers, OS
- ✅ **Bot Detection** - Block automated scripts and crawlers
- ✅ **Audit Logging** - Complete audit trail with Winston
- ✅ **Event-Driven** - Background tasks with Event Emitter
- ✅ **Input Sanitization** - XSS & NoSQL injection protection
- ✅ **Graceful Shutdown** - Proper cleanup on server stop

---

## 📋 Prerequisites

- Node.js >= 18.0.0
- Redis >= 6.0
- Supabase account
- PostgreSQL (via Supabase)

---

## 🔧 Installation

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd ecommerce-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Setup environment variables

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# JWT
JWT_SECRET=your-super-secret-key-min-32-chars
JWT_REFRESH_SECRET=your-refresh-secret-min-32-chars

# Redis
REDIS_URL=redis://localhost:6379
```

### 4. Setup database

Run the SQL schema in Supabase SQL Editor:

```bash
# Copy content from users-table-schema.sql and run in Supabase
```

### 5. Start Redis

```bash
# Docker
docker run -d -p 6379:6379 redis:alpine

# Or install locally
# macOS: brew install redis && brew services start redis
# Ubuntu: sudo apt install redis-server && sudo systemctl start redis
```

### 6. Start the server

```bash
# Development
npm run dev

# Production
npm start
```

Server will start at: `http://localhost:3000`

---

## 📡 API Endpoints

### Authentication

#### 1. Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123!",
  "username": "johndoe",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "0901234567"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Registration successful. Please check your email for verification.",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "username": "johndoe",
      "emailVerified": false,
      "createdAt": "2025-11-09T..."
    },
    "requiresEmailVerification": true
  }
}
```

#### 2. Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123!"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "username": "johndoe",
      "emailVerified": true,
      "lastLoginAt": "2025-11-09T..."
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 3600
  }
}
```

**Note:** Refresh token is set as httpOnly cookie automatically.

#### 3. Refresh Token

```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "optional-if-in-cookie"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "expiresIn": 3600
  }
}
```

#### 4. Logout

```http
POST /api/auth/logout
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "success": true,
  "message": "Logout successful"
}
```

#### 5. Logout All Devices

```http
POST /api/auth/logout-all
Authorization: Bearer <access_token>
```

#### 6. Get Current User

```http
GET /api/auth/me
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "username": "johndoe",
      "firstName": "John",
      "lastName": "Doe",
      "phone": "0901234567",
      "emailVerified": true,
      "status": "active",
      "createdAt": "2025-11-09T...",
      "lastLoginAt": "2025-11-09T..."
    }
  }
}
```

#### 7. Verify Email

```http
POST /api/auth/verify-email
Content-Type: application/json

{
  "token": "email-verification-token-from-email"
}
```

---

## 🔒 Security Features

### Rate Limiting

| Endpoint             | Limit        | Window |
| -------------------- | ------------ | ------ |
| `/api/auth/register` | 3 requests   | 15 min |
| `/api/auth/login`    | 5 requests   | 15 min |
| `/api/auth/refresh`  | 20 requests  | 15 min |
| `/api/auth/logout`   | 10 requests  | 15 min |
| `/api/*` (general)   | 100 requests | 15 min |

### Password Requirements

- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number
- At least 1 special character (@$!%\*?&)

### Account Locking

- Account locks after 5 failed login attempts
- Lock duration: 30 minutes
- Auto-unlock after duration expires

### Bot Detection

Blocks requests from:

- Python scripts (python-requests, httpx)
- cURL/wget
- Postman/Insomnia (in production)
- Crawlers/Scrapers

---

## 📊 Logging

Logs are stored in `logs/` directory:

- `app-YYYY-MM-DD.log` - All application logs
- `error-YYYY-MM-DD.log` - Error logs only
- `audit-YYYY-MM-DD.log` - User actions (login, register, etc.)
- `security-YYYY-MM-DD.log` - Security events
- `exceptions.log` - Uncaught exceptions
- `rejections.log` - Unhandled promise rejections

---

## 🧪 Testing

### Using cURL

**Register:**

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#",
    "username": "testuser"
  }'
```

**Login:**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!@#"
  }' \
  -c cookies.txt
```

**Get Current User:**

```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <your_access_token>"
```

---

## 🏗️ Architecture

```
src/
├── modules/              # Feature modules
│   └── auth/            # Authentication module
│       ├── auth.routes.js
│       ├── auth.controller.js
│       ├── auth.service.js
│       ├── auth.validation.js
│       └── auth.events.js
├── core/                # Core configurations
│   ├── config/          # App configs
│   │   ├── env.js
│   │   ├── supabase.js
│   │   ├── redis.js
│   │   └── logger.js
│   └── middleware/      # Global middleware
│       ├── validate.middleware.js
│       ├── rate-limit.middleware.js
│       ├── sanitize.middleware.js
│       ├── auth.middleware.js
│       ├── async-handler.js
│       └── error-handler.js
├── utils/               # Utilities
│   ├── app.error.js
│   ├── jwt.util.js
│   └── device-parser.util.js
└── server.js           # App entry point
```

---

## 🎯 Best Practices

### 1. Always use HTTPS in production

```javascript
// In production
app.use(helmet());
res.cookie("refreshToken", token, {
  secure: true, // Only HTTPS
  httpOnly: true,
  sameSite: "strict",
});
```

### 2. Rotate JWT secrets regularly

```bash
# Generate new secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Monitor Redis memory

```bash
redis-cli info memory
```

### 4. Backup database regularly

Use Supabase's automatic backups or setup custom backup schedule.

### 5. Monitor logs

```bash
# Watch error logs
tail -f logs/error-*.log

# Watch security logs
tail -f logs/security-*.log
```

---

## 🚀 Production Deployment

### 1. Set environment to production

```env
NODE_ENV=production
```

### 2. Use PM2 for process management

```bash
npm install -g pm2

# Start
pm2 start src/server.js --name ecommerce-api

# Monitor
pm2 monit

# Logs
pm2 logs
```

### 3. Setup reverse proxy (Nginx)

```nginx
server {
  listen 80;
  server_name api.yourdomain.com;

  location / {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

### 4. Setup SSL with Let's Encrypt

```bash
sudo certbot --nginx -d api.yourdomain.com
```

---

## 📈 Performance Tips

1. **Redis Clustering** - For 1M+ users, use Redis Cluster
2. **Database Indexing** - Already optimized in schema
3. **Connection Pooling** - Supabase handles this
4. **Caching** - Cache frequent queries in Redis
5. **Load Balancing** - Use multiple server instances

---

## 🐛 Troubleshooting

### Issue: "Redis connection failed"

```bash
# Check if Redis is running
redis-cli ping
# Should return: PONG

# Start Redis
# Docker: docker start <redis-container>
# macOS: brew services start redis
# Linux: sudo systemctl start redis
```

### Issue: "JWT token invalid"

- Check if JWT_SECRET matches in .env
- Check token expiry time
- Verify Authorization header format: `Bearer <token>`

### Issue: "Too many requests"

- Wait for rate limit window to reset (15 minutes)
- Or increase rate limit in `rate-limit.middleware.js`

---

## 📄 License

MIT

---

## 👨‍💻 Author

Your Name - [your-email@example.com](mailto:your-email@example.com)
