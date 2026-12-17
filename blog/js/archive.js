// One document for all archives. The fragment also works on file: URLs.
function initArchive(symbol, defaultSection) {
	'use strict';

	const links = Array.from(document.querySelectorAll('.sections a'));
	const defaultLink = links.find(link => link.dataset.section === defaultSection);
	const art = document.querySelector('#fh5co-aside .star-chart');
	const content = document.getElementById('blog-content');
	const pagination = document.getElementById('pagination');
	const feeds = new Map();
	let revision = 0;

	async function loadFeed(name) {
		const read = url => $.ajax({ url, dataType: 'xml', timeout: 15000 });
		let xml;
		try {
			xml = await read(name);
		} catch (error) {
			// Some browsers block local XML requests when opening index.html directly.
			if (location.protocol !== 'file:' || ![0, 404].includes(error.status)) throw error;
			xml = await read('https://michaelledger.github.io/blog/' + name);
		}
		const posts = Array.from(xml.querySelectorAll('blogs > blog'));
		if (!posts.length) throw new Error('Empty archive');
		return posts.reverse();
	}

	function postLink(post, section) {
		const detail = section === 'index' ? 'english.html' : section + '-single.html';
		const path = post.getAttribute('location') || detail;
		const link = document.createElement('a');
		link.href = path === detail ? path + '?id=' + post.querySelector('id').textContent.trim() : path;
		if (section === 'developer' && path !== detail) {
			link.target = '_blank';
			link.rel = 'noopener';
		}
		return link;
	}

	function entry(post, section) {
		const text = tag => post.querySelector(tag)?.textContent.trim() || '';
		const row = document.createElement('div');
		row.className = 'fh5co-entry padding';
		row.innerHTML = '<div><span class="fh5co-post-date"></span><h2></h2><p></p></div><svg class="read-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>';
		row.querySelector('span').textContent = text('date');
		row.querySelector('p').textContent = text('description');
		const link = postLink(post, section);
		const title = text('title');
		const series = title.match(/^(Friends S\d+E\d+|Authentic English|BBC News)(: | - )/i);
		formatPostTitle(link, series ? title.slice(series[0].length) : title);
		if (series) {
			row.querySelector('.fh5co-post-date').dataset.series = series[1];
			const prefix = document.createElement('span');
			prefix.className = 'series-prefix';
			prefix.textContent = series[0];
			link.prepend(prefix);
			link.setAttribute('aria-label', title);
		}
		row.querySelector('h2').append(link);
		const cover = text('cover');
		if (cover) {
			const image = new Image();
			image.alt = '';
			image.onerror = () => image.replaceWith(art.cloneNode(true));
			image.src = cover;
			row.prepend(image);
		} else {
			row.prepend(art.cloneNode(true));
		}
		return row;
	}

	// The deck mirrors the visible page of links. The grid and narrow list use
	// the original inline covers, including the section art for missing images.
	const wide = matchMedia('(min-width: 861px)');
	const deck = document.createElement('a');
	deck.className = 'cover-deck';
	deck.tabIndex = -1;
	const cards = document.createElement('span');
	cards.className = 'cover-cards';
	const counter = document.createElement('span');
	counter.className = 'cover-counter';
	counter.setAttribute('aria-hidden', 'true');
	deck.append(cards, counter);
	let rows = [], selected;

	function preview(row) {
		if (!row || row === selected) return;
		selected?.classList.remove('previewing');
		selected = row;
		row.classList.add('previewing');
		const index = rows.indexOf(row);
		const link = row.querySelector('h2 a');
		deck.href = link.href;
		deck.target = link.target;
		deck.rel = link.rel;
		deck.setAttribute('aria-label', link.textContent);
		for (let i = 0; i < rows.length; i++) {
			const offset = (i - index + rows.length) % rows.length;
			cards.children[i].dataset.layer = Math.min(offset, 3);
		}
		counter.firstChild.textContent = String(index + 1).padStart(2, '0');
		counter.style.setProperty('--progress', (index + 1) / rows.length);
	}

	function buildDeck() {
		selected?.classList.remove('previewing');
		selected = null;
		deck.remove();
		cards.replaceChildren();
		if (!rows.length || !wide.matches || content.classList.contains('grid')) return;
		cards.replaceChildren(...rows.map(row => {
			const cover = row.firstElementChild.cloneNode(true);
			cover.onerror = () => {
				const fallback = art.cloneNode(true);
				fallback.dataset.layer = cover.dataset.layer;
				cover.replaceWith(fallback);
			};
			return cover;
		}));
		counter.replaceChildren('01', document.createElement('span'), String(rows.length).padStart(2, '0'));
		deck.style.gridRow = '1 / span ' + rows.length;
		content.append(deck);
		preview(rows[0]);
	}

	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	deck.onpointermove = event => {
		if (reduced.matches || event.pointerType !== 'mouse') return;
		const bounds = deck.getBoundingClientRect();
		const x = (event.clientX - bounds.left) / bounds.width - .5;
		const y = (event.clientY - bounds.top) / bounds.height - .5;
		cards.style.transform = `perspective(900px) rotateX(${-12*y}deg) rotateY(${14*x}deg)`;
	};
	deck.onpointerleave = () => { cards.style.transform = ''; };
	content.addEventListener('focusin', event => {
		if (deck.isConnected) preview(event.target.closest('.fh5co-entry'));
	});
	wide.addEventListener('change', buildDeck);
	let pendingScroll = false;
	window.addEventListener('scroll', () => {
		if (!deck.isConnected || pendingScroll) return;
		pendingScroll = true;
		requestAnimationFrame(() => {
			pendingScroll = false;
			if (!deck.isConnected) return;
			const hovered = content.querySelector('.fh5co-entry:hover');
			const focused = content.querySelector('a:focus-visible')?.closest('.fh5co-entry');
			const line = Math.min(innerHeight * .35, 220);
			preview(focused || hovered || rows.find(row => row.getBoundingClientRect().bottom > line) || rows.at(-1));
		});
	}, {passive: true});

	const descriptions = {
		index: 'Learn English through sitcoms, podcasts and real conversations, with bilingual transcripts and audio.',
		developer: 'Field notes on building software, debugging tricky issues and making everyday tools work better.',
		academic: 'Worked problems and study notes on probability, financial mathematics and actuarial science.',
		chinese: 'Explore Chinese language and culture through the stories behind characters, symbols and everyday expressions.',
		japan: 'Explore Japanese kana through pronunciation, handwriting and stroke order.',
		korean: 'Study Hangul and grammar, then hear how the words fit together in Korean drama dialogue.'
	};
	const heading = document.querySelector('.featured h1');
	const intro = document.querySelector('.featured p');
	const searchRow = document.querySelector('.search-row');
	const search = searchRow.querySelector('input');
	const trigger = document.querySelector('.find-post');
	const order = document.querySelector('.order select');
	const random = document.querySelector('.random-post');
	const sculpture = createSculpture(document.querySelector('.sculpture'));
	const main = document.querySelector('main');
	let posts = [];
	let section, hash, page, results;

	function address(next) {
		const params = new URLSearchParams();
		if (order.value === 'oldest') params.set('sort', 'oldest');
		if (search.value.trim()) params.set('q', search.value.trim());
		return hash + (next > 1 ? '/' + next : '') + (params.size ? '?' + params : '');
	}

	function pageLinks(total) {
		pagination.replaceChildren();
		if (total <= 1) return;
		function add(number, label, text) {
			const a = document.createElement('a');
			a.href = address(number);
			a.textContent = text || number;
			a.setAttribute('aria-label', label || 'Page ' + number);
			if (number === page && !label) a.setAttribute('aria-current', 'page');
			pagination.append(a);
		}
		if (page > 1) add(page - 1, 'Previous page', '←');
		for (let i = 1; i <= total; i++) {
			if (i === 1 || i === total || Math.abs(i - page) <= 1) add(i);
			else if (Math.abs(i - page) === 2) pagination.append('…');
		}
		if (page < total) add(page + 1, 'Next page', '→');
		const jump = document.createElement('input');
		jump.type = 'number';
		jump.min = 1;
		jump.max = total;
		jump.placeholder = 'Go to';
		jump.setAttribute('aria-label', 'Go to page');
		jump.onkeydown = e => {
			if (e.key === 'Enter' && jump.value && jump.reportValidity()) location.hash = address(jump.valueAsNumber);
		};
		pagination.append(jump);
	}

	function display(number) {
		const query = search.value.trim().toLowerCase();
		results = query ? posts.filter(post => ['title', 'description'].some(tag =>
			post.querySelector(tag)?.textContent.toLowerCase().includes(query))) : posts;
		if (order.value === 'oldest') results = results.slice().reverse();
		const size = section === 'japan' || section === 'korean' ? 6 : 10;
		const total = Math.ceil(results.length / size);
		page = Number.isInteger(number) && number > 0 && total ? Math.min(number, total) : 1;
		const start = (page - 1) * size;
		rows = results.slice(start, start + size).map(post => entry(post, section));
		for (const row of rows) {
			row.onpointerenter = event => {
				if (deck.isConnected && event.pointerType === 'mouse') preview(row);
			};
		}
		content.replaceChildren(...rows);
		buildDeck();
		if (!results.length) content.textContent = 'No posts found. Try another search.';
		document.getElementById('total').textContent = results.length;
		random.disabled = !results.length;
		pageLinks(total);
	}

	function showSearch(open) {
		searchRow.hidden = !open;
		trigger.setAttribute('aria-expanded', String(open));
		if (open) {
			main.scrollIntoView();
			search.focus({preventScroll:true});
		} else {
			trigger.focus({preventScroll:true});
			if (search.value) {
				search.value = '';
				filter();
			} else if (location.hash === hash + '/search') {
				history.replaceState(null, '', address(1));
			}
		}
	}
	function filter() {
		history.replaceState(null, '', address(1));
		if (posts.length) display(1);
	}
	trigger.onclick = event => {
		if (event.ctrlKey || event.metaKey || event.shiftKey) return;
		event.preventDefault();
		showSearch(searchRow.hidden);
	};
	searchRow.querySelector('button').onclick = () => showSearch(false);
	search.oninput = filter;
	order.onchange = filter;
	document.addEventListener('keydown', event => {
		if (event.key === 'Escape' && !searchRow.hidden) showSearch(false);
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			showSearch(true);
		}
	});
	random.onclick = () => {
		const post = results[Math.floor(Math.random() * results.length)];
		postLink(post, section).click();
	};
	const views = document.querySelectorAll('.layouts button');
	for (const button of views) button.onclick = () => {
		content.classList.toggle('grid', button.dataset.layout === 'grid');
		buildDeck();
		for (const view of views) view.setAttribute('aria-pressed', String(view === button));
	};

	async function render() {
		const current = ++revision;
		const [route, options] = location.hash.split('?');
		const [slug, number] = route.split('/');
		const active = links.find(link => link.hash === slug) || defaultLink;
		const changed = section !== active.dataset.section;
		section = active.dataset.section;
		hash = active.hash;
		const name = active.textContent;
		const feed = hash.slice(1) + '.xml';
		const params = new URLSearchParams(options);
		order.value = params.get('sort') === 'oldest' ? 'oldest' : 'newest';
		search.value = params.get('q') || '';
		search.placeholder = 'Search ' + name + ' posts';
		searchRow.hidden = !search.value && number !== 'search';
		trigger.href = hash + '/search';
		trigger.setAttribute('aria-expanded', String(!searchRow.hidden));
		if (changed) {
			document.body.dataset.section = section;
			document.title = name + ' — Michael Ledger';
			heading.textContent = name;
			intro.textContent = descriptions[section];
			document.querySelector('.collection-index').textContent = 'Collection 0' + (links.indexOf(active) + 1) + ' / 0' + links.length;
			art.querySelector('.section-mark').innerHTML = symbol(section);
			for (const link of links) link.removeAttribute('aria-current');
			active.setAttribute('aria-current', 'page');
			document.querySelector('#blog-footer a').href = hash;
			sculpture.change(section);
			if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
				heading.animate([{opacity:0, transform:'translateY(14px)'}, {opacity:1, transform:'none'}], {duration:480, easing:'ease-out'});
			}
			window.scrollTo(0, 0);
		}
		if (!feeds.has(feed)) {
			posts = [];
			rows = [];
			random.disabled = true;
			document.getElementById('total').textContent = '';
			content.textContent = 'Loading posts…';
			pagination.replaceChildren();
			feeds.set(feed, loadFeed(feed));
		}
		content.setAttribute('aria-busy', 'true');
		try {
			const loaded = await feeds.get(feed);
			if (current !== revision) return;
			posts = loaded;
		} catch {
			feeds.delete(feed);
			if (current !== revision) return;
			content.textContent = 'Could not load posts. ';
			const retry = document.createElement('button');
			retry.textContent = 'Try again';
			retry.onclick = render;
			content.append(retry);
			content.removeAttribute('aria-busy');
			return;
		}
		display(Number(number));
		content.removeAttribute('aria-busy');
		if (number === 'search') showSearch(true);
		else if (!changed || page > 1 || search.value) main.scrollIntoView();
	}

	for (const link of links) {
		link.addEventListener('click', () => {
			if (link.hash === location.hash) window.scrollTo(0, 0);
		});
	}
	window.addEventListener('hashchange', render);
	render();
}
