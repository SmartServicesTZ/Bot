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

  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (let msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;
      const jid = msg.key.remoteJid;
      if (!jid.endsWith('@g.us')) continue;
      const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
      const sender = msg.key.participant || msg.key.remoteJid;

      // Amri za Admin
      if (text.startsWith('!')) {
        const cmd = text.split(' ')[0].toLowerCase();
        if (cmd === '!antilink') {
          antilink = text.includes('on');
          await sock.sendMessage(jid, { text: antilink ? 'Antilink imewashwa ✅ Link zote zitafutwa.' : 'Antilink imezimwa ❌' });
        }
        if (cmd === '!antimatusi') {
          antimatusi = text.includes('on');
          await sock.sendMessage(jid, { text: antimatusi ? 'Antimatusi imewashwa ✅' : 'Antimatusi imezimwa ❌' });
        }
        if (cmd === '!welcome') {
          welcome = text.includes('on');
          await sock.sendMessage(jid, { text: welcome ? 'Welcome imewashwa ✅' : 'Welcome imezimwa ❌' });
        }
        if (cmd === '!rules') {
          await sock.sendMessage(jid, { text: '📋 SHERIA ZA GROUP:\n1. Hakuna link\n2. Hakuna matusi\n3. Heshimu wote\nUkivunja mara 3 unatolewa.' });
        }
        if (cmd === '!warn') {
          await sock.sendMessage(jid, { text: '⚠️ Onyo! Tafadhali fuata sheria za group.' });
        }
        if (cmd === '!kick') {
          const mentioned = msg.message.extendedTextMessage?.contextInfo?.mentionedJid;
          if (mentioned && mentioned[0]) {
            await sock.groupParticipantsUpdate(jid, [mentioned[0]], 'remove');
          }
        }
        continue;
      }

      // Antilink
      if (antilink && (text.includes('http://') || text.includes('https://') || text.includes('wa.me/') || text.includes('chat.whatsapp.com'))) {
        await sock.sendMessage(jid, { delete: msg.key });
        await sock.sendMessage(jid, { text: 'Link hairuhusiwi hapa, ukirudia unatolewa' });
        warns[sender] = (warns[sender] || 0) + 1;
        if (warns[sender] >= 3) {
          await sock.groupParticipantsUpdate(jid, [sender], 'remove');
          warns[sender] = 0;
        }
      }

      // Antimatusi
      if (antimatusi && matusi.some(m => text.toLowerCase().includes(m))) {
        await sock.sendMessage(jid, { text: '⚠️ Matusi hayaruhusiwi hapa!' });
      }
    }
  });

  sock.ev.on('group-participants.update', async (update) => {
    if (!welcome) return;
    if (update.action === 'add') {
      for (let p of update.participants) {
        await sock.sendMessage(update.id, { text: `Karibu sana @${p.split('@')[0]} kwenye group! 🎉 Soma sheria kwa kuandika !rules` , mentions: [p] });
      }
    }
  });
}

startBot();
