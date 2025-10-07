const fs = require('fs');
const path = require('path');

// Input JSON file
const inputFile = path.join(__dirname, 'scraped_data.json');
// Output JSON file
const outputFile = path.join(__dirname, 'filtered_properties.json');

// Helper function to parse completion date
function parseCompletionDate(dateStr) {
    // Example: "Q4 2027"
    const yearMatch = dateStr.match(/\d{4}/);
    return yearMatch ? parseInt(yearMatch[0], 10) : null;
}

// Read JSON file
fs.readFile(inputFile, 'utf8', (err, data) => {
    if (err) {
        console.error('Error reading JSON file:', err);
        return;
    }

    let properties;
    try {
        properties = JSON.parse(data);
    } catch (parseErr) {
        console.error('Error parsing JSON:', parseErr);
        return;
    }

    // Filter properties with completion date <= 2025
    const filtered = properties.filter(prop => {
        const completionDate = prop.details?.['Completion date'];
        if (!completionDate) return false;
        const year = parseCompletionDate(completionDate);
        return year && year <= 2025;
    }).map(prop => ({
        propertyName: prop.propertyName,
        details: {
            'Completion date': prop.details['Completion date']
        }
    }));

    // Write filtered properties to new JSON file
    fs.writeFile(outputFile, JSON.stringify(filtered, null, 2), 'utf8', (err) => {
        if (err) {
            console.error('Error writing filtered JSON:', err);
        } else {
            console.log('Filtered properties saved to', outputFile);
        }
    });
});
