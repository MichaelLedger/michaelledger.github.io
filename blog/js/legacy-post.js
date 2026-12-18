// Keep published article links, including the old #id=…&section=… format.
(() => {
    const section = location.pathname.split('/').pop().replace(/(-single)?\.html$/, '');
    const params = new URLSearchParams(location.search);
    const legacy = new URLSearchParams(location.hash.slice(1));
    const oldHash = /^\d+$/.test(legacy.get('id'));
    const anchor = oldHash ? encodeURIComponent(legacy.get('section') || '') : location.hash.slice(1);
    let id = oldHash ? legacy.get('id') : params.get('id');
    if (!id && section === 'developer' && anchor === 'create-the-files') id = '51';
    if (!id && section === 'chinese') id = '1';
    params.delete('id');
    const url = new URL('index.html', location.href);
    url.search = params;
    url.hash = section + (/^\d+$/.test(id) ? '/post/' + id + (anchor ? '/' + anchor : '') : '');
    location.replace(url);
})();
