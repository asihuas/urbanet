# 🚀 UrbaNet Windows Setup Guide

## 📋 Prerequisites Checklist

Before starting, verify you have:

- ✅ **Node.js 22.19.0** (already installed)
- ✅ **npm 10.9.3** (already installed)
- ❓ **Visual Studio Build Tools** (likely missing - this causes the error)
- ❓ **Python 3.x** (may be needed for node-gyp)

---

## ⚡ Quick Start (15 Minutes)

### Step 1: Install Build Tools (Most Important)

This step fixes the `node-gyp-build` error you're experiencing.

**Option A: Visual Studio Build Tools (Recommended)**
1. Download: https://visualstudio.microsoft.com/visual-cpp-build-tools/
2. Run installer
3. Select "Build Tools for Visual Studio"
4. Check these components:
   - MSVC v143 - VS 2022 C++ x64/x86 build tools
   - Windows 10/11 SDK (latest version)

**Option B: PowerShell Command (Run as Administrator)**
```powershell
npm install -g windows-build-tools
```

### Step 2: Environment Setup

```powershell
# Navigate to your project
cd C:\Users\USUARIO\Desktop\urbanet\urbanet

# Create environment file from template
Copy-Item .env.example .env

# Edit the .env file with VS Code or Notepad
code .env
```

**Required .env contents:**
```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-secret-key-change-this-in-production-minimum-32-characters"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-nextauth-secret"
NODE_ENV="development"
PORT=3000
```

### Step 3: Clean Installation

```powershell
# Remove any existing problematic installation
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item package-lock.json -ErrorAction SilentlyContinue

# Clear npm cache completely
npm cache clean --force

# Install all dependencies
npm install
```

### Step 4: Database Setup

```powershell
# Generate Prisma client (required for database operations)
npm run db:generate

# Create database and run migrations
npm run db:migrate

# (Optional but recommended) Add sample data
npm run db:seed
```

### Step 5: Start Application

```powershell
npm run dev
```

**Expected Output:**
```
- Local:    http://localhost:3000
- Environments: development
✓ Ready in 2.5s
```

If you see this output without errors, the issue is resolved! 🎉

---

## 🔍 Why This Error Happens

The error `Cannot read properties of undefined (reading 'modules')` occurs because:

1. **bcrypt v6.0.0** is a native Node.js addon (not pure JavaScript)
2. Native addons need compilation using **node-gyp**
3. **node-gyp** requires C++ build tools on Windows
4. Without these tools, the compilation fails silently during `npm install`
5. When you run `npm run dev`, the compiled module is missing or broken

The Visual Studio Build Tools provide the necessary C++ compiler and SDK to compile native modules like bcrypt.

---

## 🛠️ Alternative Solutions

### If Build Tools Installation Fails

**Option A: Use Precompiled bcrypt Version**
```powershell
# Try a different bcrypt version that might have precompiled binaries
npm install bcrypt@5.1.1
```

**Option B: Use Docker (Advanced)**
1. Install Docker Desktop
2. Create Dockerfile with preconfigured Node.js environment
3. Bypass Windows build tool requirements entirely

### If Permission Issues Occur

```powershell
# Run PowerShell as Administrator
# or change folder permissions
icacls . /grant Everyone:(OI)(CI)F /T
```

---

## ✅ Verification Checklist

After completing the setup, verify everything works:

### Pre-Launch Checks
- [ ] Visual Studio Build Tools installed
- [ ] .env file created with required variables
- [ ] `npm install` completed without errors
- [ ] `node_modules` folder exists
- [ ] `npm run db:generate` completed successfully

### Post-Launch Checks
- [ ] `npm run dev` starts without errors
- [ ] Application loads at http://localhost:3000
- [ ] No "node-gyp-build" errors in console
- [ ] Database connection working (check with `npm run db:studio`)

### Functionality Tests
- [ ] Can view application homepage
- [ ] Database tables are accessible via Prisma Studio
- [ ] Can login with seeded admin account (`admin@urbanet.com` / `Admin123!`)

---

## 🎯 Expected Results

### Successful Setup
✅ **No more runtime errors**
✅ **Application starts in ~2-5 seconds**
✅ **Database operations work correctly**
✅ **All features accessible**

### Default Admin Account
After running `npm run db:seed`, you can login with:
- **Email:** `admin@urbanet.com`
- **Password:** `Admin123!`

### Database Access
```powershell
# In a new PowerShell window
npm run db:studio
```
This opens a browser interface to view and manage the database.

---

## 🆘 Troubleshooting

### Issue Still Occurs?
1. **Restart PowerShell** after installing build tools
2. **Run as Administrator** if permission errors persist
3. **Check Windows version** (Windows 10/11 recommended)
4. **Verify disk space** (need at least 2GB free)

### Common Error Messages

**"msbuild.exe not found"**
→ Install Visual Studio Build Tools (Step 1)

**"Python not found"**
→ Install Python 3.9+ and add to PATH

**"EPERM: operation not permitted"**
→ Run PowerShell as Administrator

**"Port 3000 already in use"**
```powershell
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

---

## 📞 Need Additional Help?

If you encounter issues not covered here:

1. **Check the detailed troubleshooting guide:** `TROUBLESHOOTING.md`
2. **Review the main documentation:** `README.md`
3. **Verify your Node.js version:** `node --version` (should be 18+)

The Visual Studio Build Tools installation is the most critical step - this resolves the `node-gyp-build` error in 95% of cases on Windows.

---

**💡 Pro Tip:** Once this setup is complete, you won't need to repeat it. The build tools are installed system-wide and will work for any future Node.js projects that use native modules.

Good luck with your UrbaNet project! 🚀