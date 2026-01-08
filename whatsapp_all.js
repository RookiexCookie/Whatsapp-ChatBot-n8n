 const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');

const { Boom } = require('@hapi/boom');

const qrcode = require('qrcode-terminal');

const axios = require('axios');

const pino = require('pino'); // Optional: Keeps logs clean


// --- CONFIGURATION ---

const N8N_WEBHOOK_URL = 'https://daysi-figgier-nonpleadingly.ngrok-free.dev/webhook-test/whatsapp-listener';

// ---------------------


async function connectToWhatsApp() {

    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');


    const sock = makeWASocket({

        auth: state,

        printQRInTerminal: true,

        logger: pino({ level: 'silent' }), // Hides the annoying "history" JSON logs

        defaultQueryTimeoutMs: undefined

    });


    sock.ev.on('connection.update', (update) => {

        const { connection, lastDisconnect, qr } = update;


        if (qr) qrcode.generate(qr, { small: true });


        if (connection === 'close') {

            const shouldReconnect = (lastDisconnect.error instanceof Boom)?.output?.statusCode !== DisconnectReason.loggedOut;

            console.log('Connection closed. Reconnecting...', shouldReconnect);

            if (shouldReconnect) connectToWhatsApp();

        } else if (connection === 'open') {

            console.log('--- BT-7274 WhatsApp Uplink (Baileys) Established ---');

        }

    });


    sock.ev.on('creds.update', saveCreds);


    sock.ev.on('messages.upsert', async ({ messages, type }) => {

        if (type !== 'notify') return;


        for (const msg of messages) {

            if (msg.key.fromMe || msg.key.remoteJid === 'status@broadcast') continue;


            const messageText = msg.message?.conversation || msg.message?.extendedTextMessage?.text;

            if (!messageText) continue;


            const sender = msg.pushName || "Unknown Pilot";

            const remoteJid = msg.key.remoteJid;


            console.log(`[LOG] Received from ${sender}: ${messageText}`);


            try {

                const payload = {

                    message: messageText,

                    sender: sender,

                    chat_id: remoteJid

                };


                // Add small delay to mimic human behavior

                await new Promise(r => setTimeout(r, 1000));


                console.log(`[DEBUG] Sending to n8n...`);

                const response = await axios.post(N8N_WEBHOOK_URL, payload);


                // FIX: Handle both JSON objects and Raw Text

                let replyText = "";

                if (typeof response.data === 'object') {

                    // If n8n sent JSON (e.g. {"output": "hi"}), extract the text

                    replyText = response.data.output || response.data.reply || response.data.message || JSON.stringify(response.data);

                } else {

                    // If n8n sent raw text

                    replyText = response.data;

                }


                console.log(`[DEBUG] n8n Response: ${replyText}`);


                if (replyText && String(replyText).trim().length > 0) {

                    await sock.sendMessage(remoteJid, { text: String(replyText) }, { quoted: msg });

                    console.log(`[LOG] Replied: ${replyText}`);

                } else {

                    console.log(`[WARN] n8n returned empty response.`);

                }


            } catch (error) {

                console.error(`[ERROR] Bridge failed: ${error.message}`);

                // Check if it's a 404 (Wrong URL)

                if (error.response && error.response.status === 404) {

                    console.error("Hint: Check your n8n Webhook URL. It might be set to 'telegram-listener' instead of 'whatsapp-listener'.");

                }

            }

        }

    });

}


connectToWhatsApp(); 