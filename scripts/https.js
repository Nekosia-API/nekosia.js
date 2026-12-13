const client = require(process.env.NEKOSIA_API_LOCAL ? 'http' : 'https');
const { name, version } = require('../package.json');

const { validateHeaderValue } = require('node:http');

const headers = {
	Accept: 'application/json',
	'User-Agent': `${name}/${version} (+https://github.com/Nekosia-API/nekosia.js)${process.env.NODE_TEST_CONTEXT ? ` node-test/${process.versions.node}` : ''}`,
};

const timeout = process.env.NEKOSIA_API_TIMEOUT !== undefined ? Number(process.env.NEKOSIA_API_TIMEOUT) : 15000;

const agent = new client.Agent({ keepAlive: true });
const isJsonContentType = contentType => typeof contentType === 'string' && contentType.includes('application/json');

const get = async url => {
	if (!url || typeof url !== 'string') throw new Error('Missing URL, expected a string');

	return new Promise((resolve, reject) => {
		const req = client.get(url, { headers, agent }, res => {
			const { statusCode } = res;

			const contentType = res.headers['content-type'];
			if (!isJsonContentType(contentType)) {
				res.resume();
				return reject(new Error(`Expected application/json response, received: ${contentType ?? 'unknown'}`));
			}

			const chunks = [];

			res.on('error', reject);
			res.on('data', chunk => chunks.push(chunk));
			res.on('end', () => {
				try {
					const payload = JSON.parse(Buffer.concat(chunks).toString());
					const isSuccessfulStatus = statusCode >= 200 && statusCode < 300;
					if (!isSuccessfulStatus && (payload == null || typeof payload !== 'object')) {
						return reject(new Error(`Unexpected HTTP Status Code: ${statusCode ?? 'unknown'}`));
					}

					resolve(payload);
				} catch {
					reject(new Error('Invalid JSON response'));
				}
			});
		});

		req.setTimeout(timeout, () => {
			req.destroy();
			reject(new Error(`Request timed out after ${timeout} ms`));
		});

		req.once('error', reject);
	});
};

const setUserAgent = value => {
	if (typeof value !== 'string' || !value.trim()) throw new TypeError('User-Agent must be a non-empty string');
	validateHeaderValue('User-Agent', value);
	headers['User-Agent'] = value.trim();
};

module.exports = { get, version, setUserAgent };
