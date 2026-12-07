'use strict';

/**
 * diagnosticar-pagina.js — investiga por que uma publicação específica não
 * teve a página confirmada. Lê um intervalo de páginas do PDF da edição e
 * mostra, pra cada uma, se bateu com a âncora de início/fim da publicação e
 * como veio o texto extraído (depois de limpo). Não grava nada em
 * matches.json — é só diagnóstico.
 *
 * Uso:
 *   node tools/diagnosticar-pagina.js --edicao=22954 --materia=1370666 --de=55 --ate=90
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const https = require('https');
const pdfParse = require('pdf-parse');
const { ancoras, cru } = require('../lib/pagina');
const { BASE_URL } = require('../lib/dool');

const AGENTE = new https.Agent({ rejectUnauthorized: false });
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

function arg(nome, padrao) {
  const achado = process.argv.find((a) => a.startsWith(`--${nome}=`));
  return achado ? achado.split('=').slice(1).join('=') : padrao;
}

function baixar(url) {
  return new Promise((ok, erro) => {
    const req = https.get(url, { agent: AGENTE, headers: { 'User-Agent': UA } }, (res) => {
      const pedacos = [];
      res.on('data', (c) => pedacos.push(c));
      res.on('end', () => ok({ status: res.statusCode, buf: Buffer.concat(pedacos) }));
    });
    req.on('error', erro);
    req.setTimeout(30000, () => req.destroy(new Error('tempo esgotado')));
  });
}

async function main() {
  const edicaoId = arg('edicao');
  const materiaId = arg('materia');
  const de = Number(arg('de', '55'));
  const ate = Number(arg('ate', '90'));
  if (!edicaoId || !materiaId) {
    console.error('Uso: node tools/diagnosticar-pagina.js --edicao=ID --materia=ID [--de=55 --ate=90]');
    process.exit(1);
  }

  const MATCHES_FILE = path.join(__dirname, '..', 'docs', 'data', 'matches.json');
  const dados = JSON.parse(fs.readFileSync(MATCHES_FILE, 'utf8'));
  const alvo = dados.find((m) => String(m.materiaId) === String(materiaId));
  if (!alvo) {
    console.error(`Matéria ${materiaId} não encontrada em matches.json.`);
    process.exit(1);
  }

  console.log(`Matéria ${materiaId} (edição ${edicaoId}): snippet com ${alvo.snippet.length} caracteres.`);
  const a = ancoras(alvo.snippet);
  if (!a) {
    console.log('Texto curto demais pra gerar âncoras (precisa de pelo menos 260 caracteres úteis).');
    return;
  }
  console.log('ÂNCORA DE INÍCIO:', a.inicio);
  console.log('ÂNCORA DE FIM   :', a.fim);
  console.log('');

  for (let p = de; p <= ate; p++) {
    try {
      const r = await baixar(`${BASE_URL}/apifront/portal/edicoes/pdf_diario/${edicaoId}/${p}`);
      if (r.status !== 200 || r.buf.slice(0, 5).toString() !== '%PDF-') {
        console.log(`página ${p}: status ${r.status}, não é PDF (${r.buf.length} bytes).`);
        continue;
      }
      const parsed = await pdfParse(r.buf);
      const texto = cru(parsed.text);
      const temInicio = texto.includes(a.inicio);
      const temFim = texto.includes(a.fim);
      console.log(
        `página ${p}: ${parsed.text.length} caracteres extraídos, ${texto.length} depois de limpar. início=${temInicio} fim=${temFim}`
      );
      console.log(`  trecho limpo: ${texto.slice(0, 220)}`);
      if (temInicio || temFim) console.log('  >>> BATEU nessa página! <<<');
    } catch (err) {
      console.log(`página ${p}: erro — ${err.message}`);
    }
  }
}

main().catch((err) => {
  console.error('Erro fatal:', err);
  process.exit(1);
});
