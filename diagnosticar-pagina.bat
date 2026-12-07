@echo off
cd /d "%~dp0"
echo Rodando diagnostico da pagina da materia "Projeto Cinturao de Extracao de Dados"...
node tools\diagnosticar-pagina.js --edicao=22954 --materia=1370666 --de=55 --ate=90 > diagnostico-pagina-73.txt 2>&1
echo.
echo Pronto! Arquivo diagnostico-pagina-73.txt gerado nesta pasta.
pause
