const { describe, it, beforeEach, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const { NekosiaAPI } = require('../index.js');
const https = require('../scripts/https.js');

describe('NekosiaAPI', () => {
	let get;
	const respond = value => get.mock.mockImplementation(async () => value);
	const fail = err => get.mock.mockImplementation(async () => {
		throw err;
	});

	beforeEach(() => {
		get = mock.method(https, 'get');
	});

	afterEach(() => {
		mock.restoreAll();
	});

	describe('buildQueryParams', () => {
		it('should correctly build query params', () => {
			const options = { count: 3, additionalTags: ['tag1', 'tag2', 'tag3', 'tag4'], emptyValue: '', nullValue: null };
			const result = NekosiaAPI.buildQueryParams(options);
			assert.equal(result, 'count=3&additionalTags=tag1%2Ctag2%2Ctag3%2Ctag4');
		});

		it('should return empty string for empty options', () => {
			const result = NekosiaAPI.buildQueryParams({});
			assert.equal(result, '');
		});
	});

	describe('makeHttpRequest', () => {
		it('should make a successful HTTP request', async () => {
			const mockResponse = { data: { results: [] } };
			respond(mockResponse);

			const endpoint = 'https://api.nekosia.cat/test-endpoint';
			const res = await NekosiaAPI.makeHttpRequest(endpoint);

			assert.deepEqual(res, mockResponse);
			assert.deepEqual(get.mock.calls.at(-1).arguments, [endpoint]);
		});

		it('should handle HTTP request errors', async () => {
			const mockError = new Error('Request failed');
			fail(mockError);

			const endpoint = 'https://api.nekosia.cat/test-endpoint';

			mock.method(console, 'error', () => undefined);

			await assert.rejects(NekosiaAPI.makeHttpRequest(endpoint), /Request failed/);
			assert.deepEqual(get.mock.calls.at(-1).arguments, [endpoint]);
		});
	});

	describe('fetchCategoryImages', () => {
		it('should build correct endpoint and make request for given category', async () => {
			const mockResponse = { data: { results: [] } };
			respond(mockResponse);

			const expectedEndpoint = 'https://api.nekosia.cat/api/v1/images/catgirl?count=2&additionalTags=cute';
			const res = await NekosiaAPI.fetchCategoryImages('catgirl', { count: 2, additionalTags: 'cute' });

			assert.deepEqual(res, mockResponse);
			assert.deepEqual(get.mock.calls.at(-1).arguments, [expectedEndpoint]);
		});

		it('should build correct endpoint with no query params if options are empty', async () => {
			const mockResponse = { data: { results: [] } };
			respond(mockResponse);

			const expectedEndpoint = 'https://api.nekosia.cat/api/v1/images/catgirl';
			const res = await NekosiaAPI.fetchCategoryImages('catgirl');

			assert.deepEqual(res, mockResponse);
			assert.deepEqual(get.mock.calls.at(-1).arguments, [expectedEndpoint]);
		});

		it('should include count=1 if explicitly set', async () => {
			const mockResponse = { data: { results: [] } };
			respond(mockResponse);

			const expectedEndpoint = 'https://api.nekosia.cat/api/v1/images/catgirl?count=1';
			const res = await NekosiaAPI.fetchCategoryImages('catgirl', { count: 1 });

			assert.deepEqual(res, mockResponse);
			assert.deepEqual(get.mock.calls.at(-1).arguments, [expectedEndpoint]);
		});

		it('should throw if session is `id` and id is missing', async () => {
			await assert.rejects(NekosiaAPI.fetchCategoryImages('catgirl', { session: 'id' }), /`id` is required when the `session` is set to `id`/);
		});

		it('should throw if id is provided with session different than `id`', async () => {
			await assert.rejects(NekosiaAPI.fetchCategoryImages('catgirl', { session: 'ip', id: '123' }), /`id` can only be used when the `session` is set to `id`/);
		});

		it('should trim category and id before request', async () => {
			const mockResponse = { data: { results: [] } };
			respond(mockResponse);

			const expectedEndpoint = 'https://api.nekosia.cat/api/v1/images/catgirl?session=id&id=abc123';
			const res = await NekosiaAPI.fetchCategoryImages(' catgirl ', { session: 'id', id: ' abc123 ' });

			assert.deepEqual(res, mockResponse);
			assert.deepEqual(get.mock.calls.at(-1).arguments, [expectedEndpoint]);
		});

	});

	describe('fetchImages', () => {
		it('should throw an error if tags is missing', async () => {
			await assert.rejects(NekosiaAPI.fetchImages({}), /`tags` must be a non-empty array/);
		});

		it('should throw an error if tags is not an array', async () => {
			await assert.rejects(NekosiaAPI.fetchImages({ tags: 'not-an-array' }), /`tags` must be a non-empty array/);
		});

		it('should correctly call fetchImages with additionalTags', async () => {
			const mockResponse = { data: { results: [] } };
			respond(mockResponse);

			const expectedEndpoint = 'https://api.nekosia.cat/api/v1/images/nothing?count=1&additionalTags=dark%2Cshadow';
			const res = await NekosiaAPI.fetchImages({ count: 1, tags: ['dark', 'shadow'] });

			assert.deepEqual(res, mockResponse);
			assert.deepEqual(get.mock.calls.at(-1).arguments, [expectedEndpoint]);
		});

		it('should throw if deprecated blacklistedTags is provided', async () => {
			await assert.rejects(NekosiaAPI.fetchImages({
				tags: ['catgirl'],
				blacklistedTags: 'dog-girl',
			}), /Unexpected `blacklistedTags` in `fetchImages\(\)`, use `blacklist` instead/);
		});
	});

	describe('fetchById', () => {
		it('should throw an error if id is missing or empty', async () => {
			for (const id of [undefined, '']) {
				await assert.rejects(NekosiaAPI.fetchById(id), /`id` parameter is required/);
			}
		});

		it('should correctly fetch image by ID', async () => {
			const mockResponse = { data: { id: '123' } };
			respond(mockResponse);

			const id = '123';
			const res = await NekosiaAPI.fetchById(id);

			assert.deepEqual(res, mockResponse);
			assert.deepEqual(get.mock.calls.at(-1).arguments, [`https://api.nekosia.cat/api/v1/getImageById/${id}`]);
		});

		it('should encode and trim ID in request URL', async () => {
			const mockResponse = { data: { id: 'abc/123' } };
			respond(mockResponse);

			const id = ' abc/123 ';
			const res = await NekosiaAPI.fetchById(id);

			assert.deepEqual(res, mockResponse);
			assert.deepEqual(get.mock.calls.at(-1).arguments, ['https://api.nekosia.cat/api/v1/getImageById/abc%2F123']);
		});
	});
});
