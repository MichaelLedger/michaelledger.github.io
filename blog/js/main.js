;(function () {
	
	'use strict';

	// Each section has a small illustration inside the same star chart.
	const sections = {
		index: ['English', 'M100 80v10m8-19v28m8-39v50m8-34v18m8-27v36m8-56v76m8-65v54m8-37v20m8-31v42m8-32v22m8-16v10'],
		developer: ['Developer', 'M117 66 94 85l23 19m46-38 23 19-23 19m-12-50-22 62'],
		academic: ['Academic', 'M78 110H202 M80 105C123 105 117 52 140 52S157 105 200 105 M140 116v-11m0-6v-8m0-6v-8m0-6v-8'],
		// Mount Fuji and the rising sun.
		japan: ['Japanese', 'M104 104Q124 87 133 65H147Q156 87 176 104ZM125 82L132 79 139 85 145 78 154 81M157 64a8 8 0 1 0 16 0 8 8 0 1 0-16 0'],
		// Taegeuk and the four trigrams.
		korean: ['Korean', 'M122 85a18 18 0 1 0 36 0 18 18 0 1 0-36 0M127 72a9 9 0 0 0 13 13 9 9 0 0 1 13 13' +
			'M108 65l12-12M112 69l12-12M116 73l12-12 M152 61l3 3m6 6l3 3M156 57l12 12M160 53l3 3m6 6l3 3' +
			'M108 105l12 12M112 101l3 3m6 6l3 3M116 97l12 12 M152 109l3-3m6-6l3-3M156 113l3-3m6-6l3-3M160 117l3-3m6-6l3-3'],
		markdown_tools: ['Markdown', 'M101 104V66l17 21 17-21v38m28-38v38m-16-16 16 16 16-16']
	};
	const home = document.querySelector('#fh5co-aside nav a');
	const archive = home.getAttribute('href').replace('.html', '');
	const key = location.pathname.endsWith('markdown_tools.html') ? 'markdown_tools' : archive;
	const [subject] = sections[key];
	const sectionHash = id => '#' + (id === 'index' ? 'english' : id);
	const archiveURL = 'index.html' + sectionHash(archive);
	home.href = archiveURL;
	if (key !== 'markdown_tools') document.body.dataset.section = archive;
	home.setAttribute('aria-label', sections[archive][0] + ' home');
	$('.js-gotop').attr('aria-label', 'Back to top');
	const symbol = mark => `<path class="symbol" d="${mark}" pathLength="1" stroke-width="3.5" stroke-linecap="round"/>`;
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
		<g class="section-mark">${symbol(sections[key][1])}</g>
	</svg>`;
	$('#fh5co-aside .overlay').after(art);
	if (document.querySelector('.featured')) {
		const links = Object.entries(sections).filter(([id]) => id !== 'markdown_tools')
			.map(([id, [name]]) => `<a href="${sectionHash(id)}" data-section="${id}">${name}</a>`);
		$('.featured').append(`<div class="sections" role="navigation" aria-label="Blog sections">${links.join('')}</div>`);
		initArchive(home, id => symbol(sections[id][1]));
	} else {
		$('.page-title').prepend(`<a class="subject" href="${archiveURL}" target="_self">${subject}</a>`);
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
		contentWayPoint();
		
		goToTop();
		loaderPage();
		parallax();
	});


}());