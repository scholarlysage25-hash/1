const express = require("express");
const bodyParser = require("body-parser");
const axios = require("axios");
const path = require("path");
const fs = require("fs"); 
const app = express();
const port = 3000;

app.use(bodyParser.json());
app.use(express.static(__dirname));

// --- KEYS ---
const TOKEN = "EAAUCh8fiUQgBQaAPGNjdRpZAPlV48LaSGq3AFqfjKzGPC5aSAvYpiEeFaXMoe893O6fdRnl9z89Y0JBdIAjjyjxQyCq5q3aDsZAyCiUpFaZAzqzQ2ER4bOAyylcOQvyZCQ6r5MkQhDFvWDsHTjZBj7LriLE4CV7agQ4dwzdd3FtQ8pu7yEvBEqKSCfu8DTiZBjUK1cFY8Szott8Weha70R3psi4M8jvJpLX97PipunBrzHIRSDxso8gvf3kwa1M7ZByEkep9jtksJJyh4tKOkRXHAZDZD".trim(); 
const PHONE_ID = "882705404931525".trim(); 
const VERIFY_TOKEN = "imphal_secret_pass";

app.get("/", (req, res) => {
  const filePath = path.join(__dirname, "dashboard.html");
  if (fs.existsSync(filePath)) res.sendFile(filePath);
  else res.send(`<h1>Error: dashboard.html missing</h1>`);
});

app.get("/webhook", (req, res) => {
  if (req.query["hub.mode"] === "subscribe" && req.query["hub.verify_token"] === VERIFY_TOKEN) {
    console.log("✅ WEBHOOK VERIFIED");
    res.status(200).send(req.query["hub.challenge"]);
  } else {
    console.log("❌ VERIFICATION FAILED");
    res.sendStatus(403);
  }
});

// --- X-RAY MESSAGE HANDLER ---
app.post("/webhook", async (req, res) => {
  console.log("\n🔔 ----------- INCOMING WEBHOOK ----------- 🔔");
  
  // 1. PRINT THE RAW DATA (This tells us what the brain sees)
  // console.log(JSON.stringify(req.body, null, 2)); 

  let body = req.body;

  if (body.object) {
    if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages) {
      // IT IS A MESSAGE
      let msg = body.entry[0].changes[0].value.messages[0];
      let from = msg.from; 
      let type = msg.type;
      let text = "";

      // Handle different message types
      if (type === "text") {
        text = msg.text.body.toLowerCase();
      } else if (type === "button") {
        text = msg.button.text.toLowerCase(); // For button clicks
      } else if (type === "interactive") {
        text = msg.interactive.button_reply.id.toLowerCase(); // For list/buttons
      }

      console.log(`📩 TYPE: ${type}`);
      console.log(`📩 FROM: ${from}`);
      console.log(`📩 TEXT DETECTED: "${text}"`);

      // Filter out test button
      if (from === "16315551181") {
        console.log("⚠️ Ignoring Facebook Test Message.");
        res.sendStatus(200);
        return;
      }

      // BRAIN LOGIC
      if (text.includes("hi") || text.includes("hello")) {
        await reply(from, "👋 Welcome to Imphal Study Center!\n\nOptions:\n1. Price\n2. Book");
      } else if (text.includes("price") || text.includes("rate")) {
        await reply(from, "💰 Daily: ₹99 | Weekly: ₹599 | Monthly: ₹1199");
      } else {
        console.log("❓ Bot didn't understand, sending default reply.");
        await reply(from, "Type 'Hi' to see options.");
      }
    } else if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.statuses) {
      // IT IS A STATUS UPDATE (Sent, Delivered, Read)
      let status = body.entry[0].changes[0].value.statuses[0].status;
      console.log(`ℹ️ Status Update: Message ${status}`);
    } else {
      console.log("⚠️ Unknown Webhook Packet Structure");
    }
    res.sendStatus(200);
  } else {
    res.sendStatus(404);
  }
});

async function reply(to, text) {
  try {
    console.log(`📤 Replying to ${to}...`);
    await axios({
      method: "POST",
      url: `https://graph.facebook.com/v17.0/${PHONE_ID}/messages`,
      headers: { "Authorization": `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      data: { messaging_product: "whatsapp", to: to, text: { body: text } }
    });
    console.log("✅ Reply Sent!");
  } catch (e) { 
    console.log("🔴 ERROR SENDING:");
    if (e.response) console.log(JSON.stringify(e.response.data));
    else console.log(e.message);
  }
}

app.listen(port, '0.0.0.0', () => {
  console.log(`🚀 Server LIVE at http://localhost:${port}`);
});