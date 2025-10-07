const axios = require("axios");
const fs = require("fs");

const USER_ID = 17542;
const BASE_LIST_URL = "https://api.reelly.io/api:sk5LT7jx/projectsExternalSearch";

const BASE_DETAIL_URL = "https://soft.reelly.io/project/general";

async function fetchProjects(page = 1) {
  try {
    const listUrl = `${BASE_LIST_URL}?page=${page}&external[expression][0][statement][left][tag]=col&external[expression][0][statement][left][operand]=Region&external[expression][0][statement][right][operand]=Dubai&region=Dubai&user_id=${USER_ID}`;
    const res = await axios.get(listUrl);
    return res.data;
  } catch (err) {
    console.error("❌ Error fetching projects:", err.message);
    return null;
  }
}

async function main() {
  let results = [];

  let page = 1;
  let hasNext = true;

  while (hasNext) {
    const data = await fetchProjects(page);
    if (!data) break;

    for (const item of data.items) {
      results.push({
        link: `${BASE_DETAIL_URL}?projectid=${item.id}&utm_source=reelly_platform&utm_medium=user_id%3D${USER_ID}`,
        building_status: item.Status,
        status: 0,
        price: item.min_price
      });
    }

    if (data.nextPage) {
      page = data.nextPage;
    } else {
      hasNext = false;
    }
  }

  fs.writeFileSync("projects.json", JSON.stringify(results, null, 2));
  console.log("✅ Saved projects.json");
}

main();
