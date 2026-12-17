(async function () {
    if (location.protocol !== 'https:' && location.protocol !== 'http:') return;
    const src = document.currentScript.src;

    async function serverYear(options) {
        try {
            const response = await fetch(src, options);
            if (!response.ok) return;
            const year = new Date(response.headers.get('Date') || '').getUTCFullYear();
            if (year > 2018) return year;
        } catch {
            // A cache miss can reject instead of returning HTTP 504.
        }
    }

    // Reuse the script response without contacting the server on a cache hit.
    const year = await serverYear({ mode: 'same-origin', cache: 'only-if-cached' })
        || await serverYear({ method: 'HEAD', cache: 'no-store' });
    if (!year) return;

    document.querySelectorAll('[data-copyright-end]').forEach(function (end) {
        end.textContent = '-' + year;
    });
})();
