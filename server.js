
const express = require("express");
const { chromium } = require("playwright");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));

let browser = null;
let page = null;

// حماية واجهات التحكم بمفتاح سري
function checkKey(req, res, next) {
  const key = process.env.PUFFIN_KEY;

  if (!key) {
    return res.status(503).json({ error: "Server key not configured" });
  }

  if (req.headers["x-api-key"] !== key) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  next();
}

async function getPage() {
  if (!browser) throw new Error("Chromium is not running");

  if (!page || page.isClosed()) {
    page = await browser.newPage({
      viewport: { width: 1280, height: 720 }
    });
  }

  return page;
}

app.get("/health", (req, res) => {
  res.json({
    name: "Puffin X",
    status: "online",
    browser: !!browser
  });
});

// فتح موقع من الهاتف
app.post("/api/navigate", checkKey, async (req, res) => {
  try {
    let url = String(req.body.url || "").trim();

    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
    }

    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return res.status(400).json({ error: "Invalid URL" });
    }

    const p = await getPage();
    await p.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });

    res.json({ success: true, url: p.url(), title: await p.title() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// النقر على الصفحة
app.post("/api/click", checkKey, async (req, res) => {
  try {
    const p = await getPage();
    await p.mouse.click(Number(req.body.x), Number(req.body.y));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// الكتابة
app.post("/api/type", checkKey, async (req, res) => {
  try {
    const p = await getPage();
    await p.keyboard.insertText(String(req.body.text || ""));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// التمرير
app.post("/api/scroll", checkKey, async (req, res) => {
  try {
    const p = await getPage();
    await p.mouse.wheel(0, Number(req.body.deltaY || 0));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// إرسال صورة الصفحة إلى التطبيق
app.get("/api/screenshot", checkKey, async (req, res) => {
  try {
    const p = await getPage();
    const screenshot = await p.screenshot({ type: "png" });

    res.set("Content-Type", "image/png");
    res.send(screenshot);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function start() {
  try {
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage"]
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
