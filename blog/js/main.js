// Feed titles are plain text, with occasional inline code spans.
function formatPostTitle(element, title) {
	const parts = title.split(/(`[^`]+`)/g);
	element.replaceChildren(...parts.map((part, index) => {
		if (index % 2 === 0) return part;
		const code = document.createElement('code');
		code.textContent = part.slice(1, -1);
		return code;
	}));
}

;(function () {
	
	'use strict';

	// Each section has a small illustration inside the same star chart.
	const sections = {
		developer: ['Developer', 'M117 66 94 85l23 19m46-38 23 19-23 19m-12-50-22 62'],
		academic: ['Academic', 'M78 110H202 M80 105C123 105 117 52 140 52S157 105 200 105 M140 116v-11m0-6v-8m0-6v-8m0-6v-8'],
		chinese: ['Chinese'],
		index: ['English', 'M100 80v10m8-19v28m8-39v50m8-34v18m8-27v36m8-56v76m8-65v54m8-37v20m8-31v42m8-32v22m8-16v10'],
		// Mount Fuji and the rising sun.
		japan: ['Japanese', 'M104 104Q124 87 133 65H147Q156 87 176 104ZM125 82L132 79 139 85 145 78 154 81M157 64a8 8 0 1 0 16 0 8 8 0 1 0-16 0'],
		// Taegeuk and the four trigrams.
		korean: ['Korean', 'M122 85a18 18 0 1 0 36 0 18 18 0 1 0-36 0M127 72a9 9 0 0 0 13 13 9 9 0 0 1 13 13' +
			'M108 65l12-12M112 69l12-12M116 73l12-12 M152 61l3 3m6 6l3 3M156 57l12 12M160 53l3 3m6 6l3 3' +
			'M108 105l12 12M112 101l3 3m6 6l3 3M116 97l12 12 M152 109l3-3m6-6l3-3M156 113l3-3m6-6l3-3M160 117l3-3m6-6l3-3'],
		markdown_tools: ['Markdown', 'M101 104V66l17 21 17-21v38m28-38v38m-16-16 16 16 16-16']
	};
	const isArchive = document.body.classList.contains('archive');
	const home = document.querySelector('#fh5co-aside nav a');
	const defaultSection = 'developer';
	const archive = isArchive ? defaultSection : home.getAttribute('href').replace('.html', '');
	const key = location.pathname.endsWith('markdown_tools.html') ? 'markdown_tools' : archive;
	const sectionHash = id => '#' + (id === 'index' ? 'english' : id);
	const archiveURL = 'index.html' + sectionHash(archive);
	if (key !== 'markdown_tools') document.body.dataset.section = archive;
	if (home) {
		home.href = archiveURL;
		home.setAttribute('aria-label', sections[archive][0] + ' home');
	}
	$('.js-gotop').attr('aria-label', 'Back to top');
	const panda = `<g transform="translate(140 85)" fill="#19191c" stroke="none">
		<circle cx="-36" cy="-30" r="17" stroke="white" stroke-width="3"/>
		<circle cx="36" cy="-30" r="17" stroke="white" stroke-width="3"/>
		<path d="M-50 6C-50-19-30-39 0-39S50-19 50 6C50 32 27 44 0 44S-50 32-50 6Z" fill="white" stroke="#19191c" stroke-width="5"/>
		<ellipse cx="-23" cy="3" rx="13" ry="18" transform="rotate(32 -23 3)"/>
		<ellipse cx="23" cy="3" rx="13" ry="18" transform="rotate(-32 23 3)"/>
		<g class="panda-eyes" fill="white">
			<circle cx="-19" r="4"/><circle cx="19" r="4"/>
		</g>
		<path d="M-8 12C-8 6 8 6 8 12Q0 24-8 12"/>
		<path d="M-9 22Q0 30 9 22" fill="none" stroke="#19191c" stroke-width="4" stroke-linecap="round"/>
	</g>`;
	const symbol = id => id === 'chinese' ? panda :
		`<path class="symbol" d="${sections[id][1]}" pathLength="1" stroke-width="3.5" stroke-linecap="round"/>`;
	const art = `<svg class="star-chart" viewBox="0 0 280 170" aria-hidden="true" fill="none" stroke="currentColor">
		<circle cx="140" cy="85" r="74" stroke-dasharray="1 5" opacity=".85"/>
		<circle cx="140" cy="85" r="64" opacity=".35"/>
		<g class="orbit">
			<ellipse cx="140" cy="85" rx="126" ry="43" opacity=".65"/>
			<circle cx="14" cy="85" r="4" fill="currentColor"/>
			<circle cx="253" cy="104" r="6"/>
			<circle cx="253" cy="104" r="2" fill="currentColor"/>
		</g>
		<path class="stars" fill="currentColor" d="M48 23q0 12 10 12-10 0-10 12 0-12-10-12 10 0 10-12M230 122l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM73 16v8m-4-4h8m130 128v8m-4-4h8"/>
		<g class="section-mark">${symbol(key)}</g>
	</svg>`;
	if (key !== 'markdown_tools') {
		const prefix = isArchive ? '' : 'index.html';
		const links = Object.entries(sections).filter(([id]) => id !== 'markdown_tools')
			.map(([id, [name]]) => `<a href="${prefix}${sectionHash(id)}" target="_self" data-section="${id}"${id === key ? ' aria-current="page"' : ''}>${name}</a>`);
		const bar = document.createElement('header');
		bar.className = 'masthead';
		bar.innerHTML = `<div class="mast-inner">
			<a class="wordmark" href="${prefix}${sectionHash(defaultSection)}" target="_self">
				<svg viewBox="0 0 40 40" aria-hidden="true">${Array.from({length:12}, (_,i) =>
					`<path transform="rotate(${30*i} 20 20)" d="M18 1h5l-1 14h-4z"/>`).join('')}</svg>Michael Ledger
			</a>
			<nav class="sections" aria-label="Blog sections">${links.join('')}</nav>
			<div class="journal-actions">
				<a class="find-post" aria-label="Search posts" title="Search posts" target="_self" href="${prefix}${sectionHash(archive)}/search">
					<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.25"/><path d="m16 16 5 5"/></svg>
				</a>
			</div>
		</div>`;
		document.body.prepend(bar);
		document.querySelector(isArchive ? '.featured' : '.page-title').insertAdjacentHTML('beforeend', `
			<button type="button" class="random-post" disabled>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h2c5 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1.5 4.5-3.5M14 9c1-2 2-3 4-3h3m-3-3 3 3-3 3"/></svg>
				Random post
			</button>`);
	}
	if (isArchive) {
		$('.collection').prepend(art);
		initArchive(symbol, defaultSection);
	} else {
		$('#fh5co-aside .overlay').after(art);
		$('.page-title').prepend(`<a class="subject" href="${archiveURL}" target="_self">${sections[key][0]}</a>`);
		if (key !== 'markdown_tools') {
			const aside = document.getElementById('fh5co-aside');
			aside.querySelector('.page-title').prepend(aside.querySelector('.star-chart'));
			// Inherit the article's cover on a separate, clipped image layer.
			const photo = document.createElement('div');
			photo.className = 'article-photo';
			photo.setAttribute('aria-hidden', 'true');
			aside.append(photo);
		}
	}

	var isMobile = {
		Android: function() {
			return navigator.userAgent.match(/Android/i);
		},
			BlackBerry: function() {
			return navigator.userAgent.match(/BlackBerry/i);
		},
			iOS: function() {
			return navigator.userAgent.match(/iPhone|iPad|iPod/i);
		},
			Opera: function() {
			return navigator.userAgent.match(/Opera Mini/i);
		},
			Windows: function() {
			return navigator.userAgent.match(/IEMobile/i);
		},
			any: function() {
			return (isMobile.Android() || isMobile.BlackBerry() || isMobile.iOS() || isMobile.Opera() || isMobile.Windows());
		}
	};




	var contentWayPoint = function() {
		var i = 0;
		$('.animate-box').waypoint( function( direction ) {

			if( direction === 'down' && !$(this.element).hasClass('animated-fast') ) {
				
				i++;

				$(this.element).addClass('item-animate');
				setTimeout(function(){

					$('body .animate-box.item-animate').each(function(k){
						var el = $(this);
						setTimeout( function () {
							var effect = el.data('animate-effect');
							if ( effect === 'fadeIn') {
								el.addClass('fadeIn animated-fast');
							} else if ( effect === 'fadeInLeft') {
								el.addClass('fadeInLeft animated-fast');
							} else if ( effect === 'fadeInRight') {
								el.addClass('fadeInRight animated-fast');
							} else {
								el.addClass('fadeInUp animated-fast');
							}

							el.removeClass('item-animate');
						},  k * 50, 'easeInOutExpo' );
					});
					
				}, 100);
				
			}

		} , { offset: '85%' } );
	};


	

	var goToTop = function() {

		$('.js-gotop').on('click', function(event){
			
			event.preventDefault();

			$('html, body').animate({
				scrollTop: $('html').offset().top
			}, 500, 'easeInOutExpo');
			
			return false;
		});

		$(window).scroll(function(){

			var $win = $(window);
			if ($win.scrollTop() > 200) {
				$('.js-top').addClass('active');
			} else {
				$('.js-top').removeClass('active');
			}

		});
	
	};


	// Loading page
	var loaderPage = function() {
		$(".fh5co-loader").fadeOut("slow");
	};

	
	var parallax = function() {

		if ( !isMobile.any() ) {
			$(window).stellar({
				horizontalScrolling: false,
				hideDistantElements: false, 
				responsive: true

			});
		}
	};


	$(function(){
		if (!isArchive) contentWayPoint();
		
		goToTop();
		loaderPage();
		if (!isArchive) parallax();
	});


}());
