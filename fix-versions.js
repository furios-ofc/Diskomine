// Patch pós-instalação (postinstall):
// 1) adiciona 26.1/26.1.2 às versões testadas do mineflayer
// 2) adapta o plugin time.js ao formato novo do pacote update_time no protocolo 26.x
'use strict';
const fs = require('fs');
const path = require('path');

let mudancas = 0;

// ── 1) version.js ───────────────────────────────────────────────
const alvoVersions = path.join(__dirname, 'node_modules', 'mineflayer', 'lib', 'version.js');
if (!fs.existsSync(alvoVersions)) {
  console.log('[fix-versions] node_modules não encontrado — rode npm install primeiro');
  process.exit(0);
}
let s = fs.readFileSync(alvoVersions, 'utf8');
if (!s.includes("'26.1'")) {
  const novo = s.replace(/testedVersions\s*=\s*\[([^\]]*)\]/, (m, lista) => {
    const itens = lista.split(',').map(x => x.trim()).filter(Boolean);
    for (const e of ["'26.1'", "'26.1.2'"]) if (!itens.includes(e)) itens.push(e);
    return 'testedVersions = [' + itens.join(', ') + ']';
  });
  if (novo === s) { console.error('[fix-versions] FALHA: padrão do version.js não encontrado'); process.exit(1); }
  fs.writeFileSync(alvoVersions, novo);
  mudancas++;
  console.log('[fix-versions] OK — 26.1/26.1.2 adicionados às versões testadas do mineflayer');
} else {
  console.log('[fix-versions] version.js já ok');
}

// ── 2) time.js (update_time mudou no 26.x) ──────────────────────
const alvoTime = path.join(__dirname, 'node_modules', 'mineflayer', 'lib', 'plugins', 'time.js');
if (fs.existsSync(alvoTime)) {
  let t = fs.readFileSync(alvoTime, 'utf8');
  if (!t.includes('clockUpdates')) {
    const antigo =
      "    const time = longToBigInt(packet.time)\n" +
      "    const age = longToBigInt(packet.age)";
    const novoBloco =
      "    const time = packet.time !== undefined\n" +
      "      ? longToBigInt(packet.time)\n" +
      "      : (Array.isArray(packet.clockUpdates) && packet.clockUpdates.length\n" +
      "          ? toBigInt((packet.clockUpdates.find(c => c.id === 0) || packet.clockUpdates[0]).totalTicks)\n" +
      "          : 0n)\n" +
      "    const age = packet.age !== undefined ? longToBigInt(packet.age) : 0n";
    if (t.includes(antigo)) {
      t = t.replace(antigo, novoBloco);
      t = t.replace(
        'function longToBigInt (arr) {',
        "function toBigInt (v) {\n  if (typeof v === 'bigint') return v\n  if (Array.isArray(v)) return longToBigInt(v)\n  return BigInt(v || 0)\n}\n\nfunction longToBigInt (arr) {"
      );
      fs.writeFileSync(alvoTime, t);
      mudancas++;
      console.log('[fix-versions] OK — time.js adaptado ao update_time do 26.x');
    } else {
      console.error('[fix-versions] FALHA: padrão do time.js não encontrado');
    }
  } else {
    console.log('[fix-versions] time.js já ok');
  }
}

console.log(mudancas ? `[fix-versions] pronto (${mudancas} patch(es) aplicado(s))` : '[fix-versions] nada a fazer');
