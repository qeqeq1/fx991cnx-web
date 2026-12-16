import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveView,normalizeView,padWidth,VIEW_DEVICE,VIEW_PAD } from '../view.js';

test('默认维持写实机身，嵌入模式默认大按键',()=>{
	assert.equal(resolveView({}),VIEW_DEVICE);
	assert.equal(resolveView({embed:true}),VIEW_PAD);
});

test('显式指定优先于存档，存档优先于默认值',()=>{
	assert.equal(resolveView({query:'?view=pad',stored:VIEW_DEVICE,embed:false}),VIEW_PAD);
	assert.equal(resolveView({query:'?view=device',stored:VIEW_PAD,embed:true}),VIEW_DEVICE);
	assert.equal(resolveView({stored:VIEW_PAD,embed:false}),VIEW_PAD);
	assert.equal(resolveView({stored:VIEW_DEVICE,embed:true}),VIEW_DEVICE);
});

test('无法识别的取值被忽略，不覆盖已有选择',()=>{
	for(const value of ['',null,'PAD','simple','0']) {
		assert.equal(normalizeView(value),null);
		assert.equal(resolveView({query:`?view=${value ?? ''}`,stored:VIEW_DEVICE}),VIEW_DEVICE);
	}
	// 存档里出现旧版本写坏的值时退回默认值，而不是抛错。
	assert.equal(resolveView({stored:'big'}),VIEW_DEVICE);
});

test('查询串里多余的参数不影响结果',()=>{
	assert.equal(resolveView({query:'?embed=1&view=pad&foo=bar'}),VIEW_PAD);
	assert.equal(resolveView({query:'?embed=1'}),VIEW_DEVICE);
});

test('键盘宽度同时受可用高度与面板内宽约束',()=>{
	// 高度充足时按内宽铺满。
	assert.equal(padWidth({insideWidth:360,room:900}),360);
	// 高度不足时按 344:432 缩小，不撑出屏幕。
	const narrow=padWidth({insideWidth:360,room:300});
	assert.ok(narrow<360);
	assert.ok(Math.abs(narrow-300*344/432)<1e-9);
	// 极端窄高也不会无限缩小，保留可点击下限。
	assert.equal(padWidth({insideWidth:360,room:10}),160);
	assert.equal(padWidth({insideWidth:100,room:900,min:120}),120);
});
