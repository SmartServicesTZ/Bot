require('http').createServer((req,res)=>{res.end('Mlinzi Bot yuko ONLINE')}).listen(process.env.PORT || 3000);
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const pino = require('pino');

let antilink = false;
let antimatusi = false;
let welcome = false;
let warns = {};

const matusi = ['mjinga','mpumbavu','kuma','mkundu','malaya','tombwa','shenzi'];

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: ['Mlinzi Bot', 'Chrome', '1.0']
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      console.log('=== SCAN HII QR KWA WHATSAPP YA BOT ===');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('Imekatika, inajaribu tena...');
      if (shouldReconnect) startBot();
    } else if (connection === 'open') {
      console.log('Mlinzi Bot yuko ONLINE!');
    }
  });

  sock.ev.on('messages.upsert',
