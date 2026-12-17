// One document for all five archives. The fragment also works on file: URLs.
function initArchive(home, symbol) {
	'use strict';

	const links = Array.from(document.querySelectorAll('.sections a'));
	const art = document.querySelector('#fh5co-aside .star-chart');
	const content = document.getElementById('blog-content');
	const pagination = document.getElementById('pagination');
	const footer = document.getElementById('pagination-content');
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

	function entry(post, section) {
		const text = tag => post.querySelector(tag)?.textContent.trim() || '';
		const detail = section === 'index' ? 'english.html' : section + '-single.html';
		const path = post.getAttribute('location') || detail;
		const row = document.createElement('div');
		row.className = 'fh5co-entry padding';
		row.innerHTML = '<div><span class="fh5co-post-date"></span><h2><a></a></h2><p></p></div>';
		row.querySelector('span').textContent = text('date');
		row.querySelector('p').textContent = text('description');
		const link = row.querySelector('a');
		link.textContent = text('title');
		link.href = path === detail ? path + '?id=' + text('id') : path;
		if (section === 'developer' && path !== detail) {
			link.target = '_blank';
			link.rel = 'noopener';
		}
		const cover = text('cover');
		if (cover) {
			const image = new Image();
			image.alt = '';
			image.onerror = () => image.replaceWith(art.cloneNode(true));
			image.src = cover;
			row.append(image);
		} else {
			row.append(art.cloneNode(true));
		}
		return row;
	}

	function fitFooter() {
		// The English pager is fixed on desktop.
		document.getElementById('page').style.marginBottom =
			getComputedStyle(footer).position === 'fixed' ? footer.offsetHeight + 'px' : '';
	}

	async function render() {
		const current = ++revision;
		const [hash, number] = location.hash.split('/');
		const active = links.find(link => link.hash === hash) || links[0];
		const section = active.dataset.section;
		const name = active.textContent;
		const feed = active.hash.slice(1) + '.xml';
		const changed = document.body.dataset.section !== section;
		document.body.dataset.section = section;
		document.title = "MichaelLedger's Blog - " + name;
		document.querySelector('.featured > span').textContent = name;
		if (changed) art.querySelector('.section-mark').innerHTML = symbol(section);
		for (const link of links) link.removeAttribute('aria-current');
		active.setAttribute('aria-current', 'page');
		home.href = active.hash;
		home.setAttribute('aria-label', name + ' home');
		document.querySelector('#blog-footer a').href = active.hash;

		if (!feeds.has(feed)) {
			content.textContent = 'Loading posts…';
			pagination.replaceChildren();
			feeds.set(feed, loadFeed(feed));
		}
		content.setAttribute('aria-busy', 'true');
		let posts;
		try {
			posts = await feeds.get(feed);
		} catch (error) {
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
		// A slower response must never replace a more recent selection.
		if (current !== revision) return;
		const size = section === 'japan' || section === 'korean' ? 6 : 10;
		const total = Math.ceil(posts.length / size);
		const requested = Number(number);
		const page = Number.isInteger(requested) && requested > 0 ? Math.min(requested, total) : 1;
		const start = (page - 1) * size;
		content.replaceChildren(...posts.slice(start, start + size).map(post => entry(post, section)));
		content.removeAttribute('aria-busy');
		new Page({
			id: 'pagination', pageTotal: total, pageAmount: size, dataTotal: posts.length,
			curPage: page, pageSize: Math.min(total, innerWidth > 768 ? 8 : 5),
			showPageTotalFlag: section === 'index' || section === 'developer',
			showSkipInputFlag: true,
			getPage(next) {
				location.hash = active.hash + (next === 1 ? '' : '/' + next);
			}
		});
		fitFooter();
		if (current > 1) {
			if (!changed && innerWidth <= 768) content.scrollIntoView();
			else window.scrollTo(0, 0);
		}
	}

	// Re-selecting the current section does not fire hashchange.
	for (const link of [home, ...links]) {
		link.addEventListener('click', event => {
			if (link.hash === location.hash && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
				window.scrollTo(0, 0);
			}
		});
	}
	window.addEventListener('hashchange', render);
	new ResizeObserver(fitFooter).observe(footer);
	render();
}
