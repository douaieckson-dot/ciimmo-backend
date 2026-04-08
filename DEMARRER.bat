@echo off
chcp 65001 >nul
echo.
echo ╔══════════════════════════════════════════════════════════╗
echo ║              🏠 CIIMMO BACKEND API                   ║
echo ║        Côte d'Ivoire Immobilier Platform             ║
echo ╚══════════════════════════════════════════════════════════╝
echo.

echo Vérification de Node.js...
node --version
echo.

echo Installation des dépendances (si nécessaire)...
call npm install

echo.
echo ═══════════════════════════════════════════════════════════
echo.
echo Lancement du serveur...
echo.
echo Serveur accessible sur: http://localhost:3000
echo.
echo Endpoints:
echo   - GET  /api/health    - Vérification santé
echo   - GET  /api          - Documentation API
echo   - POST /api/auth/register - Inscription
echo   - POST /api/auth/login    - Connexion
echo.
echo ═══════════════════════════════════════════════════════════
echo.

npm run dev

pause
