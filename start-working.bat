@echo off
echo Starting Video Conference App with Working Compiler...

echo.
echo Starting Backend Server (Simple Version)...
start "Backend Server" cmd /k "cd backend && node simple-server.js"

timeout /t 3 /nobreak > nul

echo.
echo Starting Frontend...
start "Frontend Server" cmd /k "cd frontend && npm start"

echo.
echo ✅ Both servers starting...
echo ✅ Backend: http://localhost:8000
echo ✅ Frontend: http://localhost:3000
echo ✅ Compiler ready for JavaScript, Python, Java!
echo.
pause