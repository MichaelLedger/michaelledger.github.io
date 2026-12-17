(async function () {
    function showYear(year) {
        if (!year || year <= 2018) return;
        document.querySelectorAll('[data-copyright-end]').forEach(function (end) {
            end.textContent = '-' + year;
        });
    }

    const localYear = new Date().getFullYear();
    showYear(localYear);
    if (location.protocol !== 'https:' && location.protocol !== 'http:') return;
    const src = document.currentScript.src;

    async function serverYear(options) {
        try {
            const response = await fetch(src, options);
            if (!response.ok) return;
            return new Date(response.headers.get('Date') || '').getUTCFullYear();
        } catch {
            // A cache miss can reject instead of returning HTTP 504.
        }
    }

    // A cached response may be from last year.
    const cachedYear = await serverYear({ mode: 'same-origin', cache: 'only-if-cached' });
    if (cachedYear !== localYear) {
        showYear(await serverYear({ method: 'HEAD', cache: 'no-store' }));
    }
})();
