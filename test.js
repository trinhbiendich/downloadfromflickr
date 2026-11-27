const { createFlickr } = require('flickr-sdk');

function formatAuthTimestamp(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hour = date.getHours();
    return `${year}-${month}-${day}-${hour}`;
}

const apiKey = process.env.FLICKR_API_KEY || "75604504fc80359d82970fb4e1532190";
const authFile = "auth/" + formatAuthTimestamp(new Date()) + ".json";

// Verify flickr-sdk client initialization
createFlickr(apiKey);
console.log(authFile);
