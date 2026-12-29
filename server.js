"use strict";

const path = require("path");
const express = require("express");

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? "0.0.0.0" : "127.0.0.1";

// Security & static caching headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Serve only public frontend assets (never expose .firebaserc, firestore.rules, server.js, package.json)
app.use("/js", express.static(path.join(__dirname, "js"), { maxAge: "5m" }));
app.use("/data", express.static(path.join(__dirname, "data"), { maxAge: "1m" }));

app.get("/styles.css", (_req, res) => {
  res.sendFile(path.join(__dirname, "styles.css"));
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
