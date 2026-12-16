// 外观模式。两套外观共用同一个 ROM 内核，只切换渲染与按键呈现：
//   device —— 写实机身（原样保留的图片面板 + 透明热区）
//   pad    —— 大按键（液晶条 + 原机排布的大按钮），窄屏更好点
// 这里只放纯逻辑，选择结果的落盘由 app.js 负责，便于 node --test 直接覆盖。

export const VIEW_DEVICE='device';
export const VIEW_PAD='pad';
export const viewStorageKey='fx991cnx.view.v1';

export function normalizeView(value) {
	return value===VIEW_PAD || value===VIEW_DEVICE ? value : null;
}

/**
 * 决定首屏用哪套外观。
 *
 * 优先 query（`?view=pad`，App 或二维码可以直接指定），其次上次的选择，
 * 最后才是默认值：嵌入模式默认大按键，普通浏览器维持原来的写实机身。
 */
export function resolveView({query='',stored=null,embed=false}={}) {
	const asked=normalizeView(new URLSearchParams(query).get('view'));
	if(asked) return asked;
	const saved=normalizeView(stored);
	if(saved) return saved;
	return embed ? VIEW_PAD : VIEW_DEVICE;
}

/**
 * 大按键键盘可用的边长。
 *
 * 键盘按 344:432 等比缩放，宽度受两个约束：面板内宽，以及扣除液晶与标题后
 * 剩下的高度。返回宽度，直接写进 `--keypad-width`。
 */
export function padWidth({insideWidth,room,min=160}) {
	const byHeight=Math.max(1,room)*344/432;
	return Math.max(min,Math.min(insideWidth,byHeight));
}
