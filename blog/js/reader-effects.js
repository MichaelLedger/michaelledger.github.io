// The same reader is reused across posts. Mount its decorations once per visit.
async function startReaderEffects(section, isCurrent) {
    if (section === 'chinese' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    await Promise.all([loadScript('js/jparticle.min.js'), loadScript('js/fish.js')]);
    if (!isCurrent()) return;

    const particles = document.createElement('div');
    particles.className = 'container';
    particles.setAttribute('aria-hidden', 'true');
    document.body.prepend(particles);
    $(particles).jParticle({
        background: 'transparent', color: 'rgba(252,81,133,.5)',
        particlesNumber: document.body.clientWidth > 768 ? 60 : 30,
        disableLinks: true, disableMouse: true,
        particle: { minSize: 1, maxSize: section === 'developer' ? 5 : 3, speed: 30 }
    });
    const fish = document.createElement('div');
    fish.id = 'page_end_html';
    fish.innerHTML = '<div id="jsi-flying-fish-container"></div>';
    document.body.append(fish);
    initFishContainer();

    if (section !== 'developer' && section !== 'english') {
        document.addEventListener('click', showHeart);
        return;
    }
    await loadScript('js/mouse-click.js');
    if (!matchMedia('(min-width: 1280px)').matches) return;
    await loadScript('../plugins/live2d/src/L2Dwidget.min.js');
    if (!isCurrent() || document.getElementById('live2d-widget-close')) return;
    const close = document.createElement('button');
    close.id = 'live2d-widget-close';
    close.setAttribute('aria-label', 'Hide character');
    close.textContent = '×';
    close.onclick = () => {
        close.hidden = true;
        document.getElementById('live2d-widget').style.display = 'none';
    };
    document.body.append(close);
    L2Dwidget.init({
        display: { position: 'left', hOffset: 30 },
        dialog: { enable: true, script: {
            'every idle 10s': '$hitokoto$',
            'hover .star': '星星在天上而你在我心里 (*/ω＼*)',
            'tap body': '哎呀！别碰我！',
            'tap face': '人家已经不是小孩子了！'
        } },
        model: { jsonPath: '../plugins/live2d/packages/live2d-widget-model-shizuku/assets/shizuku.model.json' },
        mobile: { show: false, scale: 0.5 }
    });
}

// Keep the original click effect on Academic, Japanese and Korean posts.
function showHeart(event) {
    const heart = document.createElement('span');
    heart.setAttribute('aria-hidden', 'true');
    heart.textContent = '♥';
    Object.assign(heart.style, {
        position: 'fixed', pointerEvents: 'none', zIndex: 9999,
        left: event.clientX + 'px', top: event.clientY + 'px',
        color: 'hsl(' + Math.random() * 360 + ' 80% 60%)'
    });
    document.body.append(heart);
    heart.animate([{ transform: 'translate(-50%, -50%)' },
        { transform: 'translate(-50%, -90px) scale(1.3)', opacity: 0 }], 1200).onfinish = () => heart.remove();
}

function stopReaderEffects() {
    document.removeEventListener('click', showHeart);
    const particles = $('body > .container');
    if (particles.length) particles.removeJParticle().remove();
    window.cleanupFishAnimation?.();
    document.getElementById('page_end_html')?.remove();
    document.querySelector('.image-preview-overlay')?.remove();
}

document.addEventListener('click', event => {
    const image = event.target.closest('#english-content img:not(.emoji):not([alt*="emoji-"])');
    if (!image) return;
    event.preventDefault();
    const overlay = document.createElement('dialog');
    overlay.className = 'image-preview-overlay';
    overlay.innerHTML = '<div class="image-preview-container"><img class="image-preview-image"><button class="image-preview-close" aria-label="Close preview"></button></div>';
    const preview = overlay.querySelector('img');
    preview.alt = image.alt;
    preview.src = image.src;
    overlay.onclick = e => {
        if (e.target === overlay || e.target.closest('button')) overlay.close();
    };
    overlay.onclose = () => overlay.remove();
    document.body.append(overlay);
    overlay.showModal();
    requestAnimationFrame(() => overlay.classList.add('active'));
});
