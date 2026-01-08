# WhatsApp AI Bot with n8n — Complete Setup Guide

---

## Table of Contents
1. [Installation & Setup](#installation--setup)
2. [Understanding the Architecture](#understanding-the-architecture)
3. [Using whats.json Workflow](#using-whatsjson-workflow)
4. [WhatsApp Bot Modes](#whatsapp-bot-modes)
5. [Capturing & Whitelisting User IDs](#capturing--whitelisting-user-ids)
6. [Running Your Bot](#running-your-bot)

---

## Installation & Setup

### Step 1️⃣: Install Docker

Download and install **Docker** on your machine from [https://www.docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)

---

### Step 2️⃣: Run n8n Using Docker

Open your terminal and run the following commands:

```bash
docker pull n8nio/n8n
```

```bash
docker run -it --rm \
-p 5678:5678 \
-v ~/.n8n:/home/node/.n8n \
n8nio/n8n
```

You can also manage n8n using:

```bash
docker start n8n
docker stop n8n
```

Once running, access n8n in your browser at:

**👉 [http://localhost:5678](http://localhost:5678/)**

---

### Step 3️⃣: Set Up Your n8n Account

Follow the on-screen instructions to create and configure your n8n account.

---

### Step 4️⃣: Install Node.js & Required Packages

1. Download and install **Node.js** (includes npm) from [https://nodejs.org/](https://nodejs.org/)
2. Open your terminal and install the required packages:

```bash
npm install @whiskeysockets/baileys @hapi/boom qrcode-terminal axios pino
```

---

### Step 5️⃣: Set Up OpenRouter Account

1. Create an account at [OpenRouter.ai](https://openrouter.ai)
2. Generate your API key
3. In n8n, add your OpenRouter credentials:
   - Go to **Credentials** → **Create New** → **OpenRouter API**
   - Paste your API key
   - Save the credentials

---

### Step 6️⃣: Import the Workflow into n8n

1. In n8n, click **+ New Workflow**
2. Click the **Menu (⋮)** → **Import from JSON**
3. Select the `whats.json` file from this directory
4. The workflow will load with all connections configured

---

## Understanding the Architecture

This WhatsApp AI Bot uses **n8n** as the orchestration engine and **Baileys** (WhatsApp API) as the messaging layer.

### How It Works:

```
┌─────────────────────────────────────────────────────────────┐
│                    USER SENDS MESSAGE                        │
│                    (WhatsApp Client)                         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ↓
         ┌─────────────────────────────────┐
         │   whatsapp.js or whatsapp_all.js │
         │    (Baileys Connection Layer)    │
         └────────────┬────────────────────┘
                      │
                      ↓
              ┌───────────────────┐
              │  n8n Webhook      │
              │ (whatsapp-listener)│
              └────────┬──────────┘
                       │
                       ↓
         ┌─────────────────────────────┐
         │     n8n Workflow            │
         │ (whats.json - orchestration)│
         └────────────┬────────────────┘
                      │
                      ↓
         ┌─────────────────────────────┐
         │   OpenRouter AI Model       │
         │   (LLM Processing)          │
         └────────────┬────────────────┘
                      │
                      ↓
         ┌─────────────────────────────┐
         │    Response Back to n8n     │
         │   (AI Generated Reply)      │
         └────────────┬────────────────┘
                      │
                      ↓
         ┌─────────────────────────────┐
         │   whatsapp.js/whatsapp_all  │
         │   (Baileys Send Message)    │
         └────────────┬────────────────┘
                      │
                      ↓
       ┌──────────────────────────────────┐
       │  USER RECEIVES AI RESPONSE       │
       │  (WhatsApp Client)               │
       └──────────────────────────────────┘
```

---

## Using whats.json Workflow

### What is whats.json?

`whats.json` is your **n8n workflow configuration** that defines:
- How incoming messages are received
- Which AI model processes the messages
- Memory management for conversation context
- Response formatting back to WhatsApp

### Workflow Components Explained:

1. **Webhook Trigger (WhatsApp)**
   - Listens for incoming messages from WhatsApp bot
   - Receives: `message`, `sender`, `chat_id`
   - Endpoint: `/whatsapp-listener`

2. **OpenRouter Chat Model**
   - Connects to OpenRouter API
   - Uses the model: `arcee-ai/trinity-mini:free` (or any model you choose)
   - Requires OpenRouter credentials

3. **Simple Memory**
   - Maintains conversation history per user
   - Uses `sender` as the session identifier
   - Context window: 10 messages (adjustable)
   - Enables the bot to remember conversation context

4. **AI Agent**
   - Orchestrates the LLM with memory
   - Receives user message
   - Combines with conversation history
   - Generates intelligent responses
   - System prompt: `"You are BT-7274. You are communicating via WhatsApp secure uplink. Keep responses concise and tactical."`

5. **Respond to Webhook**
   - Sends the AI response back to the WhatsApp bot
   - Returns response in JSON format: `{ "output": "response text" }`

### How to Customize the Workflow:

- **Change the AI Personality**: Click **AI Agent** → Edit the system message
- **Change the AI Model**: Click **OpenRouter Chat Model** → Select a different model
- **Adjust Memory**: Click **Simple Memory** → Modify context window length
- **Change Response Format**: Click **Respond to Webhook** → Modify the response body

---

## WhatsApp Bot Modes

You have two modes of operation depending on security needs:

### Mode 1: whatsapp_all.js (No Restrictions)

**Use Case:** Testing, public bots, or no security concerns

**Features:**
- ✅ Responds to **all incoming messages**
- ✅ No whitelist restrictions
- ✅ Anyone who messages will get a response
- ✅ Simpler setup and testing

**Command to Run:**
```bash
node whatsapp_all.js
```

**When to Use:**
- During development and testing
- Public bots that should respond to anyone
- Testing AI responses quickly

---

### Mode 2: whatsapp.js (Whitelisted Users Only)

**Use Case:** Production, security-conscious, or restricted access

**Features:**
- 🔒 Responds **only to whitelisted user IDs**
- 🔒 All other users are silently ignored
- 🔒 Secure and controlled access
- 🔒 Requires setup to add user IDs

**Command to Run:**
```bash
node whatsapp.js
```

**When to Use:**
- Production deployments
- Private bots for specific users
- Enterprise/business applications
- When you want to control who can interact with the bot

**Key Difference:**
```javascript
// In whatsapp.js - Only these IDs get responses:
const ALLOWED_IDS = [
  "918010626262@s.us",      // Example: Indian number
  "919876543210@s.us",      // Example: Another user
];

// Messages from anyone else are silently ignored
if (!ALLOWED_IDS.includes(remoteJid)) {
    continue;  // Skip processing for unauthorized users
}

// In whatsapp_all.js - No restrictions:
// All messages are processed immediately
```

---

## Capturing & Whitelisting User IDs

### Understanding the ID Format

WhatsApp IDs follow this pattern:
```
<PHONE_NUMBER>@s.us     (for individual users)
<GROUP_ID>@g.us         (for groups)
```

**Example:**
```
918010626262@s.us       (India phone: +91-8010626262)
4731234567@s.us         (US phone: +1-4731234567)
120363045678-1234@g.us  (Group ID)
```

### Step 1: Run the ID Scanner

The `scan_id.js` tool captures incoming message IDs in real-time.

**How to Run:**
```bash
node scan_id.js
```

**What You'll See:**
```
--- ECHO SCANNER ACTIVE ---
1. Ask the person (or Group) you want to whitelist to send "Hi"
2. OR send a message to them from your phone
3. Watch the terminal for their ID

>>> TARGET IDENTIFIED <<<
NAME:    John Doe
MESSAGE: "Hi"
ID:      918010626262@s.us     <---- COPY THIS ID
-------------------------
```

### Step 2: Copy the ID

When a person sends a message, the scanner displays their ID in the format `XXXXX@s.us`. Copy this exact ID.

### Step 3: Add to Whitelist

Open `whatsapp.js` and add the ID to the `ALLOWED_IDS` array:

```javascript
const ALLOWED_IDS = [
    "918010626262@s.us",      // John Doe
    "919876543210@s.us",      // Jane Smith
    "4731234567@s.us",        // Mike (US)
];
```

### Step 4: Save and Restart

Save the file and restart the bot:
```bash
node whatsapp.js
```

Now only these whitelisted users will get responses from your bot!

---

## Running Your Bot

### Prerequisites:
- ✅ n8n running on `http://localhost:5678`
- ✅ n8n workflow (whats.json) imported and activated
- ✅ OpenRouter API key configured in n8n
- ✅ Node.js packages installed
- ✅ Whitelist configured (if using whatsapp.js)

### Complete Startup Sequence:

**Terminal 1 - n8n (Already Running):**
```bash
docker run -it --rm \
-p 5678:5678 \
-v ~/.n8n:/home/node/.n8n \
n8nio/n8n
```

**Terminal 2 - WhatsApp Bot:**

For public/testing mode:
```bash
node whatsapp_all.js
```

Or for whitelisted mode:
```bash
node whatsapp.js
```

### What Happens When You Run:

1. **QR Code Display**
   - A QR code appears in the terminal
   - Scan with your phone's WhatsApp camera
   - Your account authenticates

2. **Connection Confirmation**
   ```
   --- BT-7274 WhatsApp Uplink (Baileys) Established ---
   [SECURITY] Whitelist Active. Authorized IDs: 3
   ```

3. **Message Flow**
   - User sends message in WhatsApp
   - Terminal shows: `[AUTHORIZED] Received from John Doe: Hello`
   - Message sent to n8n webhook
   - AI processes and generates response
   - Response returned to WhatsApp
   - Terminal shows: `[LOG] Replied: <AI Response>`

### Troubleshooting:

**Problem: "Connection closed. Reconnecting..."**
- Your session expired. Scan the QR code again.

**Problem: "Bridge failed: 404"**
- Check your n8n webhook URL in the bot file
- Verify the workflow is active in n8n

**Problem: "n8n returned empty response"**
- Your workflow is not properly configured
- Verify OpenRouter credentials are added
- Check that all connections are linked in the workflow

**Problem: Message received but no response**
- If using `whatsapp.js`: User ID not in whitelist (run `scan_id.js`)
- If using `whatsapp_all.js`: Check n8n logs for workflow errors

---

## Summary

| Component | Purpose |
|-----------|---------|
| **whats.json** | n8n workflow that processes AI responses |
| **whatsapp.js** | Secure bot (whitelisted users only) |
| **whatsapp_all.js** | Open bot (responds to everyone) |
| **scan_id.js** | Tool to capture user IDs for whitelisting |
| **OpenRouter** | AI/LLM provider |
| **n8n** | Workflow orchestration & automation |

---

✅ Your WhatsApp AI Bot is now ready for deployment!