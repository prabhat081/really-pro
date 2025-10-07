const fs = require("fs");

// Load both JSON files
const propertyIds = JSON.parse(fs.readFileSync("property_ids.json", "utf8"));
const projects = JSON.parse(fs.readFileSync("property_new1_links.json", "utf8"));

// Convert property_ids array into a Set for faster lookup
const propertyIdSet = new Set(propertyIds.map(item => parseInt(item.property_id)));

// Update status where IDs match
const updatedProjects = projects.map(project => {
  if (propertyIdSet.has(project.id)) {
    return { ...project, status: 0 }; // change status to 0
  }
  return project;
});

// Save back to file (overwrites original)
fs.writeFileSync("property_new1_links.json", JSON.stringify(updatedProjects, null, 2));

console.log("✅ Status updated successfully!");
