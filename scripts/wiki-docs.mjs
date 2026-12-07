import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseHTML } from "linkedom";

const root = resolve(import.meta.dir, "..");
const wikiRoot = resolve(root, "droid-wiki");
const repository = "https://github.com/IZRINO/delta-auto-tools";
const read = (file) => readFileSync(file, "utf8").replace(/^\uFEFF/, "");
const slash = (path) => path.replaceAll("\\", "/");
const git = (cwd, ...args) => {
    const result = execFileSync(process.env.DELTA_WIKI_GIT ?? "git", args, { cwd, encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
    if (!result) throw new Error("Git 未返回输出。若 Windows 使用 Git shim，请将 DELTA_WIKI_GIT 指向 Git 可执行文件。");
    return result;
};
const local = (url) => !/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(url);
const destination = (url) => /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(url).slice(1).map((part) => part ?? "");
const encodeLink = (url) => encodeURI(url).replace(/%25(?=[a-f\d]{2})/gi, "%");
const absolutePath = /(?:^|[\s(<[="'`])(?:[A-Za-z]:[\\/]|file:\/\/\/|\\\\[^\\\s]+\\[^\\\s]+|\/(?:home|Users|mnt|tmp|private\/tmp|var\/tmp|workspace|workspaces|Volumes|root|path\/to)\/)[^\s<>"`)\]]*/;

function document(source) {
    const html = Bun.markdown.html(source);
    return parseHTML(`<html><body>${html}</body></html>`).document;
}

function links(doc) {
    return Array.from(doc.querySelectorAll("a[href], img[src], source[src]"), (node) => [
        node.getAttribute("href") ?? node.getAttribute("src"),
        node.localName !== "a",
    ]);
}

function anchors(doc) {
    const known = new Set();
    for (const heading of doc.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
        const base = heading.textContent.toLowerCase().replace(/[^\p{L}\p{N}\p{M}_ -]/gu, "").replaceAll(" ", "-");
        let slug = base;
        for (let i = 1; known.has(slug); i++) slug = `${base}-${i}`;
        known.add(slug);
    }
    for (const node of doc.querySelectorAll("[id], a[name]")) {
        known.add(node.id || node.getAttribute("name"));
    }
    return known;
}

function metadata() {
    const meta = JSON.parse(read(resolve(wikiRoot, ".wiki-meta.json")));
    const files = readdirSync(wikiRoot, { recursive: true })
        .map(slash).filter((name) => name.endsWith(".md")).sort();
    const order = meta.pageOrder;
    if (meta.pageCount !== files.length || JSON.stringify([...order].sort()) !== JSON.stringify(files)) {
        throw new Error("Wiki 元数据与 Markdown 页面不一致，请检查 pageCount 和 pageOrder。");
    }
    return meta;
}

async function check(mermaidDir) {
    const names = [...new Set(git(root, "ls-files", "-z", "--cached", "--others", "--exclude-standard").split("\0"))]
        .filter(Boolean);
    const files = new Set(names);
    const dirs = new Set(["."]);
    for (const name of names) {
        for (let dir = dirname(name); dir !== "." && !dirs.has(slash(dir)); dir = dirname(dir)) dirs.add(slash(dir));
    }
    const excludedDocPrefixes = ["docs/superpowers/", ".agents/skills/", ".claude/skills/", ".factory/skills/"];
    const docs = names.filter((name) =>
        /\.md$/i.test(name)
        && !excludedDocPrefixes.some((prefix) => name.startsWith(prefix))
        && existsSync(resolve(root, name))
    );
    const issues = [];
    const diagrams = [];
    const headingCache = new Map();
    let localLinks = 0;
    let externalLinks = 0;
    for (const name of docs) {
        const file = resolve(root, name);
        const source = read(file);
        const doc = document(source);
        source.split(/\r?\n/).forEach((line, i) => {
            const match = absolutePath.exec(line);
            if (match) issues.push(`${name}:${i + 1} 本机绝对路径 ${match[0].trim()}`);
        });
        for (const [url] of links(doc)) {
            if (!local(url)) {
                externalLinks++;
                continue;
            }
            localLinks++;
            let [path, , fragment] = destination(url);
            try {
                path = decodeURIComponent(path);
                fragment = decodeURIComponent(fragment.slice(1));
            } catch {
                issues.push(`${name} 无效百分号编码 ${url}`);
                continue;
            }
            if (path.startsWith("/") || path.startsWith("\\") || isAbsolute(path)) {
                issues.push(`${name} 非相对链接 ${url}`);
                continue;
            }
            const target = path ? resolve(dirname(file), path) : file;
            const targetName = slash(relative(root, target)) || ".";
            if (!existsSync(target) || (!files.has(targetName) && !dirs.has(targetName))) {
                issues.push(`${name} 断链 ${url}`);
                continue;
            }
            if (!fragment) continue;
            const line = /^L(\d+)(?:-L?(\d+))?$/.exec(fragment);
            if (line && files.has(targetName)) {
                const count = read(target).replace(/\r?\n$/, "").split(/\r?\n/).length;
                const start = Number(line[1]);
                const end = Number(line[2] ?? line[1]);
                if (start < 1 || end < start || end > count) issues.push(`${name} 行号越界 ${url}（共 ${count} 行）`);
            } else if (/\.md$/i.test(targetName)) {
                if (!headingCache.has(target)) headingCache.set(target, anchors(target === file ? doc : document(read(target))));
                if (!headingCache.get(target).has(fragment)) issues.push(`${name} 失效锚点 ${url}`);
            } else {
                issues.push(`${name} 无法校验锚点 ${url}`);
            }
        }
        for (const diagram of doc.querySelectorAll("pre > code.language-mermaid")) {
            diagrams.push([name, diagram.textContent]);
        }
    }
    try {
        metadata();
    } catch (error) {
        issues.push(error.message);
    }
    if (mermaidDir) {
        const require = createRequire(resolve(mermaidDir, "package.json"));
        const { JSDOM } = require("jsdom");
        const { window } = new JSDOM("");
        Object.assign(globalThis, { window, document: window.document });
        const { default: mermaid } = await import(pathToFileURL(require.resolve("mermaid")).href);
        mermaid.initialize({ startOnLoad: false });
        for (const [index, [name, code]] of diagrams.entries()) {
            try {
                await mermaid.parse(code);
            } catch (error) {
                issues.push(`${name} Mermaid #${index + 1}\n${error.message}`);
            }
        }
        window.close();
    }
    console.log(`检查 ${docs.length} 份 Markdown、${localLinks} 个仓库链接。另有 ${externalLinks} 个外部链接。`);
    console.log(mermaidDir ? `解析 ${diagrams.length} 个 Mermaid 图。` : `发现 ${diagrams.length} 个 Mermaid 图。本次未调用 Mermaid 解析器。`);
    if (issues.length) {
        console.error(issues.join("\n"));
        console.error(`发现 ${issues.length} 项问题。`);
        process.exitCode = 1;
    }
}

function sync(wikiDir) {
    const checkout = realpathSync(wikiDir);
    const origin = git(checkout, "remote", "get-url", "origin").trim().toLowerCase().replace(/\.git$/, "");
    if (realpathSync(git(checkout, "rev-parse", "--show-toplevel").trim()) !== checkout || origin !== `${repository.toLowerCase()}.wiki`) {
        throw new Error("同步目标必须是该项目 GitHub Wiki 克隆的根目录。");
    }
    const { pageOrder, topLevelSections } = metadata();
    const slugs = new Map(pageOrder.map((name) => [
        name, name.replace(/\/index\.md$/, ".md").replaceAll("/", "--").replace(/\.md$/, ""),
    ]));
    if (slugs.size !== new Set(slugs.values()).size) throw new Error("Wiki slug 冲突。");
    const pages = new Map();
    const titles = new Map();
    for (const [name, slug] of slugs) {
        const file = resolve(wikiRoot, name);
        const markdown = read(file).replace(/\r\n/g, "\n");
        const doc = document(markdown);
        titles.set(name, doc.querySelector("h1")?.textContent.trim() ?? slug);
        const original = links(doc);
        const rewrites = new Map();
        const expected = original.map(([url, image]) => {
            const [path, query, fragment] = destination(url);
            if (!local(url) || !path) return [url, image];
            const target = resolve(dirname(file), decodeURIComponent(path));
            const wikiPath = slash(relative(wikiRoot, target));
            const repoPath = slash(relative(root, target));
            if (!existsSync(target) || repoPath.startsWith("../") || isAbsolute(repoPath)) throw new Error(`${name} 断链 ${url}`);
            const kind = statSync(target).isDirectory() ? "tree" : "blob";
            const repoUrl = image ? "https://raw.githubusercontent.com/IZRINO/delta-auto-tools" : `${repository}/${kind}`;
            const newPath = slugs.get(wikiPath) ?? `${repoUrl}/master/${repoPath.split("/").map(encodeURIComponent).join("/")}`;
            const rewritten = `${newPath}${query}${fragment}`;
            if (rewrites.has(url) && rewrites.get(url) !== rewritten) throw new Error(`${name} 重复使用图片与普通链接的目标 ${url}`);
            rewrites.set(url, rewritten);
            return [rewritten, image];
        });
        let fence = "";
        const page = markdown.split("\n").map((line) => {
            const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
            if (fence) {
                if (marker?.[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = "";
                return line;
            }
            if (marker) {
                fence = marker[1];
                return line;
            }
            // ponytail: 保留当前 Wiki 使用的 Markdown 行内链接和引用定义。解析后比较链接，遗漏即停止同步。
            return line.replace(/(`+)(.*?)\1|(\]\([ \t]*|^ {0,3}\[[^\]]+\]:[ \t]*)(<([^>]+)>|[^\s)]+)/g,
                (match, ticks, _code, prefix, raw, bracketed) => {
                    if (ticks) return match;
                    const key = bracketed ?? raw;
                    const rewritten = rewrites.get(key) ?? rewrites.get(encodeLink(key));
                    return rewritten ? `${prefix}${rewritten}` : match;
                });
        }).join("\n");
        const actual = links(document(page));
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
            const index = expected.findIndex((link, i) => JSON.stringify(link) !== JSON.stringify(actual[i]));
            throw new Error(`${name} Wiki 链接改写结果不符：${actual[index]?.[0]} → ${expected[index]?.[0]}`);
        }
        pages.set(`${slug}.md`, page);
    }
    pages.set("Home.md", pages.get("overview.md"));
    pages.set("features--audio.md", "# 音频触发器\n\n> [!NOTE]\n> 音频播放已并入识别触发。见[识别触发](features--recognition)。\n");
    const sidebar = topLevelSections.map((section) => {
        const items = pageOrder.filter((name) => name === `${section}.md` || name.startsWith(`${section}/`));
        if (!items.length) throw new Error(`Wiki 侧栏缺少对应分类页面 ${section}`);
        return items.map((name, i) => {
            const slug = name === "overview/index.md" ? "Home" : slugs.get(name);
            const title = titles.get(name).replaceAll("[", "\\[").replaceAll("]", "\\]");
            return `${i ? "  - " : "### "}[${title}](${slug})`;
        }).join("\n");
    }).join("\n\n---\n\n");
    pages.set("_Sidebar.md", `${sidebar}\n`);
    const rendered = new Map(Array.from(pages, ([name, content]) => [name, document(content)]));
    for (const [name, doc] of rendered) {
        for (const [url] of links(doc)) {
            if (!local(url)) continue;
            const [path, , fragment] = destination(url);
            const target = rendered.get(path ? `${path}.md` : name);
            if (!target || (fragment && !anchors(target).has(decodeURIComponent(fragment.slice(1))))) {
                throw new Error(`${name} Wiki 链接或锚点无效：${url}`);
            }
        }
    }
    for (const [name, content] of pages) {
        const file = resolve(checkout, name);
        if (!existsSync(file) || read(file).replace(/\r\n/g, "\n") !== content) writeFileSync(file, content);
    }
    console.log(`同步 ${pageOrder.length} 个内容页、首页、侧栏及音频旧址，共 ${pages.size} 个文件。`);
}

const [command, directory] = process.argv.slice(2);
if (command === "check") await check(directory);
else if (command === "sync" && directory) sync(directory);
else {
    console.error("用法：bun scripts/wiki-docs.mjs check [Mermaid 依赖目录] | sync <Wiki 克隆目录>");
    process.exitCode = 1;
}
