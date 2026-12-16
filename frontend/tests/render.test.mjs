import { test } from 'node:test';
import assert from 'node:assert/strict';
import { skin, lcdRaster, rasterEquals, sharpenRaster } from '../skin.js';

const frame = () => ({ width: skin.width, height: skin.height, data: new Uint8ClampedArray(skin.width*skin.height*4) });
const rasterSize = skin.lcd.sourceWidth*skin.lcd.sourceHeight*4;

test('点阵写入调用方提供的缓冲区，不再每帧新建', () => {
	const out = new Uint8ClampedArray(rasterSize);
	const result = lcdRaster(frame(), 8, 0, null, out);
	assert.equal(result, out);
	assert.equal(result.length, rasterSize);
});

test('缓冲区尺寸不符时另分配，不越界写入', () => {
	const small = new Uint8ClampedArray(16);
	const result = lcdRaster(frame(), 8, 0, null, small);
	assert.notEqual(result, small);
	assert.equal(result.length, rasterSize);
});

test('内容一致才判为未变化', () => {
	const a = lcdRaster(frame(), 8, 0, null);
	const b = new Uint8ClampedArray(rasterSize);
	lcdRaster(frame(), 8, 0, null, b);
	assert.equal(rasterEquals(a, b), true);
	b[b.length - 1] ^= 1;
	assert.equal(rasterEquals(a, b), false);
});

test('对比度变化会计为变化', () => {
	const f = frame();
	f.data.fill(120);
	assert.equal(
		rasterEquals(lcdRaster(f, 8, 0, null), lcdRaster(f, 12, 0, null)),
		false,
	);
});

test('反锐化拉高边缘对比且不越过边界', () => {
	const width = 5, height = 5;
	const data = new Uint8ClampedArray(width * height * 4);
	for (let i = 0; i < width * height; i++) data.set([128, 128, 128, 255], i * 4);
	const center = (2 * width + 2) * 4;
	data.set([200, 200, 200, 255], center);
	sharpenRaster(data, width, height);
	assert.ok(data[center] > 200, '亮点应被提亮');
	assert.ok(data[center] <= 255);
	assert.ok(data[((1 * width + 2) * 4)] < 128, '相邻像素应被压暗');
});

test('反锐化不改动半透明轮廓像素', () => {
	const width = 5, height = 5;
	const data = new Uint8ClampedArray(width * height * 4);
	for (let i = 0; i < width * height; i++) data.set([128, 128, 128, 255], i * 4);
	const edge = (2 * width + 2) * 4;
	data.set([200, 200, 200, 128], edge);
	sharpenRaster(data, width, height);
	assert.deepEqual([...data.slice(edge, edge + 4)], [200, 200, 200, 128]);
});
