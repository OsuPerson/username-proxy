// Proxy so a Roblox game can reach Roblox's own APIs that HttpService blocks,
// plus serve random dictionary words for the word-username boards.

const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const SHARED_SECRET = process.env.SHARED_SECRET || "";

// ---- Load the word list once at startup ----
let WORDS = [];
try {
  const raw = fs.readFileSync(path.join(__dirname, "words.json"), "utf8");
  WORDS = JSON.parse(raw);
  console.log(`Loaded ${WORDS.length} words`);
} catch (err) {
  console.error("Failed to load words.json:", err.message);
}

function checkAuth(req, res) {
  if (SHARED_SECRET && req.query.key !== SHARED_SECRET) {
    res.status(401).json({ error: "unauthorized" });
    return false;
  }
  return true;
}

// ---- Username availability check ----
app.get("/check", async (req, res) => {
  if (!checkAuth(req, res)) return;

  const username = req.query.username;
  if (!username || typeof username !== "string" || username.length < 3 || username.length > 20) {
    return res.status(400).json({ error: "invalid username" });
  }

  const url =
    "https://auth.roblox.com/v2/usernames/validate" +
    "?request.username=" + encodeURIComponent(username) +
    "&request.birthday=04%2F15%2F02" +
    "&request.context=Signup";

  try {
    const robloxRes = await fetch(url);
    const data = await robloxRes.json();
    const available = data.message === "Username is valid";
    res.json({ username, available, message: data.message || null });
  } catch (err) {
    res.status(502).json({ error: "upstream request failed" });
  }
});

// ---- Random word(s) ----
// GET /words           -> one random word:  { word: "..." }
// GET /words?count=10  -> array of words:   { words: [...] }
app.get("/words", (req, res) => {
  if (!checkAuth(req, res)) return;
  if (WORDS.length === 0) {
    return res.status(503).json({ error: "word list not loaded" });
  }

  const count = Math.min(parseInt(req.query.count) || 1, 50);

  if (count === 1) {
    const word = WORDS[Math.floor(Math.random() * WORDS.length)];
    return res.json({ word });
  }

  const picked = [];
  for (let i = 0; i < count; i++) {
    picked.push(WORDS[Math.floor(Math.random() * WORDS.length)]);
  }
  res.json({ words: picked });
});

app.get("/", (req, res) => {
  res.send(
    "Proxy running. GET /check?username=xxx | GET /words | GET /words?count=10  (" +
      WORDS.length +
      " words loaded)"
  );
});

app.listen(PORT, () => {
  console.log(`Proxy listening on port ${PORT}`);
});
