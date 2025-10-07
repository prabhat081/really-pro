const axios = require("axios");
const fs = require("fs");
const puppeteer = require("puppeteer");

const USER_ID = 17542;
const BASE_LIST_URL = "https://api.reelly.io/api:sk5LT7jx/projectsExternalSearch";
const BASE_DETAIL_URL = "https://soft.reelly.io/project/general";

const LOGIN_URL = "https://soft.reelly.io/sign-in";
const EMAIL = "vasogamam@gmail.com";
const PASSWORD = "040398";
const OUTPUT_FILE = "projects_urls.json";

/**
 * Step 1: Login using Puppeteer and return cookies
 */
async function loginAndGetCookies() {
    console.log("🚀 Launching browser for login...");
    const browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: ["--no-sandbox", "--disable-setuid-sandbox"]
    });

    const page = await browser.newPage();
    await page.goto(LOGIN_URL, { waitUntil: "networkidle2" });

    console.log("⌛ Entering login credentials...");
    await page.type("#email-2", EMAIL, { delay: 100 });
    await page.type("#field", PASSWORD, { delay: 100 });

    console.log("➡️ Submitting login form...");
    await Promise.all([
        page.click("#wf-form-Sign-up > a"),
        page.waitForNavigation({ waitUntil: "networkidle2" })
    ]);

    console.log("✅ Login successful");

    // Save cookies
    const cookies = await page.cookies();
    fs.writeFileSync("cookies.json", JSON.stringify(cookies, null, 2));
    console.log("🍪 Cookies saved to cookies.json");

    await browser.close();

    // Return cookie header string
    return cookies.map(c => `${c.name}=${c.value}`).join("; ");
}

/**
 * Step 2: Fetch project list using API with cookies
 */
async function fetchProjects(page = 1, cookieHeader) {
    const url = `${BASE_LIST_URL}?page=${page}&external[expression][0][statement][left][tag]=col&external[expression][0][statement][left][operand]=Region&external[expression][0][statement][right][operand]=Dubai&region=Dubai&user_id=${USER_ID}`;
    const res = await axios.get(url, { headers: { Cookie: cookieHeader } });
    return res.data;
}

/**
 * Step 3: Load existing data (if file exists)
 */
function loadExistingData() {
    if (fs.existsSync(OUTPUT_FILE)) {
        const raw = fs.readFileSync(OUTPUT_FILE);
        return JSON.parse(raw);
    }
    return [];
}

/**
 * Step 4: Merge new data into existing data
 */
function mergeData(existingData, newData) {
    const map = new Map(existingData.map(item => [item.id, item]));

    for (const newItem of newData) {
        if (map.has(newItem.id)) {
            // update existing, but keep upload_status
            const oldItem = map.get(newItem.id);
            map.set(newItem.id, {
                ...newItem,
                upload_status: oldItem.upload_status
            });
        } else {
            // add as new
            map.set(newItem.id, newItem);
        }
    }

    return Array.from(map.values());
}

/**
 * Step 5: Main function
 */
async function main() {
    const cookieHeader = await loginAndGetCookies();

    let results = [];
    let page = 1;
    let hasNext = true;

    while (hasNext) {
        console.log(`📄 Fetching projects page ${page}...`);
        const data = await fetchProjects(page, cookieHeader);

        const batch = data.items.map(item => ({
            link: `${BASE_DETAIL_URL}?projectid=${item.id}&utm_source=reelly_platform&utm_medium=user_id%3D${USER_ID}`,
            building_status: item.Status,
            project_name: item.Project_name,
            developers_name: item.Developers_name,
            completion_date: item.Completion_date,
            area_name: item.Area_name,
            status: 0,
            price: item.min_price,
            upload_status: 0,
            id: item.id
        }));

        results = results.concat(batch);

        if (data.nextPage) {
            page = data.nextPage;
        } else {
            hasNext = false;
        }
    }

    const existingData = loadExistingData();
    const merged = mergeData(existingData, results);

    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(merged, null, 2));
    console.log(`✅ Done! Saved ${merged.length} projects to ${OUTPUT_FILE}`);
}

main();
