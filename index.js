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


const {
  Client, GatewayIntentBits, REST, Routes,
  SlashCommandBuilder, EmbedBuilder, ActivityType,
  Events, Colors
} = require('discord.js');

const config = require('./config');
const mc = require('./minecraft');
const aternos = require('./aternos');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
  ],
});

const commands = [
  new SlashCommandBuilder()
    .setName('start')
    .setDescription('mostra todos os comandos do bot'),

  new SlashCommandBuilder()
    .setName('logserv')
    .setDescription('liga o servidor no Aternos'),

  new SlashCommandBuilder()
    .setName('stopserv')
    .setDescription('desliga o servidor no Aternos'),

  new SlashCommandBuilder()
    .setName('resetserv')
    .setDescription('reinicia o servidor (sem desligar e ligar de novo)'),

  new SlashCommandBuilder()
    .setName('logplayer')
    .setDescription('coloca o bot no mapa (segura o servidor acordado)'),

  new SlashCommandBuilder()
    .setName('stoplayer')
    .setDescription('tira o bot do mapa'),

  new SlashCommandBuilder()
    .setName('status')
    .setDescription('mostra se o servidor está ligado e se o bot está no mapa'),
].map(cmd => cmd.toJSON());

async function registerCommands() {
  const rest = new REST({ version: '10' }).setToken(config.discord.token);
  try {
    console.log('[Discord] Registering slash commands...');
    await rest.put(
      Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId),
      { body: commands },
    );
    console.log('[Discord] slash commands registered!');
  } catch (err) {
    console.error('[Discord] failed to register commands:', err.message);
  }
}

function formatUptime(seconds) {
  if (!seconds) return '0s';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h && `${h}h`, m && `${m}m`, `${s}s`].filter(Boolean).join(' ');
}

// ─── bolinhas ────────────────────────────────────────────────────────────────

function botDot(st) {
  if (st.connected) return '🟢';
  if (st.phase === 'reconnecting' || st.phase === 'standby' || st.phase === 'connecting') return '🟡';
  return '🔴';
}

function botText(st) {
  if (st.connected) return 'no mapa';
  if (st.phase === 'reconnecting') return 'crasheou — reconectando';
  if (st.phase === 'standby') return 'deixou o mapa (jogadores online)';
  if (st.phase === 'connecting') return 'adicionando ao mapa...';
  return 'fora do mapa';
}

function serverDot(st) {
  if (!st.ok) return '⚪';
  if (st.online) return '🟢';
  if (st.starting) return '🟡';
  return '🔴';
}

function serverText(st) {
  if (!st.ok) return `sem acesso (${st.error})`;
  if (st.online) return `online${st.players > 0 ? ` • ${st.players}/${st.slots} jogadores` : ''}`;
  if (st.starting) return 'iniciando...';
  return 'desligado';
}

function cloudflareHint(err) {
  const msg = (err && err.message) || String(err);
  if (/403|cloudflare|challenge|just a moment/i.test(msg)) {
    return 'O Aternos bloqueou a conexão (Cloudflare). No `.env`, cole o cookie `ATERNOS_SESSION` de um navegador logado em aternos.org, ou rode de uma rede residencial.';
  }
  return msg;
}

// ─── comandos ────────────────────────────────────────────────────────────────

async function cmdHelp(interaction) {
  return interaction.reply({
    embeds: [
      new EmbedBuilder()
        .setTitle('🛠️ Comandos do bot')
        .setDescription('Controle o servidor do Aternos e o bot AFK por aqui:')
        .addFields(
          { name: '/logserv', value: '🟢 liga o servidor no Aternos', inline: false },
          { name: '/stopserv', value: '🔴 desliga o servidor', inline: false },
          { name: '/resetserv', value: '🔄 reinicia o servidor (sem desligar e ligar de novo)', inline: false },
          { name: '/logplayer', value: '🤖 coloca o bot no mapa (segura o servidor acordado)', inline: false },
          { name: '/stoplayer', value: '🚪 tira o bot do mapa', inline: false },
          { name: '/status', value: '📊 mostra se o servidor está ligado e se o bot está no mapa', inline: false },
        )
        .addFields({
          name: '🟢🟡🔴 o que significam as bolinhas',
          value: '🟢 = sim/ok • 🟡 = começou, esperando, ou crashou/reconectando • 🔴 = não/desligado • ⚪ = sem acesso ao Aternos',
        })
        .setColor(Colors.Blurple)
        .setFooter({ text: 'DiscoMine' })
        .setTimestamp(),
    ],
  });
}

async function cmdLogPlayer(interaction) {
  const st = mc.getStatus();

  if (st.connected) {
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setTitle('🟡 bot já está no mapa')
          .setDescription('o bot já está no servidor. use /stoplayer para tirar.')
          .setColor(Colors.Yellow)
      ],
      ephemeral: true,
    });
  }

  await interaction.deferReply();
  await interaction.editReply({
    embeds: [
      new EmbedBuilder()
        .setTitle('🟡 adicionando o bot ao mapa...')
        .setDescription(`tentando entrar em \`${config.server.ip}\`... se o servidor estava dormindo, pode demorar até 2 minutos.`)
        .setColor(Colors.Yellow)
        .setTimestamp(),
    ],
  });

  mc.start();
  const ev = await waitBotEvent(180000);

  if (ev.type === 'connected') {
    return interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setTitle('🟢 bot no mapa')
          .setDescription(`o bot entrou no servidor \`${config.server.ip}\` e está segurando ele acordado.`)
          .setColor(Colors.Green)
          .setTimestamp(),
      ],
    });
  }
  if (ev.type === 'kicked') {
    return interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setTitle('🔴 bot foi expulso')
          .setDescription(`motivo: \`${ev.reason}\`\n\nconfira se o servidor está online (/status) e tente de novo.`)
          .setColor(Colors.Red)
          .setTimestamp(),
      ],
    });
  }
  return interaction.editReply({
    embeds: [
      new EmbedBuilder()
        .setTitle('🟡 não consegui confirmar')
        .setDescription('o bot está tentando entrar (ou caiu e está reconectando). rode /status para ver a situação.')
        .setColor(Colors.Yellow)
        .setTimestamp(),
    ],
  });
}

async function cmdStopPlayer(interaction) {
  const st = mc.getStatus();

  if (!st.connected) {
    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setTitle('🔴 bot não está no mapa')
          .setDescription('o bot já está fora do servidor.')
          .setColor(Colors.Red)
      ],
      ephemeral: true,
    });
  }

  await interaction.deferReply();
  await interaction.editReply({
    embeds: [
      new EmbedBuilder()
        .setTitle('🟡 tirando o bot do mapa...')
        .setDescription('aguarde um segundo.')
        .setColor(Colors.Yellow)
        .setTimestamp(),
    ],
  });

  mc.stop();

  return interaction.editReply({
    embeds: [
      new EmbedBuilder()
        .setTitle('🔴 bot removido do mapa')
        .setDescription('o bot saiu do servidor. use /logplayer para colocar de volta.')
        .setColor(Colors.Red)
        .setTimestamp(),
    ],
  });
}

async function cmdLogServ(interaction) {
  await interaction.deferReply();
  await interaction.editReply({
    embeds: [
      new EmbedBuilder()
        .setTitle('🟡 ligando o servidor...')
        .setDescription('pedido enviado pro Aternos. iniciar costuma demorar de 1 a 3 minutos.')
        .setColor(Colors.Yellow)
        .setTimestamp(),
    ],
  });

  try {
    await aternos.start();
    const s1 = await aternos.getStatus();
    if (s1.ok && s1.code === 10) {
      try { await aternos.confirm(); } catch (_) { }
    }
    const final = await aternos.waitFor((s) => s.ok && s.online, 6 * 60 * 1000, 15000);
    return interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setTitle('🟢 servidor online!')
          .setDescription(`o servidor está no ar: \`${config.server.ip}\`\n\nagora é só usar /logplayer para o bot entrar no mapa.`)
          .setColor(Colors.Green)
          .setTimestamp(),
      ],
    });
  } catch (err) {
    return interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setTitle('🟡 não consegui ligar o servidor')
          .setDescription(cloudflareHint(err))
          .setColor(Colors.Yellow)
          .setTimestamp(),
      ],
    });
  }
}

async function cmdStopServ(interaction) {
  await interaction.deferReply();
  await interaction.editReply({
    embeds: [
      new EmbedBuilder()
        .setTitle('🟡 desligando o servidor...')
        .setDescription('o bot também sai do mapa agora.')
        .setColor(Colors.Yellow)
        .setTimestamp(),
    ],
  });

  mc.stop();

  try {
    await aternos.stop();
    await aternos.waitFor((s) => s.ok && !s.online, 2 * 60 * 1000, 15000);
    return interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setTitle('🔴 servidor desligado')
          .setDescription('o servidor do Aternos foi desligado. use /logserv para ligar de novo.')
          .setColor(Colors.Red)
          .setTimestamp(),
      ],
    });
  } catch (err) {
    return interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setTitle('🟡 não consegui desligar o servidor')
          .setDescription(cloudflareHint(err))
          .setColor(Colors.Yellow)
          .setTimestamp(),
      ],
    });
  }
}

async function cmdResetServ(interaction) {
  await interaction.deferReply();
  await interaction.editReply({
    embeds: [
      new EmbedBuilder()
        .setTitle('🟡 reiniciando o servidor...')
        .setDescription('um reinício leva de 1 a 3 minutos. o bot volta sozinho quando o servidor subir.')
        .setColor(Colors.Yellow)
        .setTimestamp(),
    ],
  });

  try {
    await aternos.restart();
    const final = await aternos.waitFor((s) => s.ok && s.online, 6 * 60 * 1000, 15000);
    return interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setTitle('🟢 servidor reiniciado e online!')
          .setDescription(`o servidor voltou: \`${config.server.ip}\``)
          .setColor(Colors.Green)
          .setTimestamp(),
      ],
    });
  } catch (err) {
    return interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setTitle('🟡 não consegui reiniciar o servidor')
          .setDescription(cloudflareHint(err))
          .setColor(Colors.Yellow)
          .setTimestamp(),
      ],
    });
  }
}

async function cmdStatus(interaction) {
  const st = mc.getStatus();
  const as = await aternos.getStatus();

  return interaction.reply({
    embeds: [
      new EmbedBuilder()
        .setTitle('📊 Status')
        .setDescription(
          `${serverDot(as)} **servidor Aternos:** ${serverText(as)}\n` +
          `${botDot(st)} **bot no mapa:** ${botText(st)}`
        )
        .addFields(
          { name: '🤖 nome do bot', value: `\`${config.bot.username}\``, inline: true },
          { name: '🖥️ servidor', value: `\`${config.server.ip}:${config.server.port}\``, inline: true },
          { name: '⏱ tempo online', value: st.connected ? formatUptime(st.uptime) : '—', inline: true },
          { name: '🔄 tentativas de reconexão', value: `${st.reconnectAttempts}`, inline: true },
        )
        .setColor(as.ok ? (as.online ? Colors.Green : (as.starting ? Colors.Yellow : Colors.Red)) : Colors.DarkGrey)
        .setFooter({ text: '🟢 ok • 🟡 esperando/crashou • 🔴 fora/desligado • ⚪ sem acesso' })
        .setTimestamp(),
    ],
  });
}

// espera o próximo evento do bot (com timeout)
function waitBotEvent(timeoutMs) {
  return new Promise((resolve) => {
    const events = ['connected', 'kicked', 'kicked_reconnect', 'disconnected', 'leftForPlayers'];
    const t = setTimeout(() => { cleanup(); resolve({ type: 'timeout' }); }, timeoutMs);
    const handlers = {};
    for (const ev of events) {
      handlers[ev] = (...args) => {
        cleanup();
        resolve({ type: ev, reason: args[0], count: args[0] });
      };
      mc.emitter.on(ev, handlers[ev]);
    }
    function cleanup() {
      clearTimeout(t);
      for (const ev of events) mc.emitter.off(ev, handlers[ev]);
    }
  });
}

async function handleCommand(interaction) {
  if (!interaction.isChatInputCommand()) return;

  const { commandName, user } = interaction;
  console.log(`[Discord] /${commandName} by ${user.tag}`);

  switch (commandName) {
    case 'start':      return cmdHelp(interaction);
    case 'logserv':    return cmdLogServ(interaction);
    case 'stopserv':   return cmdStopServ(interaction);
    case 'resetserv':  return cmdResetServ(interaction);
    case 'logplayer':  return cmdLogPlayer(interaction);
    case 'stoplayer':  return cmdStopPlayer(interaction);
    case 'status':     return cmdStatus(interaction);
    default:
      return interaction.reply({ content: 'comando desconhecido', ephemeral: true });
  }
}

client.on(Events.InteractionCreate, (interaction) => {
  handleCommand(interaction).catch((err) => {
    console.error('[Discord] command error:', err);
    try {
      const payload = {
        embeds: [
          new EmbedBuilder()
            .setTitle('⚠️ erro')
            .setDescription(String(err && err.message || err))
            .setColor(Colors.Red),
        ],
        ephemeral: true,
      };
      if (interaction.deferred || interaction.replied) interaction.editReply(payload);
      else interaction.reply(payload);
    } catch (_) { }
  });
});

// ─── presença / notificações ─────────────────────────────────────────────────

function updatePresence() {
  if (!client.user) return;
  const status = mc.getStatus();

  if (status.connected) {
    client.user.setPresence({
      status: 'online',
      activities: [{ name: `segurando o servidor • ${config.server.ip}`, type: ActivityType.Watching }],
    });
  } else if (status.phase === 'reconnecting') {
    client.user.setPresence({
      status: 'idle',
      activities: [{ name: 'bot caiu — reconectando...', type: ActivityType.Watching }],
    });
  } else {
    client.user.setPresence({
      status: 'dnd',
      activities: [{ name: 'fora do mapa — /logplayer', type: ActivityType.Custom }],
    });
  }
}

async function notifyChannel(embed) {
  if (!config.discord.statusChannelId) return;
  try {
    const channel = await client.channels.fetch(config.discord.statusChannelId).catch(() => null);
    if (channel && channel.isTextBased()) {
      await channel.send({ embeds: [embed] });
    }
  } catch (_) { }
}

mc.emitter.on('connected', () => {
  updatePresence();
  notifyChannel(
    new EmbedBuilder()
      .setTitle('🟢 bot no mapa')
      .setDescription(`entrou no servidor \`${config.server.ip}\` e está segurando ele acordado.`)
      .setColor(Colors.Green)
      .setTimestamp()
  );
});

mc.emitter.on('leftForPlayers', (count) => {
  updatePresence();
  notifyChannel(
    new EmbedBuilder()
      .setTitle('🟡 bot saiu do mapa')
      .setDescription(`tem gente jogando (${count} jogador(es)) — o bot saiu pra economizar. volta quando esvaziar.`)
      .setColor(Colors.Yellow)
      .setTimestamp()
  );
});

mc.emitter.on('kicked', (reason) => {
  updatePresence();
  notifyChannel(
    new EmbedBuilder()
      .setTitle('🔴 bot foi expulso')
      .setDescription(`motivo: \`${reason}\`\ntentando voltar em 8s...`)
      .setColor(Colors.Orange)
      .setTimestamp()
  );
});

mc.emitter.on('kicked_reconnect', () => {
  updatePresence();
  notifyChannel(
    new EmbedBuilder()
      .setTitle('🟡 bot caiu — reconectando')
      .setDescription('o bot desconectou ou crashou, colocando ele de volta (8s)...')
      .setColor(Colors.Orange)
      .setTimestamp()
  );
});

mc.emitter.on('stopped', () => {
  updatePresence();
  notifyChannel(
    new EmbedBuilder()
      .setTitle('🔴 bot removido do mapa')
      .setDescription('o bot saiu. use /logplayer pra colocar de volta.')
      .setColor(Colors.Red)
      .setTimestamp()
  );
});

client.once(Events.ClientReady, async (c) => {
  console.log(`[Discord] logged in as ${c.user.tag}`);
  await registerCommands();
  updatePresence();

  console.log('[Bot] starting bot...');
  mc.start();

  setInterval(updatePresence, 60_000);
});

client.on(Events.Error, (err) => {
  console.error('[Discord] gateway error:', err.message || err);
});

client.on(Events.ShardError, (err) => {
  console.error('[Discord] shard error:', err.message || err);
});

process.on('uncaughtException', (err) => {
  console.error('[FATAL] uncaught Exception:', err.message, err.stack);
});

process.on('unhandledRejection', (reason) => {
  console.error('[FATAL] unhandled Rejection:', reason);
});

function startupDiagnostics() {
  const has = v => (v !== undefined && v !== null && String(v).length > 0);
  console.log('[Config] ── diagnóstico de configuração ──');
  console.log('[Config] DISCORD_TOKEN:', has(config.discord.token) ? `OK (${config.discord.token.length} chars)` : '❌ VAZIO');
  console.log('[Config] CLIENT_ID:', has(config.discord.clientId) ? 'OK' : '❌ VAZIO');
  console.log('[Config] GUILD_ID:', has(config.discord.guildId) ? 'OK' : '❌ VAZIO');
  console.log('[Config] MC_SERVER_IP:', has(config.server.ip) ? config.server.ip : '❌ VAZIO');
  console.log('[Config] MC_SERVER_PORT:', config.server.port);
  console.log('[Config] MC_SERVER_VERSION:', has(config.server.version) ? config.server.version : '(vazio, auto-detecta)');
  console.log('[Config] MC_USERNAME:', has(config.bot.username) ? config.bot.username : '❌ VAZIO');
  console.log('[Config] STATUS_CHANNEL_ID:', has(config.discord.statusChannelId) ? 'OK' : '(vazio, sem notificações)');
  console.log('[Config] ATERNOS_SERVER_ID:', has(config.aternos.serverId) ? 'OK' : '(vazio, sem /logserv)');
  console.log('[Config] ATERNOS_SESSION:', has(config.aternos.session) ? `OK (${config.aternos.session.length} chars)` : '(vazio, sem acesso ao Aternos)');
  if (config.aternos.session && config.aternos.session.length < 40) {
    console.warn('[Config] ⚠️  ATERNOS_SESSION parece incompleto (muito curto). O cookie real tem ~90+ chars — copie o valor inteiro (F12 → Application → Cookies → aternos.org).');
  }
}

// Sonda rápida: verifica se o token é válido e se a API do Discord responde
// (diferencia token inválido 401 × limite 429 × rede bloqueada)
async function probeDiscordApi() {
  const token = config.discord.token;
  console.log('[Discord] testando conexão com a API do Discord...');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch('https://discord.com/api/v10/gateway/bot', {
      headers: { Authorization: `Bot ${token}` },
      signal: controller.signal,
    });
    if (res.status === 401) {
      console.error('[Discord] ❌ API respondeu 401 — TOKEN INVÁLIDO/expirado.');
      console.error('[Discord]    Gere um novo em discord.com/developers → seu app → Bot → Reset Token e atualize no .env / Startup.');
      return false;
    }
    if (res.status === 429) {
      const data = await res.json().catch(() => ({}));
      console.error(`[Discord] ⚠️ API respondeu 429 — limite de conexões. Aguarde ~${Math.max(1, Math.ceil((data.retry_after || 60) / 60))} min sem reiniciar.`);
    } else {
      console.log(`[Discord] API respondeu HTTP ${res.status} — ${res.status === 200 ? 'token OK e rede funcionando' : 'resposta inesperada (segue tentando)'}`);
    }
    return res.status === 200;
  } catch (err) {
    console.error('[Discord] ⚠️ não consegui falar com a API do Discord:', err.name === 'AbortError' ? 'timeout — rede do container bloqueada?' : (err.message || err));
    console.error('[Discord]    Se o timeout persistir, é bloqueio de rede da hospedagem (não é o token).');
  } finally {
    clearTimeout(timer);
  }
  return false;
}

async function startDiscord() {
  startupDiagnostics();

  if (!config.discord.token) {
    console.error('[Discord] ❌ DISCORD_TOKEN está vazio. Configure no painel do WispByte (Startup/Environment) ou no arquivo .env e reinicie.');
    process.exit(1);
  }

  await probeDiscordApi();

  console.log('[Bot] starting discord bot...');
  let loginSettled = false;
  const loginHeartbeat = setInterval(() => {
    if (loginSettled) return;
    console.error(`[Discord] ⚠️  ainda aguardando o gateway (${Math.round(process.uptime())}s)...`);
    console.error('[Discord]    Se continuar assim por minutos: token inválido/expirado (gere novo em discord.com/developers → Bot → Reset Token) ou o IP da hospedagem está com limite de conexões do Discord (429) por causa de reinícios seguidos (desligue o bot e espere 15–30 min).');
  }, 15000);
  try {
    await client.login(config.discord.token);
  } catch (err) {
    console.error('[Discord] ❌ login FALHOU:', err.message || err);
    console.error('[Discord]   Prováveis causas: token inválido/expirado, ou token de outra aplicação.');
    console.error('[Discord]   Correção: vá em discord.com/developers/applications → seu app → Bot → Reset Token → copie o token NOVO e atualize no WispByte.');
    process.exit(1);
  } finally {
    loginSettled = true;
    clearInterval(loginHeartbeat);
  }
}

if (require.main === module) {
  startDiscord();
}

module.exports = {
  client,
  commands,
  registerCommands,
  handleCommand,
  formatUptime,
  updatePresence,
  botDot,
  botText,
  serverDot,
  serverText,
};
