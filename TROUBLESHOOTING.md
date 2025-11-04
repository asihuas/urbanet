# UrbaNet - Windows Troubleshooting Guide

## 🚨 Common Issue: "node-gyp-build" Runtime Error

### Error Description
```
Runtime TypeError: Cannot read properties of undefined (reading 'modules')
Call Stack: node_modules/node-gyp-build/node-gyp-build.js
```

### Root Cause
This error occurs because the `bcrypt` package (v6.0.0) is a native Node.js addon that requires compilation with `node-gyp`. On Windows, this requires specific build tools to be installed.

---

## 🛠️ Solution: Complete Windows Setup

### Step 1: Install Visual Studio Build Tools

**Option A: Visual Studio Build Tools (Recommended)**
1. Download from: https://visualstudio.microsoft.com/visual-cpp-build-tools/
2. Run the installer
3. Select "Build Tools for Visual Studio"
4. Check these components:
   - ✅ MSVC v143 - VS 2022 C++ x64/x86 build tools
   - ✅ Windows 10/11 SDK (latest version)
   - ✅ CMake tools for Visual Studio

**Option B: windows-build-tools Package**
```powershell
# Run PowerShell as Administrator
npm install -g windows-build-tools
```

**Option C: Chocolatey (if you have it installed)**
```powershell
choco install visualstudio2022buildtools
choco install python
```

### Step 2: Install Python (Required for node-gyp)

1. Download Python 3.9+ from: https://www.python.org/downloads/windows/
2. During installation, check "Add Python to PATH"
3. Verify installation:
```powershell
python --version
```

### Step 3: Configure npm for Native Compilation

```powershell
# Set npm configuration for native modules
npm config set msvs_version 2022
npm config set python python
```

### Step 4: Clean and Reinstall Dependencies

```powershell
# Navigate to project directory
cd urbanet

# Clean existing installation (if it exists)
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
Remove-Item package-lock.json -ErrorAction SilentlyContinue

# Clear npm cache
npm cache clean --force

# Install dependencies
npm install
```

### Step 5: Environment Setup

```powershell
# Create .env file from .env.example
Copy-Item .env.example .env

# Edit .env with your configuration (use VS Code or notepad)
code .env
# or
notepad .env
```

### Step 6: Database Setup

```powershell
# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed with sample data (optional but recommended)
npm run db:seed
```

### Step 7: Start Development Server

```powershell
npm run dev
```

The application should now start successfully at `http://localhost:3000`

---

## 🔧 Other Common Windows Issues

### Issue: "Python not found" or "ENOENT: python command"

**Solution:**
1. Install Python 3.9+ from https://www.python.org/downloads/windows/
2. During installation, check "Add Python to PATH"
3. Restart PowerShell
4. Verify with `python --version`

### Issue: "msbuild.exe not found"

**Solution:**
1. Install Visual Studio Build Tools (Step 1 above)
2. Restart PowerShell
3. Try running `npm install` again

### Issue: "Permission denied" errors

**Solution:**
1. Run PowerShell as Administrator
2. Or change folder permissions:
```powershell
icacls . /grant Everyone:(OI)(CI)F /T
```

### Issue: bcrypt compilation timeout

**Solution:**
```powershell
# Increase npm timeout
npm config set timeout 600000

# Then try installing again
npm install
```

### Issue: Port 3000 already in use

**Solution:**
```powershell
# Find process using port 3000
netstat -ano | findstr :3000

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F
```

### Issue: "Cannot find module 'prisma'"

**Solution:**
```powershell
# Install Prisma CLI globally
npm install -g prisma

# Then run database commands
npx prisma generate
npx prisma migrate dev
```

---

## 🧪 Verification Steps

### After Installation, Verify:

1. **Dependencies installed:**
   ```powershell
   Test-Path node_modules
   # Should return True
   ```

2. **Prisma client generated:**
   ```powershell
   npm run db:generate
   # Should complete without errors
   ```

3. **Database created:**
   ```powershell
   Test-Path prisma\dev.db
   # Should return True
   ```

4. **Application starts:**
   ```powershell
   npm run dev
   # Should show: "Local: http://localhost:3000"
   ```

5. **Database accessible:**
   ```powershell
   # In new PowerShell window
   npm run db:studio
   # Should open Prisma Studio in browser
   ```

---

## 🔄 Complete Reset (If Issues Persist)

If you're still having issues, try a complete reset:

```powershell
# 1. Clean everything
Remove-Item -Recurse -Force node_modules
Remove-Item package-lock.json
Remove-Item .env
Remove-Item -Recurse -Force prisma\dev.db
Remove-Item -Recurse -Force .next

# 2. Clear caches
npm cache clean --force

# 3. Restart PowerShell (important!)

# 4. Fresh start
Copy-Item .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

---

## 📱 Testing Your Setup

### Test 1: Basic Application
1. Open browser to `http://localhost:3000`
2. Should see the UrbaNet application (not an error page)

### Test 2: Database Connection
1. Open new PowerShell window
2. Run `npm run db:studio`
3. Should open database interface in browser
4. Verify all tables are created (Users, Communities, Units, etc.)

### Test 3: Default Login
Use the seeded admin account:
- Email: `admin@urbanet.com`
- Password: `Admin123!`

### Test 4: API Endpoints
Test the API is working:
```powershell
# Test health endpoint
curl http://localhost:3000/api/docs/json
```

---

## 🆘 Additional Help

### Check Node.js Version
```powershell
node --version  # Should be 18+ (you have 22.19.0 ✅)
npm --version   # Should be recent (you have 10.9.3 ✅)
```

### Verify Build Tools
```powershell
# Check if Visual Studio Build Tools are installed
where.exe msbuild.exe
```

### Check npm Configuration
```powershell
npm config list
# Look for msvs_version and python settings
```

### Check Environment Variables
```powershell
# Check PATH includes Python
echo $env:PATH

# Check if .env file exists
Test-Path .env
Get-Content .env
```

---

## 📞 Still Need Help?

If you've tried all the above steps and still face issues:

1. **Check the error log** in the terminal where you run `npm run dev`
2. **Verify your Windows version** (Windows 10/11 recommended)
3. **Make sure you have sufficient disk space** (at least 2GB free)
4. **Try running as Administrator** if permission issues persist

The most common resolution is installing Visual Studio Build Tools with C++ components - this resolves 90% of bcrypt compilation issues on Windows.

---

**Remember:** This is a common issue with native Node.js modules on Windows. Once properly set up, the application will run smoothly without any further compilation issues.