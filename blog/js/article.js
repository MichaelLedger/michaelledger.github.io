// Standalone tools load this script with defer and own their query string and fragment.
const standalonePage = document.querySelector("#gitalk-container[data-thread]");
async function loadArticleFile(path, dataType, timeout = 300000) {
    const read = url => $.ajax({ url, dataType, timeout });
    try {
        return await read(path);
    } catch (error) {
        // As on the archive, use the published copy if local file reads are blocked.
        if (location.protocol !== "file:" || ![0, 404].includes(error.status)) throw error;
        return read(new URL(path, "https://michaelledger.github.io/blog/").href);
    }
}

function offerArticleRetry(load) {
    const button = document.createElement("button");
    button.textContent = "Retry loading post";
    button.onclick = () => {
        button.disabled = true;
        load();
    };
    const body = document.getElementById("english-content");
    body.removeAttribute("aria-busy");
    body.replaceChildren(button);
}

// Only download the reader libraries when the corresponding article needs them.
const scripts = new Map();
function loadScript(src) {
    if (!scripts.has(src)) {
        scripts.set(src, new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = () => {
                scripts.delete(src);
                script.remove();
                reject(new Error('Could not load ' + src));
            };
            document.head.append(script);
        }));
    }
    return scripts.get(src);
}

async function prepareMarkdown(section) {
    if (['english', 'japan', 'korean'].includes(section)) {
        return loadScript('../public/static/bejson/convert/markdown.min.js');
    }
    const editor = '../public/markdown-editor/';
    const dependencies = [
        loadScript(editor + 'editormd.js'),
        loadScript(editor + 'lib/marked.min.js'),
        loadScript(editor + 'lib/prettify.min.js')
    ];
    if (section === 'academic') {
        window.MathJax ??= {
            skipStartupTypeset: true,
            messageStyle: 'none',
            extensions: ['tex2jax.js'],
            tex2jax: { inlineMath: [['$', '$'], ['\\(', '\\)']], processEscapes: true },
            'HTML-CSS': { availableFonts: ['STIX', 'TeX'], showMathMenu: false }
        };
        dependencies.push(loadScript('../public/mathjax/MathJax-2.7.6/MathJax.js?config=TeX-MML-AM_CHTML'),
            loadScript('js/probability.js'));
    } else if (section === 'developer') {
        dependencies.push(loadScript(editor + 'lib/KaTeX/0.3.0/katex.min.js'));
    } else {
        dependencies.push(loadScript('js/bagua.js'));
    }
    await Promise.all(dependencies);
}

// Cache successful reads by feed entry, since numeric IDs repeat across sections.
const sources = new WeakMap();
async function articleSource(post, section, id) {
    if (sources.has(post)) return sources.get(post);
    let source = post.querySelector('markdown-content')?.textContent || '';
    if (section !== 'japan' && section !== 'korean') {
        try {
            source = await loadArticleFile(`../markdowns/${section}/${section}_${id}.md`, 'text') || source;
        } catch (error) {
            if (!source.trim()) throw error;
        }
    }
    sources.set(post, source);
    return source;
}

function closeArticle() {
    disposeComments?.();
    $(document).off('touchstart.lesson');
    const content = document.getElementById('english-content');
    content.querySelector('audio')?.pause();
    content.replaceChildren();
    stopReaderEffects();
}

function beginArticle() {
    const content = document.getElementById('english-content');
    content.setAttribute('aria-busy', 'true');
    document.getElementById('post-date').textContent = '';
    document.getElementById('post-title').textContent = 'Loading post…';
    document.querySelector('.article-photo').replaceChildren();
    document.querySelector('.page-title .random-post').disabled = true;
    document.querySelector('.fh5co-navigation').style.display = 'none';
}

function showNeighbors(posts, index, postPath) {
    // The archive orders the XML rows newest first.
    function setNeighbor(direction, post) {
        const cover = document.getElementById(direction + '-post-cover');
        cover.style.backgroundImage = 'url("' + (post.querySelector('cover')?.textContent.trim() || '') + '")';
        cover.querySelector('a').href = postPath(post);
        formatPostTitle(cover.querySelector('h2'), post.querySelector('title').textContent.trim());
    }
    setNeighbor('previous', posts[index + 1] || posts[index]);
    setNeighbor('next', posts[index - 1] || posts[index]);
    document.querySelector('.fh5co-navigation').style.display = '';
    const random = document.querySelector('.page-title .random-post');
    const others = posts.filter((post, i) => i !== index && postPath(post).startsWith('#'));
    random.hidden = !others.length;
    random.disabled = !others.length;
    random.onclick = () => {
        location.hash = postPath(others[Math.floor(Math.random() * others.length)]);
    };
}

async function showArticle(section, id, posts, postPath, isCurrent) {
    const index = posts.findIndex(post => post.querySelector('id').textContent.trim() === id);
    const post = posts[index];
    const content = document.getElementById('english-content');
    const title = document.getElementById('post-title');
    if (!post) {
        title.textContent = 'Post not found';
        content.removeAttribute('aria-busy');
        return;
    }
    // A shared reader URL can also be bookmarked with the ID of a standalone tool.
    const path = postPath(post);
    if (!path.startsWith('#')) {
        location.replace(path);
        return;
    }
    const text = tag => post.querySelector(tag)?.textContent.trim() || '';
    const route = '#' + section + '/post/' + id;
    document.title = text('title');
    document.documentElement.lang = section === 'chinese' ? 'zh-Hans' : 'en';
    document.querySelector('meta[name="description"]').content = text('description');
    formatPostTitle(title, document.title);
    document.getElementById('post-date').textContent = text('date');
    const cover = text('cover');
    if (cover) {
        const image = new Image();
        image.alt = '';
        image.onerror = () => image.remove();
        image.src = cover;
        document.querySelector('.article-photo').append(image);
    }
    showNeighbors(posts, index, postPath);

    const comments = loadScript('../gitalk/gitalk.min.js?v=2.0.0-beta.2').catch(() => null);
    let source;
    try {
        [source] = await Promise.all([articleSource(post, section, id), prepareMarkdown(section)]);
    } catch {
        if (isCurrent()) offerArticleRetry(() => {
            beginArticle();
            showArticle(section, id, posts, postPath, isCurrent);
        });
        return;
    }
    if (!isCurrent()) return;
    content.replaceChildren();
    if (text('audio')) addAudio(content, section, text('audio'));
    renderMarkdown(content, source, section, id);
    finishArticle(content, route);
    startReaderEffects(section, isCurrent).catch(error => console.warn('Reader animation unavailable', error));
    content.removeAttribute('aria-busy');
    comments.then(() => {
        if (isCurrent() && window.Gitalk) renderComments(document.title);
    });
}

function addAudio(content, section, src) {
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.preload = 'auto';
    audio.src = src;
    if (section === 'english' || section === 'developer') audio.className = 'fixed-audio';
    content.append(audio);
    if (section !== 'english') return;
    audio.id = 'audiojs';
    audio.volume = 0.6;
    audio.onended = () => document.getElementById('next-post-location').click();
    audio.play().catch(() => {
        if (audio.isConnected && audio.paused) {
            $(document).one('touchstart.lesson', () => {
                if (audio.isConnected && audio.paused) audio.play().catch(() => {});
            });
        }
    });
}

function renderMarkdown(content, source, section, id) {
    if (['english', 'japan', 'korean'].includes(section)) {
        const text = document.createElement('div');
        text.id = 'text-content';
        text.innerHTML = markdown.toHTML(source.replace(/\\n/g, '<br/>'))
            .replace(/&lt;br\/&gt;/g, section === 'english' ? '<br/>' : '<br/><br/>')
            .replace(/&amp;rsquo;/g, "'");
        content.append(text);
        return;
    }
    const view = document.createElement('div');
    view.id = 'markdown-view';
    content.append(view);
    editormd.markdownToHTML(view.id, { markdown: source, tex: section === 'developer', autoLoadKaTeX: false });
    if (section === 'academic') {
        // Restore delimiters removed by Editor.md before typesetting the new post only.
        view.querySelectorAll('.editormd-tex').forEach(node => {
            node.textContent = node.matches('p') ? '\\[' + node.textContent + '\\]' : '\\(' + node.textContent + '\\)';
        });
        MathJax.Hub.Queue(['Typeset', MathJax.Hub, view]);
        if (id === '4') addProbabilityChart(view);
    }
    const diagram = view.querySelector('img[src$="/images/bagua.svg"]');
    if (section === 'chinese' && diagram) buildTrigram(diagram);
    view.querySelectorAll('pre.prettyprint').forEach(addCopyButton);
}

function addCopyButton(pre) {
    const button = document.createElement('button');
    button.className = 'copy-button';
    button.textContent = 'Copy';
    button.onclick = async () => {
        const lines = [...pre.querySelectorAll('ol.linenums > li')];
        const notification = document.createElement('div');
        notification.className = 'custom-alert';
        notification.setAttribute('role', 'status');
        try {
            const code = lines.length ? lines.map(line => line.textContent).join('\n') : pre.querySelector('code').textContent;
            await navigator.clipboard.writeText(code);
            notification.textContent = 'Copied to clipboard!';
        } catch {
            notification.textContent = 'Could not copy to clipboard.';
        }
        document.body.append(notification);
        setTimeout(() => notification.remove(), 1500);
    };
    pre.append(button);
}

function finishArticle(content, route) {
    for (const link of content.querySelectorAll('a[href]')) {
        const href = link.getAttribute('href');
        const post = href.match(/^(?:\.\/)?(developer|academic|chinese|japan|korean|english)(?:-single)?\.html\?id=(\d+)(?:#(.*))?$/);
        if (href.startsWith('#')) link.href = route + '/' + href.slice(1);
        else if (post) link.href = '#' + post[1] + '/post/' + post[2] + (post[3] ? '/' + post[3] : '');
        else {
            link.target = '_blank';
            link.rel = 'noopener';
        }
    }

    // Preserve Editor.md's own heading IDs and add readable section aliases.
    content.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach(heading => {
        const anchor = heading.querySelector(".reference-link") || heading;
        const slug = heading.textContent.trim().toLowerCase()
            .replace(/[^\p{L}\p{M}\p{N}_]+/gu, "-").replace(/^-|-$/g, "");
        if (!slug || anchor.id) return;
        let id = slug;
        let suffix = 1;
        while (document.getElementById(id)) id = slug + "-" + suffix++;
        anchor.id = id;
    });

    scrollToArticleSection(route);
}

function scrollToArticleSection(route) {
    const content = document.getElementById('english-content');
    let section = location.hash.slice(route.length + 1);
    if (!section) {
        window.scrollTo(0, 0);
        return;
    }
    try {
        section = decodeURIComponent(section);
    } catch {
        // A literal percent sign is valid in an element ID.
    }
    const target = document.getElementById(section);
    if (target && content.contains(target)) target.scrollIntoView();
}

// Only public GitHub App settings belong here. Keep credentials on the Worker.
const gitalkAuth = {
    clientID: "Iv23li0hAgDRodcfDvfT",
    proxy: "https://gitalk-proxy.michaelledger.workers.dev"
};

let disposeComments;
function renderComments(title, direct = false) {
    const owner = "MichaelLedger";
    const repo = "michaelledger.github.io";
    const [category, , articleId] = standalonePage ? [] : location.hash.slice(1).split("/");
    const id = standalonePage ? standalonePage.dataset.thread : category + "-" + articleId;
    const body = standalonePage ? document.querySelector('link[rel="canonical"]').href :
        location.origin + location.pathname + "#" + category + "/post/" + articleId;
    const host = document.getElementById("gitalk-container");

    // The Worker accepts OAuth returns only to the published blog.
    const canSignIn = !direct && location.origin === "https://michaelledger.github.io";
    const issues = "https://github.com/" + owner + "/" + repo + "/issues";
    const link = document.createElement("a");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.href = issues + "?q=label:Gitalk+label:" + id;
    link.textContent = "Comment on GitHub";

    const timeout = direct ? null : setTimeout(() => {
        // Never let Gitalk's default proxy redeem a session from our Worker.
        if (canSignIn && !hasGitalkSession()) {
            disposeComments();
            renderComments(title, true);
            return;
        }
        // Keep a pending sign-in alive and offer the article's issue search.
        host.append(link);
    }, 5000);

    const observer = new MutationObserver(() => {
        const empty = host.querySelector(".gt-no-init");
        const thread = host.querySelector('.gt-link-counts[href^="' + issues + '/"]');
        if (!empty && !thread && !host.querySelector(".gt-error")) return;
        observer.disconnect();
        clearTimeout(timeout);
        link.remove();
        if (canSignIn && thread) return;

        if (canSignIn && empty) {
            // Gitalk 2 beta renders a Discussions anchor as text, even in Issues mode.
            const english = category === "english";
            link.textContent = english ? "GitHub issue" : "GitHub Issue";
            empty.querySelector("p")?.replaceChildren(
                english ? "No matching " : "未找到与本文关联的 ", link,
                english ? " was found for this article." : "。"
            );
        } else if (empty) {
            const params = new URLSearchParams({ title, body, labels: "Gitalk," + id });
            link.href = issues + "/new?" + params;
            empty.replaceChildren(link);
        } else {
            if (thread) link.href = thread.href;
            host.append(link);
        }
    });
    observer.observe(host, { childList: true, subtree: true });

    const widget = new Gitalk({
        ...(canSignIn ? gitalkAuth : { clientID: "" }),
        owner, repo, id, title, body,
        admin: [owner],
        backend: "issues",
        language: category === "english" ? "en" : "zh-CN",
        stickyComposer: !standalonePage,
        minimizable: false
    });
    disposeComments = () => {
        observer.disconnect();
        clearTimeout(timeout);
        widget.destroy();
        host.replaceChildren();
        disposeComments = null;
    };
    widget.render(host);
    // Offer search immediately while the public GitHub API checks for an existing thread.
    if (direct) host.append(link);
}

function hasGitalkSession() {
    if (new URLSearchParams(location.search).has("gitalk_session")) return true;
    try {
        return "GT_SESSION" in localStorage;
    } catch {
        return true;
    }
}

if (standalonePage) {
    if (new URLSearchParams(location.search).has("gitalk_session")) {
        standalonePage.closest("dialog")?.showModal();
    }
    renderComments(document.title);
}
