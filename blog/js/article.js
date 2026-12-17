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
const articleId = new URLSearchParams(location.search).get("id");

if (!standalonePage) window.addEventListener("hashchange", () => {
    const url = legacyArticleURL();
    if (url) location.replace(url);
});

function finishArticle(title) {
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
            observer.disconnect();
            widget.destroy();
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
