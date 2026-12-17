// Keep the article in the query string and leave the fragment for native links.
function legacyArticleURL() {
    const url = new URL(location.href);
    const legacy = new URLSearchParams(url.hash.slice(1));
    const id = legacy.get("id");
    if (/^\d+$/.test(id)) {
        url.searchParams.set("id", id);
        url.hash = legacy.get("section") || "";
    } else if (!url.searchParams.has("id") && url.pathname.endsWith("/developer-single.html")
            && url.hash === "#create-the-files") {
        // The original link from post 51 was shared without its article ID.
        url.searchParams.set("id", "51");
    } else {
        return null;
    }
    return url;
}

// Standalone tools load this script with defer and own their query string and fragment.
const standalonePage = document.querySelector("#gitalk-container[data-thread]");
const legacyURL = !standalonePage && legacyArticleURL();
if (legacyURL) history.replaceState(history.state, "", legacyURL);
let articleId = new URLSearchParams(location.search).get("id");

async function loadArticleFile(path, dataType) {
    const read = url => $.ajax({ url, dataType, timeout: 300000 });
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
    const body = document.getElementById("text-content") || document.getElementById("english-content");
    body.replaceChildren(button);
}

function loadArticleFeed(path, ready) {
    loadArticleFile(path, "xml").then(ready, () => offerArticleRetry(() => loadArticleFeed(path, ready)));
}

// Each reader keeps its own Markdown, math and media renderer and one loaded feed.
function initArticleNavigation(render, folder) {
    const content = document.getElementById("english-content");
    const reader = location.pathname.split("/").pop();
    const posts = dataList.filter(post => post.location.startsWith(reader + "?id="));
    let revision = 0;

    async function show(id, initial = false) {
        const post = dataList.find(item => item.id === id);
        if (!post) return;
        const request = ++revision;
        articleId = id;
        content.setAttribute("aria-busy", "true");
        content.querySelectorAll("audio").forEach(audio => audio.pause());
        disposeComments?.();
        if (!initial) window.scrollTo(0, 0);

        if (folder && post.markdown === undefined) {
            try {
                post.markdown = await loadArticleFile(`../markdowns/${folder}/${folder}_${id}.md`, "text");
            } catch {
                // Older entries can carry the entire post in the XML feed.
                if (post.content.trim()) post.markdown = post.content;
            }
        }
        // A slow response must never replace a newer choice or a Back navigation.
        if (request !== revision) return;
        render(content.id, id, post.markdown);
        if (folder && post.markdown === undefined) offerArticleRetry(() => show(id));
        content.removeAttribute("aria-busy");
    }

    function navigate(post) {
        if (post.id === articleId) return;
        history.pushState(null, "", post.location);
        show(post.id);
    }

    for (const link of document.querySelectorAll("#pervious-post-location, #next-post-location")) {
        link.addEventListener("click", event => {
            if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
                event.shiftKey || event.altKey) return;
            // Standalone tools and alphabet charts still need their own document.
            const post = posts.find(item => item.location === link.getAttribute("href"));
            if (!post) return;
            event.preventDefault();
            navigate(post);
        });
    }
    const random = document.querySelector(".page-title .random-post");
    if (posts.length > 1) {
        random.disabled = false;
        random.onclick = () => {
            const others = posts.filter(post => post.id !== articleId);
            navigate(others[Math.floor(Math.random() * others.length)]);
        };
    } else {
        random.remove();
    }

    function restore() {
        const legacy = legacyArticleURL();
        if (legacy) history.replaceState(history.state, "", legacy);
        const id = new URLSearchParams(location.search).get("id");
        if (id !== articleId) show(id);
    }
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    show(articleId, true);
}

function finishArticle(title) {
    if (title.includes('`')) formatPostTitle(document.getElementById('post-title'), title);
    const content = document.getElementById("english-content");
    content.querySelectorAll('a[href^="#"]').forEach(link => {
        link.target = "_self";
    });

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

    // Markdown loads asynchronously, after the browser's initial anchor lookup.
    let section = location.hash.slice(1);
    try {
        section = decodeURIComponent(section);
    } catch {
        // A literal percent sign is valid in an element ID.
    }
    const target = document.getElementById(section);
    if (target && content.contains(target)) target.scrollIntoView();

    renderComments(title);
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
    const category = location.pathname.split("/").pop().replace(/(-single)?\.html$/, "");
    const id = standalonePage ? standalonePage.dataset.thread : category + "-" + articleId;
    const body = standalonePage ? document.querySelector('link[rel="canonical"]').href :
        location.origin + location.pathname + "?id=" + articleId;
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
