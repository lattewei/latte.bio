(function () {
  "use strict";

  var DEFAULT_TITLE = "Research · latte";
  var ARTICLE_DIR = "articles/";
  var WORDS_PER_MINUTE = 200;

  var content = document.getElementById("main");
  var md = null;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeAttr(value) {
    return escapeHtml(value);
  }

  /* Dates and reading time. */

  function formatDate(value, short) {
    if (!value) return "";
    var date = new Date(value);
    if (isNaN(date.getTime())) return value;
    var options = {
      year: "numeric",
      month: short ? "short" : "long",
      day: "numeric",
      timeZone: "UTC"
    };
    try {
      return new Intl.DateTimeFormat("en", options).format(date);
    } catch (error) {
      return value;
    }
  }

  function readingMinutes(body) {
    var plain = body
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/\$\$[\s\S]*?\$\$/g, " ")
      .replace(/\$[^$\n]*\$/g, " ")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/<[^>]+>/g, " ")
      .replace(/[#>*_`|-]/g, " ");
    var words = plain.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
  }

  /* Article loading. */

  function articleUrl(file) {
    return ARTICLE_DIR + String(file).split("/").map(encodeURIComponent).join("/");
  }

  function fetchText(url) {
    return fetch(url, { cache: "no-cache" }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status + " for " + url);
      return response.text();
    });
  }

  function parseArticle(raw, file) {
    var text = String(raw).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    var meta = {};
    var match = text.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
    if (match) {
      text = text.slice(match[0].length);
      match[1].split("\n").forEach(function (line) {
        var pair = line.match(/^([A-Za-z0-9_-]+)[ \t]*:[ \t]*(.*)$/);
        if (!pair) return;
        var key = pair[1].toLowerCase();
        var value = pair[2].trim();
        if (
          (value.charAt(0) === "\"" && value.charAt(value.length - 1) === "\"") ||
          (value.charAt(0) === "'" && value.charAt(value.length - 1) === "'")
        ) {
          value = value.slice(1, -1);
        }
        meta[key] = value;
      });
    }
    var slug = String(file).replace(/^.*\//, "").replace(/\.(md|markdown)$/i, "");
    var date = meta.date || "";
    var timestamp = date ? Date.parse(date) : NaN;
    return {
      file: file,
      slug: slug,
      title: meta.title || slug,
      description: meta.description || "",
      date: date,
      timestamp: timestamp,
      dateLabel: formatDate(date, false),
      dateShort: formatDate(date, true),
      body: text.trim(),
      readingMinutes: readingMinutes(text)
    };
  }

  function compareNotes(a, b) {
    var aValid = !isNaN(a.timestamp);
    var bValid = !isNaN(b.timestamp);
    if (aValid && bValid && a.timestamp !== b.timestamp) return b.timestamp - a.timestamp;
    if (aValid !== bValid) return aValid ? -1 : 1;
    return a.title.localeCompare(b.title);
  }

  function loadNotes() {
    return fetch("articles.json", { cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status + " for articles.json");
        return response.json();
      })
      .then(function (data) {
        var files = Array.isArray(data) ? data : data && data.articles;
        if (!Array.isArray(files)) throw new Error("articles.json has no articles list");
        return Promise.all(
          files.map(function (file) {
            return fetchText(articleUrl(file))
              .then(function (text) {
                return parseArticle(text, file);
              })
              .catch(function (error) {
                console.warn("Research: could not load " + file, error);
                return null;
              });
          })
        );
      })
      .then(function (notes) {
        return notes.filter(Boolean).sort(compareNotes);
      });
  }

  /* Markdown and math rendering. */

  function slugify(text) {
    return String(text)
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function uniqueId(text, env) {
    var base = slugify(text) || "section";
    var id = base;
    var count = 2;
    while (env.usedIds[id]) {
      id = base + "-" + count;
      count += 1;
    }
    env.usedIds[id] = true;
    return id;
  }

  function plainInline(text) {
    return String(text)
      .replace(/\$([^$\n]+)\$/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/<[^>]+>/g, "")
      .replace(/[*_~]/g, "")
      .trim();
  }

  function createRenderer() {
    if (!window.markdownit || !window.katex || !window.markdownItKatex) return null;
    return window.markdownit({
      html: true,
      linkify: true,
      typographer: true
    }).use(window.markdownItKatex, { katex: window.katex });
  }

  function renderMarkdown(source) {
    md.renderer.rules.heading_open = function (tokens, idx, options, env, self) {
      var token = tokens[idx];
      var inline = tokens[idx + 1];
      var raw = inline && inline.type === "inline" ? inline.content : "";
      var text = plainInline(raw);
      if (text) token.attrSet("id", uniqueId(text, env));
      return self.renderToken(tokens, idx, options);
    };
    return md.render(source, { usedIds: Object.create(null) });
  }

  function prepareContent(html) {
    var template = document.createElement("template");
    template.innerHTML = html;
    var root = template.content;
    var articlesBase = new URL(ARTICLE_DIR, window.location.href);

    Array.prototype.forEach.call(root.querySelectorAll("table"), function (table) {
      var wrapper = document.createElement("div");
      wrapper.className = "table-wrap";
      wrapper.tabIndex = 0;
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });

    Array.prototype.forEach.call(root.querySelectorAll("a[href]"), function (link) {
      var raw = link.getAttribute("href");
      if (!raw || raw.charAt(0) === "#") return;

      var markdownLink = raw.match(/^(?:\.\/)?([A-Za-z0-9._-]+)\.md(#[^?]*)?$/i);
      if (markdownLink) {
        link.setAttribute(
          "href",
          "?article=" + encodeURIComponent(markdownLink[1]) + (markdownLink[2] || "")
        );
        return;
      }

      if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.slice(0, 2) === "//") {
        var resolved;
        try {
          resolved = new URL(raw, window.location.href);
        } catch (error) {
          return;
        }
        if (
          (resolved.protocol === "http:" || resolved.protocol === "https:") &&
          resolved.origin !== window.location.origin
        ) {
          link.setAttribute("target", "_blank");
          link.setAttribute("rel", "noopener noreferrer");
        }
        return;
      }

      try {
        link.setAttribute("href", new URL(raw, articlesBase).href);
      } catch (error) {
        /* Keep the original href. */
      }
    });

    Array.prototype.forEach.call(root.querySelectorAll("img"), function (img) {
      var raw = img.getAttribute("src");
      if (
        raw &&
        raw.charAt(0) !== "/" &&
        raw.slice(0, 2) !== "//" &&
        !/^[a-z][a-z0-9+.-]*:/i.test(raw)
      ) {
        try {
          img.setAttribute("src", new URL(raw, articlesBase).href);
        } catch (error) {
          /* Keep the original src. */
        }
      }
      img.setAttribute("loading", "lazy");
      img.setAttribute("decoding", "async");
    });

    Array.prototype.forEach.call(root.querySelectorAll("p"), function (paragraph) {
      if (paragraph.children.length !== 1 || paragraph.children[0].tagName !== "IMG") return;
      if (paragraph.textContent.trim() !== "") return;

      var img = paragraph.children[0];
      var caption = img.getAttribute("title");
      var figure = document.createElement("figure");
      paragraph.parentNode.replaceChild(figure, paragraph);
      figure.appendChild(img);

      if (caption) {
        img.removeAttribute("title");
        var figcaption = document.createElement("figcaption");
        figcaption.textContent = caption;
        figure.appendChild(figcaption);
      }
    });

    return template;
  }

  function scrollToHash() {
    if (!window.location.hash) return;
    var id;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch (error) {
      return;
    }
    var target = document.getElementById(id);
    if (!target) return;
    window.requestAnimationFrame(function () {
      target.scrollIntoView();
    });
  }

  function renderOverview(notes) {
    var list;
    if (notes.length) {
      list =
        '<ul class="note-list">' +
        notes
          .map(function (note) {
            var meta = [];
            if (note.dateLabel) {
              meta.push(
                '<time datetime="' +
                  escapeAttr(note.date) +
                  '">' +
                  escapeHtml(note.dateLabel) +
                  "</time>"
              );
            }
            meta.push("<span>" + note.readingMinutes + " min read</span>");
            var metaHtml = meta.join('<span class="note-item-sep" aria-hidden="true">·</span>');
            var description = note.description
              ? '<p class="note-item-desc">' + escapeHtml(note.description) + "</p>"
              : "";
            return (
              '<li class="note-item">' +
              '<p class="note-item-meta">' +
              metaHtml +
              "</p>" +
              '<div class="note-item-main">' +
              '<h2 class="note-item-title"><a href="?article=' +
              encodeURIComponent(note.slug) +
              '">' +
              escapeHtml(note.title) +
              "</a></h2>" +
              description +
              "</div>" +
              '<span class="note-item-arrow" aria-hidden="true">→</span>' +
              "</li>"
            );
          })
          .join("") +
        "</ul>";
    } else {
      list = '<p class="note-empty">No notes yet.</p>';
    }

    content.innerHTML =
      '<article class="note note-overview">' +
      '<header class="note-header">' +
      '<h1 class="note-title">Research</h1>' +
      '<p class="note-lede">Articles and notes from my projects, starting with a digital twin of a photovoltaic panel.</p>' +
      "</header>" +
      '<section aria-label="Notes">' +
      list +
      "</section>" +
      "</article>";
    document.title = DEFAULT_TITLE;
    scrollToHash();
  }

  function renderNote(note) {
    var template = prepareContent(renderMarkdown(note.body));

    var metaParts = [];
    if (note.dateLabel) {
      metaParts.push(
        '<time datetime="' + escapeAttr(note.date) + '">' + escapeHtml(note.dateLabel) + "</time>"
      );
    }
    metaParts.push("<span>" + note.readingMinutes + " min read</span>");
    var metaHtml = metaParts.join('<span class="note-meta-dot" aria-hidden="true">·</span>');

    var article = document.createElement("article");
    article.className = "note";

    var header = document.createElement("header");
    header.className = "note-header";
    header.innerHTML =
      '<p class="note-meta">' +
      metaHtml +
      "</p>" +
      '<h1 class="note-title">' +
      escapeHtml(note.title) +
      "</h1>" +
      (note.description ? '<p class="note-lede">' + escapeHtml(note.description) + "</p>" : "");
    article.appendChild(header);

    var body = document.createElement("div");
    body.className = "note-body";
    body.appendChild(template.content);
    article.appendChild(body);

    content.innerHTML = "";
    content.appendChild(article);

    document.title = note.title + " · Research · latte";
    scrollToHash();
  }

  function renderMissing(slug) {
    content.innerHTML =
      '<article class="note">' +
      '<header class="note-header">' +
      '<h1 class="note-title">Note not found</h1>' +
      '<p class="note-lede">No note matches &quot;' +
      escapeHtml(slug) +
      '&quot; in this research section.</p>' +
      "</header>" +
      '<p><a href="./">Back to overview</a></p>' +
      "</article>";
    document.title = "Note not found · Research · latte";
  }

  function init() {
    md = createRenderer();
    if (!md) {
      content.innerHTML =
        '<p class="research-status">The Markdown renderer could not be loaded, so the notes cannot be displayed.</p>';
      return;
    }

    content.innerHTML = '<p class="research-status">Loading notes...</p>';

    loadNotes()
      .then(function (notes) {
        var slug = new URLSearchParams(window.location.search).get("article");
        if (!slug) {
          renderOverview(notes);
          return;
        }
        var note = null;
        for (var i = 0; i < notes.length; i++) {
          if (notes[i].slug === slug) {
            note = notes[i];
            break;
          }
        }
        if (!note) {
          renderMissing(slug);
          return;
        }
        renderNote(note);
      })
      .catch(function (error) {
        console.warn("Research: could not load the notes", error);
        content.innerHTML =
          '<p class="research-status">Could not load the notes, which requires serving the site over HTTP rather than opening the file directly. <a href="./">Try again</a></p>';
      });
  }

  init();
})();
