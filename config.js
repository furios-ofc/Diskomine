'use strict';

// Copyright (C) 2026 DiscoMine Contributors
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

require('dotenv').config();

// ─────────────────────────────────────────────────────────────────────────────
// config.js — Centralised config loader from .env / WispByte env variables
// ─────────────────────────────────────────────────────────────────────────────

// Remove espaços/quebras de linha extras e aspas acidentais do painel
function clean(v) {
  return typeof v === 'string' ? v.trim().replace(/^["']|["']$/g, '') : v;
}

const config = {
  discord: {
    token:           clean(process.env.DISCORD_TOKEN)      || '',
    clientId:        clean(process.env.CLIENT_ID)          || '',
    guildId:         clean(process.env.GUILD_ID)           || '',
    statusChannelId: clean(process.env.STATUS_CHANNEL_ID)  || '',
  },
  server: {
    ip:      clean(process.env.MC_SERVER_IP)                    || 'yourserver.falixsrv.me',
    port:    parseInt(clean(process.env.MC_SERVER_PORT) || '25565', 10),
    version: clean(process.env.MC_SERVER_VERSION)               || null, // null = auto-detect
  },
  bot: {
    username: clean(process.env.MC_USERNAME) || 'DiscoMineAFK',
    password: clean(process.env.MC_PASSWORD) || '',
    auth:     clean(process.env.MC_AUTH)     || 'offline',
  },
  aternos: {
    user:     clean(process.env.ATERNOS_USER)      || '',
    password: clean(process.env.ATERNOS_PASSWORD)  || '',
    session:  clean(process.env.ATERNOS_SESSION)   || '',
    serverId: clean(process.env.ATERNOS_SERVER_ID) || '',
  },
};

// A porta do Minecraft precisa ser um número válido (1–65535).
// Erro comum: digitar a porta com um número a mais (ex.: 453578 em vez de 45357).
const portRaw = clean(process.env.MC_SERVER_PORT) || '25565';
const portNum = parseInt(portRaw, 10);
if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
  console.error(`[Config] ❌ MC_SERVER_PORT inválido: "${portRaw}" (tem que ser um número entre 1 e 65535).`);
  console.error('[Config]    Ex.: Hostingfire.aternos.me usa a porta 45357. Confira o valor no .env / Startup do WispByte.');
  process.exit(1);
}
config.server.port = portNum;

// Aviso (não bloqueia): token do Discord tem formato "parte.parte.parte"
if (config.discord.token && !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(config.discord.token)) {
  console.warn('[Config] ⚠️  DISCORD_TOKEN não parece um token de bot válido (formato: parte.parte.parte).');
  console.warn('[Config]    Confira se não copiou com espaços/aspas ou pegou o token errado no Developer Portal.');
}

// Validate required fields
const missing = [];
if (!config.discord.token)    missing.push('DISCORD_TOKEN');
if (!config.discord.clientId) missing.push('CLIENT_ID');
if (!config.discord.guildId)  missing.push('GUILD_ID');
if (!config.server.ip || config.server.ip === 'yourserver.falixsrv.me') missing.push('MC_SERVER_IP');

if (missing.length > 0) {
  console.error(`[Config] ❌  Missing required env vars: ${missing.join(', ')}`);
  console.error('[Config]    Fill in your .env file and restart.');
  process.exit(1);
}

module.exports = config;
