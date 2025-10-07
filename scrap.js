const fs = require("fs/promises");
const puppeteer = require("puppeteer");
const cron = require("node-cron");

const URL = "https://soft.reelly.io/sign-in";
const EMAIL = "vasogamam@gmail.com";
const PASSWORD = "040398";
const LINKS_FILE = "property_new1_links.json";
const OUTPUT_FILE = "scraped_data.json";
const BATCH_SIZE = 50;

// Read only 10 links with status=0
async function getBatchLinks() {
  const rawData = await fs.readFile(LINKS_FILE, "utf-8");
  const allLinks = JSON.parse(rawData);
  const batch = allLinks.filter(item => item.status === 0 && item.price && item.price !== "No info" && item.price !== 0).slice(0, BATCH_SIZE);
 
  return { allLinks, batch };
}

// Save updated link statuses
async function saveUpdatedLinks(allLinks) {
  await fs.writeFile(LINKS_FILE, JSON.stringify(allLinks, null, 2));
}

// Append scraped data to file
async function appendScrapedData(data) {
  let existing = [];
  try {
    const rawData = await fs.readFile(OUTPUT_FILE, "utf-8");
    existing = JSON.parse(rawData);
  } catch (err) {
    existing = [];
  }
  existing.push(...data);
  await fs.writeFile(OUTPUT_FILE, JSON.stringify(existing, null, 2));
}

async function loginAndScrape() {
  const { allLinks, batch } = await getBatchLinks();

  if (batch.length === 0) {
    console.log("✅ No more records with status = 0 to scrape.");
    return;
  }

  console.log(`📦 Processing ${batch.length} properties...`);

  const browser = await puppeteer.launch({
    headless: false,
    protocolTimeout: 60000,
    defaultViewport: null,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const page = await browser.newPage();
  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36"
  );

  // Login
  console.log("🔹 Navigating to login page...");
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 0 });
  console.log("⌛ Entering login credentials...");
  await page.type("#email-2", EMAIL, { delay: 100 });
  await page.type("#field", PASSWORD, { delay: 100 });
  console.log("➡️ Clicking login button...");
  await Promise.all([
    page.click("#wf-form-Sign-up > a"),
    page.waitForNavigation({ waitUntil: "networkidle2", timeout: 60000 }),
  ]);
  console.log("✅ Login successful!");

  for (const item of batch) {
    console.log(`🏠 Scraping: ${item.link}`);
    try {
      await page.goto(item.link, { waitUntil: "networkidle2", timeout: 0 });
      await page.waitForSelector("#w-node-_24757de1-7ffc-051c-df3f-7ae59d75423e-12f38d96", { timeout: 30000 });

      const data = await page.evaluate(() => {
        const extractText = (selector) =>
          document.querySelector(selector)?.innerText.trim() || "N/A";
        const extractImage = (selector) =>
          document.querySelector(selector)?.src || "N/A";
        const extractBackgroundImage = (selector) => {
          const el = document.querySelector(selector);
          if (!el) return "N/A";
          const styleAttr = el.getAttribute("style") || "";
          const match = styleAttr.match(/background-image\s*:\s*url\(["']?(.*?)["']?\)/i);
          return match?.[1] || "N/A";
        };

        const propertyName = extractText("#w-node-_24757de1-7ffc-051c-df3f-7ae59d75423e-12f38d96 > div.project-info-test > div:nth-child(1) > h2");
        const location = extractText("#w-node-_24757de1-7ffc-051c-df3f-7ae59d75423e-12f38d96 > div.project-info-test > div:nth-child(1) > div");
        const price = extractText("#w-node-_24757de1-7ffc-051c-df3f-7ae59d75423e-12f38d96 > div.project-info-test > div:nth-child(2) > h2");
        const devImage = extractImage("#w-node-_252af881-6ac8-1fe9-c411-e949de04b7da-12f38d96 > div.profile-header > div.proparties-info-block._1 > div.back-company-agent-block > div > img");
        const overview = extractText("#w-node-_252af881-6ac8-1fe9-c411-e949de04b7da-12f38d96 > div.general-block.no-indentation > div:nth-child(3) > div > div.description_block._1 > p:nth-child(2)");
        const mainImage = extractBackgroundImage("#w-node-_252af881-6ac8-1fe9-c411-e949de04b7da-12f38d96 > div.profile-header > div.project-img-test");

        const locationElements = Array.from(document.querySelectorAll("#w-node-_252af881-6ac8-1fe9-c411-e949de04b7da-12f38d96 > div.general-block.no-indentation > div:nth-child(3) > div > div.location_block > div.addresses-map-block > div > div"));
        const structuredLocations = locationElements.map((locEl) => {
          const name = locEl.querySelector(".name-box > div")?.innerText.trim() || "N/A";
          const distanceVal = locEl.querySelector(".distance-block > div:nth-child(1)")?.innerText.trim() || "";
          const distanceUnit = locEl.querySelector(".distance-block > div:nth-child(2)")?.innerText.trim() || "";
          const distance = distanceVal && distanceUnit ? `${distanceVal} ${distanceUnit}` : distanceVal;
          return { name, distance };
        });

        const generalPlan = extractImage("#w-node-_252af881-6ac8-1fe9-c411-e949de04b7da-12f38d96 > div.general-block.no-indentation > div:nth-child(3) > div > div:nth-child(4) img");

        const facilities = [];
        document.querySelectorAll("#w-node-_252af881-6ac8-1fe9-c411-e949de04b7da-12f38d96 > div.general-block.no-indentation > div.right-slider-section > div > div:nth-child(2) > div.w-layout-grid.facilities_grid > #w-node-_5bfb8517-71bc-e4e1-84e1-02df82447bd4-12f38d96")
          .forEach((el) => {
            const facilityName = el.querySelector("div")?.innerText.trim() || "Unknown Facility";
            const facilityImage = el.querySelector("img")?.src || "N/A";
            facilities.push({ name: facilityName, image: facilityImage });
          });

        const lastUpdated = extractText("#w-node-_252af881-6ac8-1fe9-c411-e949de04b7da-12f38d96 > div.profile-header > div.proparties-info-block._1 > div.property-header-text-block > div.inventory-copy-block.new > div.inventory-block > div:nth-child(2)");

        const getDetail = Array.from(document.querySelectorAll("#w-node-_252af881-6ac8-1fe9-c411-e949de04b7da-12f38d96 > div.general-block.no-indentation > div.right-section-bottom.new > div.container-center > div:nth-child(1) > div.w-layout-grid.materials-grid.new > div:nth-child(3) > div.details-box > div"));
        
         // 9. PAYMENTS (raw text)
         const paymentsRaw = extractText("#w-node-_5bfb8517-71bc-e4e1-84e1-02df82447c8b-12f38d96");
         
        // 10. IMAGES BY TAB
        const allImages = {};
        document.querySelectorAll(".w-tab-menu .w-tab-link").forEach((link) => {
          const tabName = link.innerText.trim() || "Unknown Tab";
          const tabHref = link.getAttribute("href");
          if (!tabHref) return;
          const pane = document.querySelector(tabHref);
          if (!pane) return;
          const images = Array.from(pane.querySelectorAll("img"))
            .map((img) => img.src)
            .filter((src) => src);
          allImages[tabName] = images;
        });

        // 11. PARSE PAYMENTS (key-value)
        const structuredPayments = {};
        if (paymentsRaw && paymentsRaw !== "N/A") {
          const lines = paymentsRaw.split("\n").map((l) => l.trim()).filter(Boolean);
          if (lines.length > 0) {
            const paymentPlanLabel = lines.shift();
            const paymentPlanArray = [];
            while (lines.length >= 2) {
              if (lines[0] === "EOI") break;
              paymentPlanArray.push({ percentage: lines.shift(), label: lines.shift() });
            }
            structuredPayments[paymentPlanLabel] = paymentPlanArray;
            if (lines[0] === "EOI") {
              lines.shift();
              structuredPayments["EOI"] = lines.shift() || "N/A";
            }
            if (lines.length >= 2) {
              structuredPayments[lines.shift()] = lines.shift() || "N/A";
            }
          }
        }

        const structuredDetails = getDetail.reduce((acc, locEl) => {
          const key = locEl.querySelector(".field-name")?.textContent.trim() || "N/A";
          const value = locEl.querySelector(".field-data")?.textContent.trim() || "N/A";
          acc[key] = value;
          return acc;
        }, {});

        const getunittypes = Array.from(document.querySelectorAll("#w-node-ca56173c-e9d7-8dfa-e184-5a49b19d54ba-12f38d96"));
        const getallunit = getunittypes.map((locEl) => {
          const unit_image = locEl.querySelector("#w-node-ca56173c-e9d7-8dfa-e184-5a49b19d54ba-12f38d96 > img")?.src || "N/A";
          const unit_type = {
            type: locEl.querySelector("#w-node-ca56173c-e9d7-8dfa-e184-5a49b19d54ba-12f38d96 > div > div.unit-type-box > div.unit-type.margin-right-8")?.textContent.trim() || "N/A",
            type_value: locEl.querySelector("#w-node-ca56173c-e9d7-8dfa-e184-5a49b19d54ba-12f38d96 > div > div.unit-type-box > div:nth-child(2)")?.textContent.trim() || "N/A"
          };
          const unit_price_ranged = locEl.querySelector("#w-node-ca56173c-e9d7-8dfa-e184-5a49b19d54ba-12f38d96 > div > div.unit-price-block > div:nth-child(1)")?.textContent.trim() || "N/A";
          const unit_area = locEl.querySelector("#w-node-ca56173c-e9d7-8dfa-e184-5a49b19d54ba-12f38d96 > div > div:nth-child(4)")?.textContent.trim() || "N/A";
          return { unit_image, unit_type, unit_price_ranged, unit_area };
        });

        return {
          propertyName,
          location,
          price,
          mainImage,
          overview,
          devImage,
          developerName: extractText("#w-node-_5bfb8517-71bc-e4e1-84e1-02df82447f09-12f38d96 > div.info-description-developer-block > div > div > div.name-text-contact"),
          locations: structuredLocations,
          generalPlan,
          facilities,
          lastUpdated,
          payments: structuredPayments,
          details: structuredDetails,
          unit_data: getallunit,
          allImages,
        };
      });

      await appendScrapedData([{ link: item.link, ...data }]);

      // Mark as scraped
      const idx = allLinks.findIndex(l => l.link === item.link);
      if (idx !== -1) {
        allLinks[idx].status = 1;
         allLinks[idx].upload_status = 1;

        await saveUpdatedLinks(allLinks);
      }

      console.log(`✅ Done: ${item.link}`);
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (err) {
      console.error(`❌ Error scraping ${item.link}:`, err);
    }
  }

  await browser.close();
  console.log("🎯 Batch complete.");
}

loginAndScrape();

// ===============================
// Schedule Job (every day at 2 AM)
// ===============================
// cron.schedule("*/10 * * * *", () => {
//     console.log("⏰ Running scheduled scraping job...");
//     loginAndScrape();
// });
