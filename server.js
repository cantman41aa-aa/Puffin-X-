
const express = require("express");
const path = require("path");
const { chromium } = require("playwright");

const app = express();
const PORT = process.env.PORT || 3000;

let browser = null;

app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/browser", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/health", (req, res) => {
  res.json({
    name: "Puffin X",
    status: "online",
    browser: !!browser
  });
});

async function start() {
  try {
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox"]
    });
    console.log("Chromium started");
  } catch (error) {
    console.error("Chromium error:", error);
  }

  app.listen(PORT, () => {
    console.log("Puffin X running on port " + PORT);
  });
}

start();

