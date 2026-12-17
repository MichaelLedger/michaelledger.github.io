// The low bit represents the bottom line. A set bit is a solid yang line.
function buildTrigram(image) {
	const host = document.createElement('div');
	host.id = 'trigram';
	image.closest('p').replaceWith(host);
	const names = [
		['坤', 'kūn', '地'], ['震', 'zhèn', '雷'], ['坎', 'kǎn', '水'], ['兑', 'duì', '泽'],
		['艮', 'gèn', '山'], ['离', 'lí', '火'], ['巽', 'xùn', '风'], ['乾', 'qián', '天']
	];
	let value = 4;
	host.innerHTML = `
		<div class="gua-lines" role="group" aria-label="点击横线切换阴阳">
			<button type="button">上爻</button>
			<button type="button">中爻</button>
			<button type="button">初爻</button>
		</div>
		<output aria-live="polite" aria-atomic="true"></output>
		<div class="gua-presets" role="group" aria-label="选择卦象"></div>`;
	const lines = [...host.querySelectorAll('.gua-lines button')].reverse();
	const result = host.querySelector('output');
	const presets = host.querySelector('.gua-presets');
	function draw() {
		const readings = lines.map((line, i) => {
			const yang = Boolean(value & (1 << i));
			const name = yang ? '阳' : '阴';
			line.classList.toggle('solid', yang);
			line.setAttribute('aria-label', line.textContent + '，' + name + '爻，点击切换');
			return name;
		});
		const [name, pronunciation, image] = names[value];
		result.innerHTML = `<strong>${name} · ${image}</strong> ${pronunciation}<br>自下而上　${readings.join('、')}`;
		for (const button of presets.children) {
			button.setAttribute('aria-pressed', String(button.value === String(value)));
		}
	}
	lines.forEach((line, i) => {
		line.onclick = () => {
			value ^= 1 << i;
			draw();
		};
	});
	for (const index of [7, 0, 1, 6, 2, 5, 4, 3]) {
		const button = document.createElement('button');
		button.type = 'button';
		button.value = index;
		button.textContent = names[index][0];
		button.onclick = () => {
			value = index;
			draw();
		};
		presets.append(button);
	}
	draw();
}
