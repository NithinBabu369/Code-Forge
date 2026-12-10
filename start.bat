@echo off
setlocal

set "ROOT=%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
    echo ERROR: npm was not found. Install Node.js, then run this file again.
    pause
    exit /b 1
)

where py >nul 2>nul
if errorlevel 1 (
    where python >nul 2>nul
    if errorlevel 1 (
        echo ERROR: Python was not found. Install Python 3, then run this file again.
        pause
        exit /b 1
    )
    set "PYTHON=python"
) else (
    set "PYTHON=py -3"
)

if not exist "%ROOT%backend\.venv\Scripts\python.exe" (
    echo Creating backend virtual environment...
    %PYTHON% -m venv "%ROOT%backend\.venv"
    if errorlevel 1 (
        echo ERROR: Could not create the backend virtual environment.
        pause
        exit /b 1
    )
)

"%ROOT%backend\.venv\Scripts\python.exe" -c "import fastapi, uvicorn" >nul 2>nul
if errorlevel 1 (
    echo Installing backend dependencies...
    "%ROOT%backend\.venv\Scripts\python.exe" -m pip install -r "%ROOT%backend\requirements.txt"
    if errorlevel 1 (
        echo ERROR: Backend dependency installation failed.
        pause
        exit /b 1
    )
)

if not exist "%ROOT%frontend\node_modules" (
    echo Installing frontend dependencies...
    pushd "%ROOT%frontend"
    call npm install
    if errorlevel 1 (
        popd
        echo ERROR: Frontend dependency installation failed.
        pause
        exit /b 1
    )
    popd
)

echo Starting CodeForge IDE...
start "CodeForge Backend" /D "%ROOT%backend" "%ROOT%backend\.venv\Scripts\python.exe" -m uvicorn app.main:app --reload
start "CodeForge Frontend" /D "%ROOT%frontend" cmd /k npm run dev
echo Frontend: http://localhost:5173
echo Backend:  http://127.0.0.1:8000
exit /b 0
