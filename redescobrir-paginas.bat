@echo off
cd /d "%~dp0"
echo Reprocessando paginas da edicao de 05/12/2026 (a que faltou o botao de PDF)...
node tools\descobrir-paginas.js --de=2026-12-05 --ate=2026-12-05 >> log.txt 2>&1
echo.
echo Pronto! Confira o final do log.txt.
echo Se quiser recuperar TODAS as edicoes antigas que ficaram sem botao de PDF
echo pelo mesmo motivo, roda depois: node tools\descobrir-paginas.js  (sem --de/--ate)
pause
