// --- ECHO SCANNER: CAPTURE INCOMING IDs ---
const BaileysLib = require('@whiskeysockets/baileys');
const pino = require('pino');

// Safe Imports
const makeWASocket = BaileysLib.default?.default || BaileysLib.default || BaileysLib;
const useMultiFileAuthState = BaileysLib.useMultiFileAuthState || BaileysLib.default?.useMultiFileAuthState;

async function startEchoScan() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');

    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true,
        logger: pino({ level: 'silent' }),
    });

    console.log('\n--- ECHO SCANNER ACTIVE ---');
    console.log('1. Ask the person (or Group) you want to whitelist to send "Hi"');
    console.log('2. OR send a message to them from your phone');
    console.log('3. Watch the terminal for their ID\n');

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;

        for (const msg of messages) {
            // Ignore status updates
            if (msg.key.remoteJid === 'status@broadcast') continue;

            // Get the ID and Name
            const remoteJid = msg.key.remoteJid;
            const userName = msg.pushName || "Unknown User";
            const messageContent = msg.message?.conversation || msg.message?.extendedTextMessage?.text || "[Media/Other]";

            console.log('\n>>> TARGET IDENTIFIED <<<');
            console.log(`NAME:    ${userName}`);
            console.log(`MESSAGE: "${messageContent}"`);
            console.log(`ID:      ${remoteJid}`);  // <--- COPY THIS FOR YOUR WHITELIST
            console.log('-------------------------');
        }
    });

    sock.ev.on('creds.update', saveCreds);
}

startEchoScan();