import pkg from 'gamedig';
const GameDig = pkg; // CommonJS импорт для gamedig
import express from 'express';
import ping from 'ping';
import TelegramBot from 'node-telegram-bot-api';
import axios from 'axios';

const app = express();

// === Telegram Bot ===
const token = '8755615121:AAGzXB_N2XgMjiF4OgJ97etrMdhSM1pdyBg';
const bot = new TelegramBot(token, { polling: true });

// Приветственное сообщение при /start
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  bot.sendMessage(chatId, `🎮 Добро пожаловать в SEV4A – ЗАПРЕТНУЮ ЗОНУ!\n\nХотите узнать текущий статус серверов CS:GO?\n💥 Просто напишите любое сообщение, и система мгновенно покажет, кто онлайн, а кто спрятался в тени.`);
});

// Ответ на любое другое сообщение — статус серверов
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  if (msg.text && msg.text !== '/start') {
    try {
      const response = await axios.get('http://localhost:3000/status');
      const data = response.data;

      let reply = '🎮 Статус серверов SEV4A:\n\n';
      for (const [name, info] of Object.entries(data)) {
        reply += `${name}\n` +
                 `Статус: ${info.online ? 'ONLINE 🟢' : 'OFFLINE 🔴'}\n` +
                 `Игроки: ${info.players !== null ? info.players + ' / ' + info.maxPlayers : '-'}\n` +
                 `Карта: ${info.map ?? '-'}\n` +
                 `Ping: ${info.ping ?? '-'}ms\n` +
                 `Connect: ${info.connect}\n\n`;
      }

      bot.sendMessage(chatId, reply);
    } catch (err) {
      bot.sendMessage(chatId, 'Ошибка при получении статуса серверов: ' + err.message);
    }
  }
});

// === Мониторинг серверов ===
const servers = [
  { name: "SEV4A.NET | Danger Zone РФ [1]", host: "80.76.32.56", port: 27222 },
  { name: "SEV4A.NET | Danger Zone РФ [2]", host: "46.174.54.244", port: 27222 },
  { name: "SEV4A.NET | Danger Zone РФ [3]", host: "46.174.54.244", port: 27223 }
];

let serverStatus = {};

async function checkServer(server) {
  try {
    const state = await GameDig.query({ type: 'csgo', host: server.host, port: server.port });
    serverStatus[server.name] = {
      online: true,
      players: state.players.length,
      maxPlayers: state.maxplayers,
      map: state.map,
      ping: state.ping,
      connect: `${server.host}:${server.port}`
    };
  } catch {
    try {
      const res = await ping.promise.probe(server.host);
      serverStatus[server.name] = {
        online: res.alive,
        players: null,
        maxPlayers: null,
        map: null,
        ping: res.time,
        connect: `${server.host}:${server.port}`
      };
    } catch {
      serverStatus[server.name] = { online: false, players: null, maxPlayers: null, map: null, ping: null, connect: `${server.host}:${server.port}` };
    }
  }
}

async function checkAllServers() {
  for (const server of servers) await checkServer(server);
}

setInterval(checkAllServers, 15000);
checkAllServers();

// === Веб-интерфейс ===
app.get('/', (req, res) => {
  res.send('Мониторинг запущен. Перейди на /status для JSON статуса серверов.');
});

app.get('/status', (req, res) => res.json(serverStatus));

app.listen(3000, () => console.log("Мониторинг запущен на http://localhost:3000"));