# 📦 Atualização de dependências — DiscoMine v1.0.2

O que mudou (dependências + patches pós-instalação):

| Dependência | Antes | Depois | Motivo |
|---|---|---|---|
| `minecraft-data` | 3.66.0 (travada) | ^3.113.0 | Traz dados PC até **26.1** (protocolo 775) e **1.21.11** (774), e dados Bedrock até **1.26.40** |
| `minecraft-protocol` | 1.47.0 (velha) | ^1.66.2 | Conhece os tipos novos (`registryEntryHolderSet`) do protocolo 1.19.4+ e 26.x |
| `protodef` (override) | 1.17.0 | 1.19.0 | Corrige o crash `Unknown parametrizable type: bitflags` em 1.21+ |
| `mineflayer` | 4.23.0 | ^4.37.1 | Versão nova, ainda lista só até 1.21.11 — ver patch abaixo |
| `mineflayer-pathfinder` | — | 2.4.5 | Fixada para compatibilidade com o mineflayer novo |
| `discord.js` / `dotenv` | — | mantidas | Não mudou nada que já funcionava |

## Patches automáticos (`postinstall` → `fix-versions.js`)

O `package.json` roda `node fix-versions.js` depois de todo `npm install`.
Ele aplica 2 correções no `node_modules` do mineflayer:

1. **`version.js`** → adiciona `26.1` e `26.1.2` à lista `testedVersions`.
   Sem isso o `createBot` recusa a versão com `unsupported protocol version: 26.1`.
2. **`plugins/time.js`** → no protocolo 26.x o pacote `update_time` mudou de formato
   (`{ age, time }` → `{ age, clockUpdates[] }`). O handler antigo crashava
   (`Cannot read properties of undefined`). O patch lê o clock `id 0` quando o
   campo `time` não existe — o bot não usa `bot.time`, então é só para não crashar.

## Testes feitos

- ✅ Todos os módulos carregam (discord.js, mineflayer, minecraft-protocol, minecraft-data, pathfinder)
- ✅ Protocolo compilado (serializer + deserializer, todos os estados): **56/56 OK** até 26.1.2
- ✅ `node_modules` ~493 MB
- ✅ **Teste ao vivo no `Hostingfire.aternos.me:45357` (Paper 26.1.1, protocolo 775):**
  - `LOGIN OK` → `SPAWN OK` (entidade `DiscoMineTeste`) → 12 ciclos de anti-AFK sem crash
  - Bot completo (`minecraft.js`): conectou, `server is empty, holding slot`,
    anti-AFK ativo, `connected: true`, parada limpa

## ⚠️ Importante

- **Versão do servidor:** use **26.1** no `.env` (`MC_SERVER_VERSION=26.1`).
  A 26.2 (protocolo 776) ainda não tem dados no `minecraft-data` — o bot não conecta nela.
- **Modo online:** se o Aternos estiver com `online-mode=true`, o bot precisa de
  conta premium (`MC_PASSWORD` + `MC_AUTH=microsoft`). Com modo offline, o bot
  entra com qualquer nome (`MC_USERNAME`).
- O Geyser continua funcionando para celular (Bedrock 1.26.0–1.26.40 já está nos dados).

## Como usar este pacote

1. Crie seu repositório no GitHub e suba **todos os arquivos deste .zip**
   (sem `node_modules` — o servidor instala sozinho).
2. No WispByte, o `npm install` do boot aplica o `package-lock.json` e roda o `fix-versions.js`.
3. O pacote traz um `.env` MODELO já com o IP/porta do Aternos — preencha os
   campos do Discord com os SEUS valores. **NÃO suba o `.env` para o repositório.**
4. ⚠️ O repositório original do autor tem o `.env` commitado (token do Discord
   exposto em repositório público). Se você usou algum token que apareça lá,
   **resete o token** no Discord Developer Portal.

---

# 🆕 v1.1 — Controle do Aternos pelo Discord

## O que mudou

| Item | Detalhe |
|---|---|
| **`aternos.js` (NOVO)** | Cliente da API não-oficial do Aternos: login (senha MD5 ou cookie), status, ligar, desligar, reiniciar, confirmar. Bypass de Cloudflare via `cloudscraper`. |
| **`index.js` (reescrito)** | Comandos novos: `/start` vira help, `/logserv`, `/stopserv`, `/resetserv`, `/logplayer`, `/stoplayer`, `/status` — tudo com bolinhas 🟢🟡🔴⚪. |
| **`minecraft.js`** | Adicionado `state.phase` ('idle' \| 'connecting' \| 'online' \| 'standby' \| 'reconnecting') para o `/status` saber se o bot crashou/reconectou. |
| **`config.js` / `.env`** | Novas variáveis: `ATERNOS_USER`, `ATERNOS_PASSWORD`, `ATERNOS_SERVER_ID`, `ATERNOS_SESSION`. |
| **`package.json`** | Adicionada dependência `cloudscraper@^4.6.0` (necessária para o acesso ao Aternos). |

## Comandos novos

- `/start` — help com todos os comandos
- `/logserv` — liga o servidor no Aternos
- `/stopserv` — desliga o servidor no Aternos
- `/resetserv` — reinicia o servidor (sem desligar e ligar de novo)
- `/logplayer` — coloca o bot no mapa
- `/stoplayer` — tira o bot do mapa
- `/status` — status do servidor + bot com bolinhas (🟢 sim, 🟡 esperando/crashou/reconectando, 🔴 não/desligado, ⚪ sem acesso)

## ⚠️ Importante sobre o Aternos

- O Aternos usa **Cloudflare**. Em IPs de datacenter (como o do WispByte), o **login por senha
  pode ser bloqueado** (403 / "Just a moment...").
- **Solução recomendada:** pegue o cookie `ATERNOS_SESSION` de um navegador logado em
  `aternos.org` (F12 → Application → Cookies) e coloque em `ATERNOS_SESSION` no `.env`.
  Com o cookie preenchido, o bot não precisa de senha.
- `ATERNOS_SERVER_ID` é o ID que aparece na URL do painel do servidor (aternos.org → Server).

## Testes feitos nesta versão

- ✅ Sintaxe OK em todos os arquivos (`node -c`)
- ✅ Fluxo completo do `aternos.js` contra servidor mock: token → login → servers → status → start → confirm → stop → restart → waitFor (**9/9**)
- ✅ Comandos do `index.js` testados com mock do Discord: help, status (online/offline/sem acesso), logplayer (já no mapa/conectando), stoplayer, logserv (ok + erro 403), stopserv, resetserv, comando desconhecido (**20 checks**)
