const cron = require("node-cron");
const { scrapeLinks } = require("./scraper");
const { sendDataJob } = require("./sender");

// 🕒 Every Sunday at 2AM
cron.schedule("0 2 * * 0", async () => {
  console.log("⏰ Weekly job started (Sunday 2AM)...");

  await scrapeLinks();   // Step 1: Scrape
  await sendDataJob();   // Step 2: Send to Laravel

  console.log("✅ Weekly job finished.");
});

// keep process alive
console.log("🚀 Cron service started. Waiting for Sunday 2AM...");
