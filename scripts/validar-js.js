#!/usr/bin/env node
// Recusa o build se atualizar.js ou qualquer <script> inline do index.html tiver erro de sintaxe.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const htmlPath = process.argv[2] || 'www/index.html';
const atualizarPath = process.argv[3] || 'www/atualizar.js';

function check(file) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

if (!fs.existsSync(atualizarPath)) {
  console.error(`Arquivo ausente: ${atualizarPath}`);
  process.exit(1);
}
if (!fs.existsSync(htmlPath)) {
  console.error(`Arquivo ausente: ${htmlPath}`);
  process.exit(1);
}

check(atualizarPath);

const html = fs.readFileSync(htmlPath, 'utf8');
const aberturas = html.match(/<script\b[^>]*>/gi) || [];
const fechamentos = html.match(/<\/script>/gi) || [];
if (aberturas.length !== fechamentos.length) {
  console.error(`Tags <script> desbalanceadas em ${htmlPath}: ${aberturas.length} aberturas, ${fechamentos.length} fechamentos`);
  process.exit(1);
}

const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-js-'));
let inline = 0;
let externos = 0;
let match;
while ((match = re.exec(html))) {
  const attrs = match[1] || '';
  const body = match[2] || '';
  if (/\bsrc\s*=/.test(attrs)) {
    externos += 1;
    if (body.trim()) {
      console.error(`Script externo com conteúdo inline inesperado em ${htmlPath}`);
      process.exit(1);
    }
    continue;
  }
  inline += 1;
  const file = path.join(tmpDir, `inline-${inline}.js`);
  fs.writeFileSync(file, body);
  try {
    check(file);
  } catch (e) {
    console.error(`Erro de sintaxe no script inline #${inline} de ${htmlPath}`);
    process.exit(1);
  }
}

if (!inline) {
  console.error(`Nenhum script inline encontrado em ${htmlPath}`);
  process.exit(1);
}

console.log(`JS ok: ${atualizarPath} e ${inline} scripts inline (${externos} externos)`);
