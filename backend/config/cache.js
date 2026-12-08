const NodeCache = require('node-cache');
// Every entry lives for 60 seconds
module.exports = new NodeCache({ stdTTL: 60 });
