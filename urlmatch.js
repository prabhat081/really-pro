const fs = require("fs");

function updateLinks(existingFile, newFile) {
  // Read existing data
  let existingData = [];
  if (fs.existsSync(existingFile)) {
    existingData = JSON.parse(fs.readFileSync(existingFile, "utf8"));
  }

  // Read new scraped data
  const newData = JSON.parse(fs.readFileSync(newFile, "utf8"));

  // Create lookup for existing records
  const existingLookup = Object.fromEntries(existingData.map(item => [item.link, item]));

  // Merge data
  newData.forEach(item => {
    if (existingLookup[item.link]) {
      // ✅ Update fields but keep upload_status
      existingLookup[item.link].price = item.price;
      existingLookup[item.link].status = item.status ?? existingLookup[item.link].status;
    } else {
      // ✅ Add new record with default upload_status = 0
      existingData.push({ ...item, upload_status: 0 });
    }
  });

  // Save back into same file
  fs.writeFileSync(existingFile, JSON.stringify(existingData, null, 2));
  console.log("✅ Links updated successfully!");
}

// Export function so scrap_links.js can use it
module.exports = { updateLinks };

// const fs = require("fs");

// // File paths
// const existingFile = "property_new1_links.json";   // already saved file
// const newFile = "property_new_links.json";     // scraped data file

// // Read existing data
// let existingData = [];
// if (fs.existsSync(existingFile)) {
//   existingData = JSON.parse(fs.readFileSync(existingFile, "utf8"));
// }

// // Read new scraped data
// const newData = JSON.parse(fs.readFileSync(newFile, "utf8"));

// // Create lookup for existing records
// const existingLookup = Object.fromEntries(existingData.map(item => [item.link, item]));

// // Merge data
// newData.forEach(item => {
//   if (existingLookup[item.link]) {
//     // ✅ Update fields but keep upload_status
//     existingLookup[item.link].price = item.price;
//     existingLookup[item.link].status = item.status ?? existingLookup[item.link].status;
//   } else {
//     // ✅ Add new record with default upload_status = 0
//     existingData.push({ ...item, upload_status: 0 });
//   }
// });

// // Save back into same file
// fs.writeFileSync(existingFile, JSON.stringify(existingData, null, 2));
// console.log("✅ data.json updated successfully!");
