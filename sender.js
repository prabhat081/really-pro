const axios = require("axios");
const fs = require("fs/promises");

const API_ENDPOINT = "http://leads.stegback.com/api/v1/property/scraped-data-file"; // change to your Laravel API

async function sendDataJob() {
  try {
    const rawData = await fs.readFile("scraped_data.json", "utf-8");
    let scrapedData = JSON.parse(rawData);

    if (scrapedData.length === 0) {
      console.log("⚠️ No scraped data to send.");
      return;
    }

    console.log(`📦 Preparing to send ${scrapedData.length} records...`);

    const batchSize = 300;
    for (let i = 0; i < scrapedData.length; i += batchSize) {
      const chunk = scrapedData.slice(i, i + batchSize);

      console.log(`📤 Sending batch ${i / batchSize + 1} (${chunk.length} records)...`);
      const response = await axios.post(API_ENDPOINT, chunk, {
        headers: { "Content-Type": "application/json" },
      });

      console.log("✅ API Response:", response.data);
      await new Promise((res) => setTimeout(res, 1000));
    }

    console.log("🎯 All data sent successfully!");
    await fs.writeFile("scraped_data.json", JSON.stringify([], null, 2));
    console.log("🧹 Local scraped_data.json cleared.");
  } catch (err) {
    console.error("❌ Sender Error:", err.message);
  }
}

module.exports = { sendDataJob };

sendDataJob();
