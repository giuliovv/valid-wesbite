const fs = require('node:fs');
const path = require('node:path');
const filename = path.join(__dirname, 'cdk.json');
const config = JSON.parse(fs.readFileSync(filename, 'utf8'));
config.context = { ...config.context, customDomain: true };
fs.writeFileSync(filename, JSON.stringify(config, null, 2) + '\n');
