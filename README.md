# 🔐 Secure Money Management System with WSO2 Identity Server

A production-ready implementation demonstrating **OAuth 2.0 + OpenID Connect authentication** using **WSO2 Identity Server**, featuring a secure SPA frontend, Node.js backend, and SQLite database.

## 📋 Project Structure

```
Money management/
├── frontend/                 # Single Page Application
│   ├── index.html           # Main HTML interface
│   ├── config.js            # OAuth2 configuration
│   ├── auth.js              # Authentication manager
│   ├── app.js               # Application logic
│   └── styles.css           # Modern UI styling
├── backend/                 # Node.js Express API Server
│   ├── server.js            # Main server entry point
│   ├── package.json         # Dependencies
│   ├── .env.example         # Environment configuration template
│   ├── routes/
│   │   ├── auth.js          # OAuth2 token exchange & user info
│   │   └── transactions.js  # Transaction CRUD operations
│   └── database/
│       └── db.js            # SQLite database initialization
└── README.md                # This file

```

## 🎯 Key Features

✅ **OAuth 2.0 Authorization Code Flow** - Industry-standard authentication  
✅ **OpenID Connect (OIDC)** - User identity and profile information  
✅ **Secure Token Handling** - Backend-based token exchange  
✅ **User Isolation** - Each user's data is protected and isolated  
✅ **Full CRUD Operations** - Create, read, update, delete transactions  
✅ **Modern Responsive UI** - Beautiful, intuitive dashboard  
✅ **SQLite Database** - Persistent transaction storage  
✅ **JWT Token Validation** - Secure API access  

## 🔧 Prerequisites

- **Node.js** v14+ and npm
- **WSO2 Identity Server** v5.10+ (running locally or accessible)
- **Python** (recommended) or any HTTP server for serving frontend
- **Git** (optional)

## 🚀 Quick Start

### 1. Setup WSO2 Identity Server

#### Option A: Docker (Recommended)

```bash
# Pull WSO2 Identity Server image
docker pull wso2/wso2is:5.11.0

# Run WSO2 IS
docker run -d \
  --name wso2-is \
  -p 9443:9443 \
  -p 9763:9763 \
  wso2/wso2is:5.11.0
```

#### Option B: Manual Setup

1. Download WSO2 IS from https://wso2.com/identity-server/
2. Extract and run: `./bin/wso2server.sh` (Linux/Mac) or `bin\wso2server.bat` (Windows)
3. Access admin console at https://localhost:9443/carbon

#### Configure Service Provider

1. Go to https://localhost:9443/carbon
2. Login: admin / admin
3. Create Service Provider (SP):
   - Main → Service Providers → Add
   - Name: `MoneyManager`
   - Click: Register
4. Configure OAuth/OIDC:
   - Expand: OAuth/OpenID Connect Configuration
   - Callback URL: `http://localhost:5500`
   - Scope: `openid profile email`
   - Click: Update
5. Note the Client ID and Client Secret (already provided in project)

### 2. Setup Backend

```bash
# Navigate to backend directory
cd backend

# Copy environment file
cp .env.example .env

# Update .env with your WSO2 configuration (already pre-filled)

# Install dependencies
npm install

# Start the server
npm start
# Server runs on http://localhost:3000
```

### 3. Setup Frontend

```bash
# Navigate to frontend directory
cd frontend

# Option A: Using Python (Python 3.x)
python -m http.server 5500

# Option B: Using npm http-server
npx http-server -p 5500

# Frontend accessible at http://localhost:5500
```

## 📱 Usage

1. **Navigate to Frontend**: Open browser and go to `http://localhost:5500`
2. **Login**: Click "Login with Identity Server"
3. **Authenticate**: Provide WSO2 credentials (admin/admin for testing)
4. **Use Dashboard**:
   - Add transactions (income/expense)
   - View balance summary
   - Browse transaction history
   - Manage categories
5. **Logout**: Click logout button to end session

## 🔐 Authentication Flow

```
┌─────────────┐         ┌──────────────────┐       ┌──────────────┐
│   Frontend  │         │  WSO2 Identity   │       │   Backend    │
│     SPA     │         │     Server       │       │   Express    │
└─────────────┘         └──────────────────┘       └──────────────┘
      │                        │                          │
      ├─ Login ────────────────>                          │
      │                        │                          │
      │<──── Redirect with ─────────────────────────────  │
      │      Auth Code         │                          │
      │                        │                          │
      ├─ Exchange Code ──────────────────────────────────>│
      │                        │                          │
      │<───────── Tokens ──────────────────────────────────┤
      │ (Access + ID Token)    │                          │
      │                        │                          │
      ├─ Fetch User Info ─────────────────────────────────>│
      │                        │                          │
      │<───────── User Data ───────────────────────────────┤
      │                        │                          │
      ├─ Create Transactions ─────────────────────────────>│
      │ (with Bearer Token)    │       Database           │
      │                        │         SQLite            │
      │<───────── Response ───────────────────────────────┤
```

## 🛠 API Endpoints

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/token` | Exchange auth code for tokens |
| GET | `/api/auth/userinfo` | Get authenticated user info |
| POST | `/api/auth/logout` | Logout and revoke tokens |

### Transaction Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/transactions` | Get all user transactions |
| POST | `/api/transactions` | Create new transaction |
| GET | `/api/transactions/:id` | Get specific transaction |
| PUT | `/api/transactions/:id` | Update transaction |
| DELETE | `/api/transactions/:id` | Delete transaction |
| GET | `/api/transactions/summary` | Get summary statistics |

## 📊 Example API Calls

### Add Transaction
```bash
curl -X POST http://localhost:3000/api/transactions \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Grocery Shopping",
    "amount": 50.00,
    "category": "food",
    "type": "expense",
    "date": "2024-01-15T10:30:00Z"
  }'
```

### Get All Transactions
```bash
curl -X GET http://localhost:3000/api/transactions \
  -H "Authorization: Bearer <access_token>"
```

### Get Summary
```bash
curl -X GET http://localhost:3000/api/transactions/summary \
  -H "Authorization: Bearer <access_token>"
```

## 🔐 Security Considerations

1. **Token Storage**: Tokens stored in sessionStorage (cleared on page close)
2. **HTTPS**: Use HTTPS in production (SSL certificates)
3. **Backend Token Exchange**: Secrets never exposed to frontend
4. **CORS**: Configured to allow frontend origin only
5. **User Isolation**: SQL queries filter by user_id
6. **State Parameter**: Prevents CSRF attacks in OAuth flow
7. **Token Validation**: Backend validates access tokens

## 🐛 Troubleshooting

### Issue: "Cannot connect to WSO2"
- Ensure WSO2 IS is running on https://localhost:9443
- Check firewall settings
- Verify SSL certificate (self-signed is OK for development)

### Issue: "Authorization code expired"
- Codes expire after ~5 minutes, restart login
- Check system time synchronization

### Issue: "CORS error"
- Ensure backend is running on http://localhost:3000
- Verify CORS_ORIGIN in .env file

### Issue: Database errors
- Delete `database/money_manager.db` to reset
- Ensure write permissions in database directory

### Issue: Token exchange fails
- Verify Client ID and Secret in .env
- Check redirect URI matches exactly in WSO2 config
- Review backend logs for detailed errors

## 🔄 Production Deployment

### Frontend
```bash
# Build (if using build tool like Webpack)
npm run build

# Deploy to static hosting (GitHub Pages, Netlify, Vercel)
# Or configure nginx/Apache
```

### Backend
```bash
# Use production process manager
npm install -g pm2
pm2 start server.js --name "money-manager-api"

# Or use Docker
docker build -t money-manager-api .
docker run -d -p 3000:3000 money-manager-api
```

### Security Checklist
- [ ] Use HTTPS with valid certificates
- [ ] Set NODE_ENV=production
- [ ] Use strong database passwords
- [ ] Implement rate limiting
- [ ] Add request validation
- [ ] Enable logging and monitoring
- [ ] Regular security audits
- [ ] Use environment variables for secrets

## 📚 Learning Resources

- [OAuth 2.0 Specification](https://tools.ietf.org/html/rfc6749)
- [OpenID Connect Core](https://openid.net/specs/openid-connect-core-1_0.html)
- [WSO2 Identity Server Docs](https://wso2.com/identity-server/)
- [JWT.io - JWT Debugger](https://jwt.io)
- [OWASP API Security](https://owasp.org/www-project-api-security/)

## 🎓 Key Concepts Demonstrated

1. **Authorization Code Flow**: Most secure OAuth 2.0 flow
2. **Token Refresh**: How to renew expired access tokens
3. **User Info Endpoint**: Retrieving authenticated user data
4. **Scope-based Access**: Fine-grained permission control
5. **Token Revocation**: Secure logout implementation
6. **State Parameter**: CSRF protection in OAuth
7. **JWT Structure**: Understanding token content
8. **Backend-as-Frontend Pattern**: Secure token handling

## 📝 Environment Variables

```
# Server Configuration
PORT=3000
NODE_ENV=development

# WSO2 OAuth2 Configuration
WSO2_CLIENT_ID=s6exMe1NjucBIxkhKD58bF09iga
WSO2_CLIENT_SECRET=n3bWlb6ADlN9lPpIBIMfIP6JbuBDKyEDHT7OfEtQJioa
WSO2_AUTHORIZATION_ENDPOINT=https://localhost:9443/oauth2/authorize
WSO2_TOKEN_ENDPOINT=https://localhost:9443/oauth2/token
WSO2_USERINFO_ENDPOINT=https://localhost:9443/oauth2/userinfo
WSO2_REVOKE_ENDPOINT=https://localhost:9443/oauth2/revoke
WSO2_REDIRECT_URI=http://localhost:5500

# Database
DATABASE_PATH=./database/money_manager.db

# CORS
CORS_ORIGIN=http://localhost:5500
```

## 📞 Support & Contribution

For issues, questions, or contributions:
1. Check troubleshooting section
2. Review WSO2 documentation
3. Check browser console for errors
4. Enable debug logging in backend

## 📄 License

This project is for educational purposes demonstrating IAM best practices.

---

**Built with ❤️ using WSO2 Identity Server, OAuth 2.0, and OpenID Connect**
