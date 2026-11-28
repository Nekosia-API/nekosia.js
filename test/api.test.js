const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { NekosiaAPI } = require('../index.js');

const expectValidImageObject = res => {
	assert.equal(res.success, true);
	assert.equal(res.status, 200);
	assert.ok('image' in res);
	assert.equal(typeof res.image.original.url, 'string');
	assert.ok(res.tags.length > 0);
};

describe('nekosia.js tests', () => {
	describe('fetchCategoryImages', () => {
		it('should fetch one image when count is 1', async () => {
			const res = await NekosiaAPI.fetchCategoryImages('catgirl', { count: 1 });
			expectValidImageObject(res);
		});

		it('should fetch multiple images when count is between 2 and 24', async () => {
			const res = await NekosiaAPI.fetchCategoryImages('catgirl', { count: 3 });

			assert.equal(res.success, true);
			assert.equal(res.status, 200);
			assert.equal(Array.isArray(res.images), true);
			assert.equal(res.images.length, 3);

			for (const img of res.images) {
				assert.ok('image' in img);
				assert.equal(typeof img.image.original.url, 'string');
			}
		});

		it('should fetch maximum allowed number of images (20)', async () => {
			const res = await NekosiaAPI.fetchCategoryImages('catgirl', { count: 20 });

			assert.equal(res.success, true);
			assert.equal(res.status, 200);
			assert.equal(Array.isArray(res.images), true);
			assert.equal(res.images.length, 20);
		});

		it('should return error if count exceeds the maximum (999)', async () => {
			const res = await NekosiaAPI.fetchCategoryImages('catgirl', { count: 999 });

			assert.equal(res.success, false);
			assert.equal(res.status, 400);
			assert.match(res.message, /Count must be between 1 and/i);
		});

		it('should return error for invalid count value', async () => {
			const res = await NekosiaAPI.fetchCategoryImages('catgirl', { count: 'invalid' });
			assert.equal(res.success, false);
			assert.equal(res.status, 400);
		});

		it('should return error for negative count', async () => {
			const res = await NekosiaAPI.fetchCategoryImages('catgirl', { count: -5 });
			assert.equal(res.success, false);
			assert.equal(res.status, 400);
		});

		it('should return error for count = 0', async () => {
			const res = await NekosiaAPI.fetchCategoryImages('catgirl', { count: 0 });
			assert.equal(res.success, false);
			assert.equal(res.status, 400);
		});

		it('should handle random category', async () => {
			const res = await NekosiaAPI.fetchCategoryImages('random');

			expectValidImageObject(res);
		});

		it('should return error for invalid category', async () => {
			const res = await NekosiaAPI.fetchCategoryImages('invalid-category');
			assert.equal(res.success, false);
			assert.equal(res.status, 400);
		});
	});

	describe('fetchImages', () => {
		it('should return error when no image matches tags', async () => {
			const res = await NekosiaAPI.fetchImages({
				count: 1,
				tags: ['invalid-tag1', 'invalid-tag2'],
			});

			assert.equal(res.success, false);
			assert.equal(res.status, 400);
		});

		it('should throw if tags array is empty', async () => {
			await assert.rejects(() => NekosiaAPI.fetchImages({ tags: [] }), /`tags` must be a non-empty array/);
		});

		it('should return a valid image for known tag', async () => {
			const res = await NekosiaAPI.fetchImages({
				count: 1,
				tags: ['catgirl'],
			});

			expectValidImageObject(res);
		});
	});

	describe('fetchById', () => {
		it('should fetch image by ID', async () => {
			const preview = await NekosiaAPI.fetchCategoryImages('catgirl', { count: 1 });
			if (!preview.success || !preview.id) throw new Error('No valid image to fetch by ID');

			const fetched = await NekosiaAPI.fetchById(preview.id);
			assert.equal(fetched.success, true);
			assert.equal(fetched.status, 200);
			assert.equal(fetched.id, preview.id);
			assert.ok('image' in fetched);
		});

		it('should return error for malformed ID', async () => {
			const res = await NekosiaAPI.fetchById('12345');
			assert.equal(res.success, false);
			assert.equal(res.status, 400);
			assert.match(res.message, /Invalid id parameter/);
		});

		it('should return error for valid format but non-existent ID', async () => {
			const res = await NekosiaAPI.fetchById('000000000000000000000000');
			assert.equal(res.success, false);
			assert.equal(res.status, 400);
			assert.match(res.message, /The image with the provided identifier was not found/);
		});
	});
});
