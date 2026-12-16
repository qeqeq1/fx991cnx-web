import { test } from 'node:test';
import assert from 'node:assert/strict';
import { skin, lcdRaster, rasterEquals } from '../skin.js';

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
