# 🚀 Guia completo: DiscoMine no WispByte

Guia passo a passo pra subir o bot **DiscoMine** no **WispByte** com o controle do **Aternos** pelo Discord.

---

## 🗺️ Como funciona

```mermaid
graph TD
    Jogador([Jogador Minecraft]) -->|entra / sai| Server[Minecraft Aternos]
    Wisp[WispByte] -->|1. Bot AFK segura o servidor| Server
    Wisp -->|2. Liga / desliga / reinicia| Aternos[Aternos API]
    Wisp <-->|3. Comandos e status| Discord[Discord]
    Admin([Você no Discord]) -->|/logserv /stopserv /resetserv /status...| Discord
```

---

## 🛠️ Passo 1: Criar o bot no Discord

1. Acesse [discord.com/developers/applications](https://discord.com/developers/applications) e clique em **New Application**.
2. Na aba **General Information**, copie o **Application ID** → é o seu `CLIENT_ID`.
3. Na aba **Bot**, clique em **Reset Token** e copie → é o seu `DISCORD_TOKEN`.
4. Na mesma aba, em **Privileged Gateway Intents**, ative:
   - `Presence Intent`
   - `Server Members Intent`
   - `Message Content Intent`
5. Na aba **OAuth2 → URL Generator**:
   - Scopes: `bot` + `applications.commands`
   - Permissões: `Send Messages`, `Use Slash Commands`, `Embed Links`, `Read Message History`
   - Copie a URL gerada e abra no navegador pra convidar o bot pro seu servidor.

---

## 🔑 Passo 2: IDs do Discord

1. Ative o **Modo Desenvolvedor** no Discord (Configurações → Avançado → Modo Desenvolvedor).
2. Clique com o botão direito no ícone do servidor → **Copiar ID do Servidor** → é o `GUILD_ID`.
3. *(Opcional)* Clique com o botão direito num canal de texto → **Copiar ID do Canal** → é o `STATUS_CHANNEL_ID` (notificações automáticas do bot).

---

## ☁️ Passo 3: Criar o servidor no WispByte

1. Acesse [wispbyte.com](https://wispbyte.com) → **Client Panel**.
2. **Create Server** → escolha o egg **Node.js** → plano grátis.
3. Aguarde o status ficar **Active**.

---

## 📤 Passo 4: Subir os arquivos

1. No painel do WispByte, abra **Files** (gerenciador de arquivos).
2. Suba **todos** os arquivos do .zip **menos** `node_modules` e sem o seu `.env` com segredos:

```
index.js
minecraft.js
aternos.js
config.js
fix-versions.js
package.json
package-lock.json
.env.example
```

> O WispByte roda `npm install` sozinho no boot e o `fix-versions.js` aplica os patches de versão automaticamente.

---

## ⚙️ Passo 5: Variáveis de ambiente

No WispByte: aba **Startup** (ou Environment Variables). Adicione:

| Variável | Descrição | Exemplo |
| :--- | :--- | :--- |
| `DISCORD_TOKEN` | Token do bot do Discord | `MTI...` |
| `CLIENT_ID` | ID da aplicação | `123456789012345678` |
| `GUILD_ID` | ID do seu servidor Discord | `987654321098765432` |
| `MC_SERVER_IP` | Endereço do servidor Aternos | `Hostingfire.aternos.me` |
| `MC_SERVER_PORT` | Porta do servidor Aternos | `45357` |
| `MC_USERNAME` | Nome do bot no Minecraft | `DiscoMineAFK` |
| `MC_PASSWORD` | Senha da conta premium (vazio = offline) | *(vazio)* |
| `MC_AUTH` | `offline` ou `microsoft` | `offline` |
| `MC_SERVER_VERSION` | Versão do servidor (vazio = auto-detecta) | `26.1` |
| `STATUS_CHANNEL_ID` | *(opcional)* Canal de notificações | `112233445566778899` |
| `ATERNOS_USER` | Login da conta **dona** do Aternos | `godblach` |
| `ATERNOS_PASSWORD` | Senha da conta do Aternos | *(sua senha)* |
| `ATERNOS_SERVER_ID` | ID do servidor (URL do painel Aternos → Server) | `abc123` |
| `ATERNOS_SESSION` | *(opcional)* Cookie `ATERNOS_SESSION` | `eyJ...` |

**Start Command:** `node index.js`

---

## ⚠️ Passo 6: Aternos bloqueado pelo Cloudflare? (⚪ sem acesso)

Se o `/status` mostrar `⚪ sem acesso` ou `/logserv` falhar com erro de Cloudflare/403:

1. Abra `aternos.org` **logado** na conta dona do servidor.
2. Abra o DevTools (**F12**) → **Application** → **Cookies** → `https://aternos.org`.
3. Copie o valor do cookie **`ATERNOS_SESSION`**.
4. Cole em `ATERNOS_SESSION` no WispByte e reinicie o bot.
5. Pronto: o bot passa a usar o cookie direto e não depende mais do login por senha.

---

## 🚀 Passo 7: Ligar e testar

1. Vá na aba **Console** do WispByte e clique em **Start**.
2. Você vai ver no log:
   - `npm install` rodando (instala as dependências)
   - `[Discord] logged in as ...`
   - `[Discord] slash commands registered!`
   - `[Bot] starting bot...`
3. No Discord, teste:
   - `/status` → deve mostrar as bolinhas
   - `/logserv` → liga o servidor Aternos
   - `/logplayer` → bot entra no mapa

---

## 🎮 Referência de comandos

| Comando | O que faz |
| :--- | :--- |
| `/start` | Ajuda com todos os comandos + significado das bolinhas |
| `/logserv` | 🟢 Liga o servidor no Aternos (espera ficar online) |
| `/stopserv` | 🔴 Desliga o servidor no Aternos |
| `/resetserv` | 🔄 Reinicia o servidor (1 comando só) |
| `/logplayer` | 🤖 Coloca o bot no mapa (segura o servidor acordado) |
| `/stoplayer` | 🚪 Tira o bot do mapa |
| `/status` | 📊 Status do servidor + bot, com 🟢🟡🔴⚪ |

---

## 🛠️ Problemas comuns

### ❌ Os slash commands não aparecem
- Verifique se o convite incluiu o scope `applications.commands`. Se não, remova o bot do servidor e convide de novo com os dois scopes marcados.

### ❌ O bot não conecta no Minecraft (ECONNREFUSED / timeout)
- Confira `MC_SERVER_IP` e `MC_SERVER_PORT`.
- Se o servidor estava **dormindo**, a primeira tentativa pode dar timeout — o bot tem reconexão automática e entra quando o servidor acordar.

### ❌ `Error: "Disallowed Intents"`
- No Developer Portal → Bot → ative `Presence`, `Server Members` e `Message Content`.

### ❌ `unsupported protocol version` ao conectar
- Confira `MC_SERVER_VERSION`. Use `26.1` ou deixe vazio (auto-detecta).
- Os patches do `fix-versions.js` são aplicados pelo `postinstall` — se o erro continuar, rode `npm install` de novo no console do WispByte.
- **Servidor 26.2?** As bibliotecas do bot (minecraft-data) ainda só têm dados de protocolo até **26.1**. Se o seu servidor Aternos estiver em 26.2, vá no painel do Aternos → **Software → Versão** e troque para **26.1** (o Geyser continua funcionando normalmente).

### ❌ O bot trava em `[Bot] starting discord bot...` (não loga no Discord)
- Confira o `DISCORD_TOKEN`: gere um **novo** token em discord.com/developers/applications → seu app → Bot → **Reset Token** e atualize no .env / Startup do WispByte.
- Se o token está certo, o IP da hospedagem pode estar com **limite de conexões do Discord (429)** por causa de vários reinícios seguidos. **Desligue o bot no WispByte e espere 15–30 minutos sem reiniciar**, depois ligue de novo.

### ❌ `MC_SERVER_PORT inválido` (ex.: 453578)
- Você digitou a porta com um número a mais. A porta do Aternos é **45357** — confira o valor no `.env` da WispByte (gerenciador de arquivos → `/home/container/.env`) e na aba **Startup**.

### ❌ Avisos `EBADENGINE ... required: node >=22` no boot
- O container da WispByte está em Node 19, mas as bibliotecas do Minecraft pedem Node 22+. Se der pra trocar a **imagem Docker** do servidor na WispByte (ex.: `node:22`), faça. Se não der, o bot normalmente ainda funciona — os avisos são só de compatibilidade.

### ❌ `/status` mostra ⚪ sem acesso ao Aternos
- Veja o **Passo 6** (cookie `ATERNOS_SESSION`).
