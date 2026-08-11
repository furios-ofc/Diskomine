# DiscoMine 🎮

Bot do **Discord** que segura seu servidor **Minecraft** do **Aternos** acordado 24/7 (AFK) e deixa você **ligar, desligar e reiniciar o servidor direto pelo Discord** — sem precisar logar no painel do Aternos nem dividir a senha com ninguém. Hospedado no **WispByte**.

---

## ✨ O que ele faz

| Função | Comando |
|---|---|
| 🛠️ Mostra todos os comandos (ajuda) | `/start` |
| 🟢 Liga o servidor no Aternos | `/logserv` |
| 🔴 Desliga o servidor no Aternos | `/stopserv` |
| 🔄 Reinicia o servidor (sem desligar e ligar de novo) | `/resetserv` |
| 🤖 Coloca o bot no mapa (segura o servidor acordado) | `/logplayer` |
| 🚪 Tira o bot do mapa | `/stoplayer` |
| 📊 Status do servidor + bot com bolinhas | `/status` |

### As bolinhas 🟢🟡🔴⚪

| Bolinha | Significado |
|---|---|
| 🟢 | sim / online / no mapa |
| 🟡 | começou, esperando, ou crashou/reconectando |
| 🔴 | não / desligado / fora do mapa |
| ⚪ | sem acesso ao Aternos |

---

## 🎮 Comandos em detalhe

- **`/start`** — vira um *help*: mostra todos os comandos e o que cada bolinha significa.
- **`/logserv`** — manda o Aternos ligar o servidor e espera ele ficar online (1 a 3 min). Depois é só usar `/logplayer`.
- **`/stopserv`** — tira o bot do mapa e desliga o servidor no Aternos.
- **`/resetserv`** — reinicia o servidor no Aternos em um comando só (sem desligar e ligar de novo).
- **`/logplayer`** — conecta o bot AFK no servidor. Ele fica segurando o servidor acordado; quando um jogador de verdade entra, o bot sai sozinho pra economizar recursos e volta quando esvaziar.
- **`/stoplayer`** — desconecta o bot do mapa manualmente.
- **`/status`** — mostra se o servidor está ligado e se o bot está no mapa, com bolinhas e tempo online.

O bot também manda **notificações automáticas** no canal configurado (`STATUS_CHANNEL_ID`) quando entra no mapa, é expulso, cai/reconecta ou sai.

---

## 🚀 Setup rápido (WispByte)

> Guia completo passo a passo: **[WISPBYTE_SETUP.md](WISPBYTE_SETUP.md)**

1. **Crie o bot no Discord** em [discord.com/developers/applications](https://discord.com/developers/applications)
   - Copie o **token** (`DISCORD_TOKEN`) e o **Client ID** (`CLIENT_ID`)
   - Ative os intents: `Presence`, `Server Members`, `Message Content`
   - Convide com `bot` + `applications.commands`
2. **Pegue o ID do seu servidor** (`GUILD_ID`) com o Discord em modo desenvolvedor
3. **Suba os arquivos no WispByte** (sem `node_modules` — ele instala sozinho)
4. **Configure as variáveis de ambiente** (veja a tabela abaixo)
5. **Start Command**: `node index.js`

### Variáveis de ambiente

| Variável | Obrigatória? | Descrição |
|---|---|---|
| `DISCORD_TOKEN` | ✅ | Token do bot do Discord |
| `CLIENT_ID` | ✅ | ID da aplicação do bot |
| `GUILD_ID` | ✅ | ID do seu servidor do Discord |
| `MC_SERVER_IP` | ✅ | Endereço do seu servidor Aternos (ex.: `Hostingfire.aternos.me`) |
| `MC_SERVER_PORT` | ✅ | Porta do servidor (ex.: `45357`) |
| `MC_USERNAME` | ✅ | Nome do bot no Minecraft |
| `MC_PASSWORD` | – | Senha da conta premium (vazio = offline/cracked) |
| `MC_AUTH` | – | `offline` (padrão) ou `microsoft` |
| `MC_SERVER_VERSION` | – | Versão do servidor (ex.: `26.1`). Vazio = auto-detecta |
| `STATUS_CHANNEL_ID` | – | Canal do Discord para notificações automáticas |
| `ATERNOS_USER` | – | Login da conta **dona** do servidor no Aternos |
| `ATERNOS_PASSWORD` | – | Senha da conta do Aternos |
| `ATERNOS_SERVER_ID` | – | ID do servidor (o número que aparece na URL de aternos.org → Server) |
| `ATERNOS_SESSION` | – | Cookie `ATERNOS_SESSION` (veja abaixo) |

### ⚠️ Sobre o Aternos (importante)

- Para usar `/logserv`, `/stopserv` e `/resetserv`, o bot precisa da conta **dona** do servidor
  (`ATERNOS_USER` + `ATERNOS_PASSWORD`) ou do cookie `ATERNOS_SESSION`.
- O Aternos usa proteção **Cloudflare**. Em alguns lugares (IP de datacenter/hospedagem),
  o login por senha é bloqueado. Se o `/status` mostrar `⚪ sem acesso`, faça isso:
  1. Entre em `aternos.org` no navegador **logado** na conta do servidor.
  2. Abra o DevTools (F12) → aba **Application/Application Storage** → Cookies → `https://aternos.org`.
  3. Copie o valor do cookie **`ATERNOS_SESSION`** e coloque em `ATERNOS_SESSION` no WispByte.
  4. Reinicie o bot. Pronto — ele usa o cookie direto, sem precisar de senha.

---

## 📁 Estrutura do projeto

```
DiscoMine/
├── index.js          ← Bot do Discord + comandos (slash commands)
├── minecraft.js      ← Bot AFK (mineflayer) + detecção de jogadores
├── aternos.js        ← Controle do Aternos (ligar/desligar/reiniciar)
├── config.js         ← Lê as variáveis de ambiente
├── fix-versions.js   ← Patch automático pós-instalação (versões 26.x)
├── package.json      ← Dependências
├── .env.example      ← Modelo de .env
├── LICENSE           ← GNU GPLv3
└── WISPBYTE_SETUP.md ← Guia completo de hospedagem
```

---

## 🏠 Rodando localmente (teste)

```bash
npm install
cp .env.example .env   # edite com seus valores
npm start
```

---

## 📄 Licença

GNU General Public License v3.0 — veja [LICENSE](LICENSE).

---

*DiscoMine • Bot AFK + controle do Aternos pelo Discord (Discord.js + Mineflayer)*
