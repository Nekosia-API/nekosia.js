const fs = require('node:fs');
const path = require('node:path');
const { NekosiaAPI } = require('../index.js');

const OUTPUT_PATH = path.join(__dirname, '..', 'types', 'tags.ts');

(async () => {
	console.log('Fetching tags...');

	const data = await NekosiaAPI.fetchTags();
	if (!data?.success || !Array.isArray(data.tags) || data.tags.length === 0) {
		throw new Error(`Unexpected API response: ${JSON.stringify(data)}`);
	}

	const sorted = [...data.tags].sort();
	const tagsLine = sorted.map(t => `'${t}'`).join(',');
	const content = `export const TAGS =\n    [${tagsLine}] as const;\n\n// GET https://api.nekosia.cat/api/v1/tags\n`;

	const existing = fs.existsSync(OUTPUT_PATH) ? fs.readFileSync(OUTPUT_PATH, 'utf-8') : '';
	if (existing === content) {
		console.log('Tags are already up to date.');
		return;
	}

	fs.writeFileSync(OUTPUT_PATH, content, 'utf-8');
	console.log(`Updated ${OUTPUT_PATH} with ${sorted.length} tags.`);
})().catch(err => {
	console.error('Error:', err.message);
	process.exit(1);
});
