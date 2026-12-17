// Sweep rings of dots along a different spatial curve for each collection.
function createSculpture(stage) {
	'use strict';
	const canvas = stage.querySelector('canvas');
	const control = stage.querySelector('.motion');
	const burstButton = stage.querySelector('.burst');
	const ctx = canvas.getContext('2d');
	if (!ctx) {
		stage.hidden = true;
		return {change() {}};
	}
	const motion = matchMedia('(prefers-reduced-motion: reduce)');
	const {sin, cos, PI} = Math;
	const tau = PI * 2;
	const rings = 360, strands = 64, count = rings * strands;
	const palettes = {
		index: ['#101645','#1924ac','#2349fa','#386cff','#65ccff','#8c61f6'],
		developer: ['#062733','#00535f','#00796a','#07a89a','#38dfb9','#56bdf1'],
		academic: ['#3b1913','#8d3107','#d75d07','#fa8b1c','#ffcd54','#eb5f45'],
		chinese: ['#640919','#9d0918','#ce1023','#f12635','#ff5152','#ff8981'],
		japan: ['#420e38','#97123b','#eb245d','#ff5086','#ffad9e','#b943be'],
		korean: ['#221254','#5021ae','#7c3af7','#a871fc','#e491fb','#60acff']
	};
	function curve(id, t) {
		switch (id) {
			case 'developer': return [1.45*sin(t), .67*sin(2*t), .8*cos(t)];
			case 'academic': return [cos(t), sin(t), .9*sin(3*t)];
			case 'japan': {
				const petal = .99 + .37*cos(5*t);
				return [petal*sin(t), -petal*cos(t), .4*sin(5*t)];
			}
			case 'korean': return [1.18*cos(t) + .32*cos(3*t), sin(t), .72*cos(2*t)];
			default: return [.57*(sin(t) + 2*sin(2*t)), .57*(cos(t) - 2*cos(2*t)), -.85*sin(3*t)];
		}
	}

	// Stable scatter vectors keep the same particles through every transition.
	const scatter = new Float32Array(count * 3);
	for (let i = 0; i < scatter.length; i++) scatter[i] = Math.random() * 2 - 1;
	// 双龙戏珠 — two mirrored dragons and a pearl share the particle budget.
	const pearlStart = count - 1760;
	const perDragon = pearlStart / 2;
	const goldDragon = ['#683500','#925000','#bc7900','#edae16','#ffd45c','#fff0ac'];
	const pearlLayer = 16;
	const phase = new Float32Array(perDragon);
	function dragons() {
		const points = new Float32Array(count * 3);
		let i = 0;
		function dot(x, y, z, t) {
			const k = 3*i, opposite = 3*(i + perDragon);
			points[k] = (x-24) / (218*1.48);
			points[opposite] = -points[k];
			points[k+1] = points[opposite+1] = (y-188) / 218;
			points[k+2] = points[opposite+2] = z;
			phase[i++] = t;
		}
		// Sample the centre and normal of a stroke at equal arc-length intervals.
		function guide(d) {
			const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
			path.setAttribute('d', d);
			return {path, length: path.getTotalLength()};
		}
		function trace({path, length}, steps, visit) {
			for (let j = 0; j < steps; j++) {
				const t = j / steps;
				const {x,y} = path.getPointAtLength(t*length);
				const next = path.getPointAtLength(t*length + .1);
				const angle = Math.atan2(next.y-y, next.x-x);
				visit(x, y, -sin(angle), cos(angle), t);
			}
		}

		// Offset the two sides of each scale so the outer bends stay filled in.
		const body = 'M199 104 C277 40 339 132 254 193 S55 232 100 322 S336 365 347 281';
		trace(guide(body), 180, (x,y,nx,ny,t) => {
			const radius = 32 - 26*t*t;
			const depth = radius/95;
			for (let j = 0; j < 30; j++) {
				const angle = tau*j/30 + .15*sin(60*t);
				const r = radius*cos(angle);
				const sweep = 2.2*cos(6*angle + t*125) + (j < 15 ? 1 : -1);
				dot(x + r*nx + sweep*ny, y + r*ny - sweep*nx, depth*sin(angle), 10*t);
			}
			// Each crest grows out of the back and curves towards the tail.
			const crest = (1 - cos(tau*20*t)) / 2;
			for (let j = 1; j <= 6; j++) {
				const h = crest*j/6;
				const r = radius*(.98 + .65*h);
				const sweep = radius*h*(.3 + .55*h);
				dot(x - r*nx + sweep*ny, y - r*ny - sweep*nx, depth*.45*h, 10*t);
			}
		});

		// Path, root width, tip width, attachment phase, extra phase at the tip.
		const strokes = [
			// Brow, eye, muzzle and fangs.
			['M200 100 Q194 56 157 72 L124 96 Q110 76 96 94 Q82 115 117 108 L157 106 Q185 107 197 82',22,12],
			['M161 92 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0',6,6],
			['M140 82 Q151 64 168 64 Q188 63 191 43',10,1],
			['M110 108 Q107 119 116 128',9,0],
			['M148 106 Q146 114 152 120',7,0],
			['M100 138 Q130 151 158 122 Q176 108 202 113',6,20],
			['M127 141 C120 163 98 146 94 174',12,0],
			['M153 126 Q143 158 113 179',11,0],
			// Antlers, ear and windswept mane.
			['M165 71 Q181 34 239 11',11,1],
			['M194 35 Q188 21 200 2',7,0],
			['M209 25 Q239 34 261 8',7,0],
			['M158 72 Q141 40 172 8',10,1],
			['M153 47 Q133 40 132 19',6,0],
			['M185 79 Q211 50 245 51 Q227 73 194 77',10,2],
			['M183 87 C226 71 253 75 280 25',20,0],
			['M183 108 Q221 157 280 107',20,0],
			['M170 115 Q192 166 246 140',16,0],
			['M165 120 Q165 151 189 168',10,0],
			// Whiskers, foreleg and hind leg with curved talons.
			['M112 102 C56 96 43 36 86 42 Q124 48 105 14',4,1,0,-1],
			['M104 103 C68 103 106 175 74 162 Q58 155 69 145',4,1,0,-1],
			['M230 215 Q193 217 177 192 L113 219',21,11,3.8],
			['M115 218 Q104 193 81 205',10,0,3.8],
			['M115 219 Q80 208 76 230',10,0,3.8],
			['M114 219 Q103 240 86 238',10,0,3.8],
			['M142 350 Q120 382 83 351 L58 366',18,9,6.5],
			['M60 366 Q54 345 39 354',9,0,6.5],
			['M60 366 Q33 355 36 376',9,0,6.5],
			['M60 366 Q57 383 41 386',9,0,6.5],
			// Overlap the last rings, then let each flame taper and drift independently.
			['M344 296 C330 234 417 209 375 94',24,0,10,1.6],
			['M345 289 C307 254 364 235 338 199',14,0,10,1.1],
			['M345 289 C366 247 398 259 390 186',16,0,10,1.3],
			['M345 297 C358 266 379 290 391 249',10,0,10,.8]
		].map(([path,start,end,at=0,lag=0]) => {
			const stroke = guide(path);
			return {stroke, start, end, at, lag, weight: stroke.length*(start + end + 7)};
		});
		const density = (perDragon-i) / strokes.reduce((sum,s) => sum+s.weight, 0);
		strokes.forEach(({stroke,start,end,at,lag,weight}, index) => {
			const steps = index === strokes.length-1 ? perDragon-i : Math.round(weight*density);
			trace(stroke, steps, (x,y,nx,ny,t) => {
				const angle = i*2.4;
				const r = .5*(start + (end-start)*t)*cos(angle);
				dot(x + r*nx, y + r*ny, .18 + .08*sin(angle), at + lag*t);
			});
		});
		// A sunlit sphere surrounded by a thin orbit of sparks.
		for (let j = pearlStart; j < count; j++) {
			const u = (j-pearlStart) / (count-pearlStart);
			const r = u < .87 ? .13*Math.sqrt(u/.87) : .157;
			points[3*j] = r*cos(j*2.4)/1.48;
			points[3*j+1] = -.28 + r*sin(j*2.4);
			points[3*j+2] = Math.sqrt(Math.max(0,.13*.13 - r*r));
		}
		return points;
	}
	function shape(id) {
		if (id === 'chinese') return dragons();
		const points = new Float32Array(count * 3);
		let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
		for (let i = 0; i < rings; i++) {
			const t = tau * i / rings;
			const [x,y,z] = curve(id,t);
			let [dx,dy,dz] = curve(id,t+.001);
			dx -= x; dy -= y; dz -= z;
			const length = Math.hypot(dx,dy,dz);
			const xy = Math.hypot(dx,dy);
			// Two perpendicular vectors in the plane normal to the tangent.
			const nx = -dy/xy, ny = dx/xy;
			const radius = ({academic:.51,index:.29,japan:.28}[id] || .345) * (1 + .22*sin(4*t+.4));
			for (let j = 0; j < strands; j++) {
				const k = (i*strands + j)*3;
				const angle = tau*j/strands + 2*t;
				const a = radius*cos(angle);
				const b = radius*sin(angle);
				const px = x + a*nx - b*ny*dz/length;
				const py = y + a*ny + b*nx*dz/length;
				points[k] = px;
				points[k+1] = py;
				points[k+2] = z + b*xy/length;
				left = Math.min(left,px); right = Math.max(right,px);
				top = Math.min(top,py); bottom = Math.max(bottom,py);
			}
		}
		for (let k = 0; k < points.length; k+=3) {
			points[k] = (2*points[k]-left-right)/(right-left);
			points[k+1] = (2*points[k+1]-top-bottom)/(bottom-top);
			points[k+2] *= .66;
		}
		return points;
	}

	let target, source, colors, time = 0, transition = 1;
	let frame, last = 0, visible = true, paused = false;
	let pointerX = 0, pointerY = 0, tiltX = 0, tiltY = 0;
	const depths = Array.from({length:pearlLayer+1}, () => []);
	const projected = new Float32Array(count*2);
	function paint() {
		const w = canvas.width, h = canvas.height;
		const unit = Math.min(w / 1.48, h);
		const isDragon = colors === palettes.chinese;
		const tilt = isDragon ? .28 : 1;
		const yaw = (.28*sin(time*.56) + tiltX)*tilt, pitch = (.23*cos(time*.72) + tiltY)*tilt;
		const c = cos(yaw), s = sin(yaw), a = cos(pitch), b = sin(pitch);
		const mix = transition*transition*(3-2*transition);
		const burst = sin(PI*transition)*.42;
		ctx.clearRect(0,0,w,h);
		for (const bucket of depths) bucket.length = 0;
		for (let i = 0; i < count; i++) {
			const k = i*3;
			const pearl = isDragon && i >= pearlStart;
			const dust = i%19 === 0 && !pearl ? .17 : 0;
			const spread = burst + dust;
			let x = source[k]*(1-mix) + target[k]*mix + scatter[k]*spread;
			let y = source[k+1]*(1-mix) + target[k+1]*mix + scatter[k+1]*spread;
			const z = source[k+2]*(1-mix) + target[k+2]*mix + scatter[k+2]*spread;
			if (isDragon) {
				// The heads follow the pearl with a delay that travels down each spine.
				const t = pearl ? 0 : phase[i % perDragon];
				const lag = pearl ? 0 : (i < perDragon ? .32 : .62) + .38*t;
				const follow = Math.max(0, 1 - Math.abs(t)*.25);
				x += mix*follow*.09*sin(1.6*time - lag);
				y += mix*(follow*.12*sin(2.4*time - lag) +
					(1-follow)*(.025 + .005*t)*sin(1.9*time - t - lag));
			}
			const depth = z*c - x*s;
			const d = depth*a + y*b;
			const zoom = unit * (.397 + .025*d);
			projected[2*i] = w/2 + (x*c + z*s)*zoom*1.48;
			projected[2*i+1] = h/2 + (y*a - depth*b)*zoom;
			depths[pearl ? pearlLayer : Math.max(0,Math.min(15,Math.floor(8 + d*8)))].push(i);
		}
		// Paint back to front. A moving highlight travels along the strands.
		const dark = document.body.classList.contains('dark-theme');
		for (let j = 0; j < depths.length; j++) {
			if (!depths[j].length) continue;
			const shade = dark ? Math.min(5, 1 + Math.floor(j/3)) : Math.floor((15-j)/3);
			ctx.fillStyle = isDragon ? goldDragon[shade] : colors[shade];
			if (j === pearlLayer) {
				const x = projected[2*pearlStart], y = projected[2*pearlStart+1];
				const radius = unit*.052;
				const gold = ctx.createRadialGradient(x-radius*.3,y-radius*.4,0,x,y,radius);
				gold.addColorStop(0,'#fffbd5');
				gold.addColorStop(.55,'#ffbc32');
				gold.addColorStop(1,dark ? '#ff9825' : '#c45805');
				ctx.fillStyle = gold;
			}
			ctx.globalAlpha = .52 + j*.029;
			const size = unit * (.0028 + j*.00016) * (isDragon && j < pearlLayer ? 1.1 : 1);
			// Each depth bucket retains the particle order of the two dragons.
			let drawingGold = isDragon && j < pearlLayer;
			for (const i of depths[j]) {
				if (drawingGold && i >= perDragon) {
					ctx.fillStyle = colors[shade];
					drawingGold = false;
				}
				const wave = (i/strands + 120 - (time*32 % 120)) % 120;
				const r = size * (wave < 5 ? 1.6 : 1 + scatter[i*3]*.22);
				ctx.fillRect(projected[2*i]-r/2,projected[2*i+1]-r/2,r,r);
			}
		}
	}

	function tick(now) {
		frame = requestAnimationFrame(tick);
		if (now-last < 1000/32) return;
		const dt = Math.min((now-last)/1000,.06);
		last = now;
		time += dt;
		transition = Math.min(1,transition + dt*1.15);
		tiltX += (pointerX-tiltX)*.1;
		tiltY += (pointerY-tiltY)*.1;
		paint();
	}
	function update() {
		cancelAnimationFrame(frame);
		burstButton.disabled = paused || motion.matches;
		if (!target || !visible || document.hidden) return;
		if (burstButton.disabled) transition = 1;
		else frame = requestAnimationFrame(tick);
		paint();
	}
	function change(id) {
		colors = palettes[id];
		source = target;
		target = shape(id);
		if (!source) source = target;
		transition = 0;
		update();
	}
	new ResizeObserver(() => {
		const ratio = Math.min(window.devicePixelRatio,2);
		canvas.width = Math.round(canvas.clientWidth*ratio);
		canvas.height = Math.round(canvas.clientHeight*ratio);
		update();
	}).observe(stage);
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		update();
	}).observe(stage);
	new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['class']});
	document.addEventListener('visibilitychange',update);
	motion.addEventListener('change',update);
	canvas.onpointermove = e => {
		pointerX = (e.offsetX/canvas.clientWidth-.5)*.8;
		pointerY = (.5-e.offsetY/canvas.clientHeight)*.8;
	};
	canvas.onpointerleave = () => { pointerX = pointerY = 0; };
	burstButton.onclick = () => {
		source = target;
		transition = 0;
	};
	control.onclick = () => {
		paused = !paused;
		control.setAttribute('aria-label',paused ? 'Play animation' : 'Pause animation');
		control.querySelector('path').setAttribute('d',paused ? 'M7 5l12 7-12 7z' : 'M9 6v12m6-12v12');
		stage.closest('header').classList.toggle('paused',paused);
		update();
	};
	return {change};
}
