# Install Compilers for All Languages

## Already Installed ✅
- Node.js v22.16.0 (JavaScript)
- Python 3.13.7 
- Java 24.0.1

## Install C/C++ Compiler (MinGW)

### Option 1: Install MinGW-w64
1. Download from: https://www.mingw-w64.org/downloads/
2. Or use chocolatey: `choco install mingw`
3. Add to PATH: `C:\mingw64\bin`

### Option 2: Install via MSYS2 (Recommended)
```bash
# Download MSYS2 from: https://www.msys2.org/
# After installation, run in MSYS2 terminal:
pacman -S mingw-w64-x86_64-gcc
pacman -S mingw-w64-x86_64-gdb
```

### Option 3: Visual Studio Build Tools
```bash
# Download Visual Studio Installer
# Install "C++ build tools" workload
```

## Verify Installation
```bash
gcc --version
g++ --version
python --version
java --version
javac --version
node --version
```

## Quick Test Commands
```bash
# Test in your project directory
cd c:\Users\micro\OneDrive\Desktop\ZOOM_PROJECT\CC-CP\backend
node -e "console.log('Node.js works!')"
python -c "print('Python works!')"
java -version
gcc --version
```