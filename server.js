const express = require("express");
const app = express();

const PORT = process.env.PORT || 3000;
const SHARED_SECRET = process.env.SHARED_SECRET || "";

app.get("/check", async (req, res) => {
  if (SHARED_SECRET && req.query.key !== SHARED_SECRET) {
    return res.status(401).json({ error: "unauthorized" });
  }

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

app.get("/", (req, res) => {
  res.send("Username proxy is running. Use GET /check?username=xxxxx");
});

app.listen(PORT, () => {
  console.log(`Username proxy listening on port ${PORT}`);
});
