(function () {
  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function allEvents() {
    return (window.EVENTS || []).slice();
  }

  function plainDescription(item) {
    var text = item.description || "";
    if (item.descriptionLink && item.descriptionLink.text) {
      text += item.descriptionLink.text;
    }
    return text;
  }

  function formatDescription(item) {
    var html = item.description ? escapeHtml(item.description) : "";
    if (item.descriptionLink && item.descriptionLink.text && item.descriptionLink.href) {
      html +=
        '<a class="link-accent" href="' +
        escapeHtml(item.descriptionLink.href) +
        '" target="_blank" rel="noopener noreferrer">' +
        escapeHtml(item.descriptionLink.text) +
        "</a>";
    }
    return html;
  }

  function thumb(item) {
    var label = escapeHtml(item.title || "Event");
    var desc = plainDescription(item);
    if (desc) label += " — " + escapeHtml(desc);
    var inner = item.image
      ? '<img src="' +
        escapeHtml(item.image) +
        '" alt="" loading="lazy" decoding="async" width="56" height="56" />'
      : '<span class="event-thumb-fallback" aria-hidden="true"></span>';
    var cls = ' class="event-thumb"';
    if (item.href) {
      return (
        '<a' +
        cls +
        ' href="' +
        escapeHtml(item.href) +
        '" target="_blank" rel="noopener noreferrer" aria-label="' +
        label +
        '">' +
        inner +
        "</a>"
      );
    }
    return '<span' + cls + ' aria-label="' + label + '">' + inner + "</span>";
  }

  function timeEl(item) {
    var label = escapeHtml(item.dateLabel || item.date || "");
    if (item.date) {
      return (
        '<time class="event-date" datetime="' +
        escapeHtml(item.date) +
        '">' +
        label +
        "</time>"
      );
    }
    return '<span class="event-date">' + label + "</span>";
  }

  function render(root) {
    var items = allEvents();
    if (!items.length) {
      root.innerHTML = '<p class="entry-body">Nothing yet.</p>';
      return;
    }
    root.innerHTML =
      '<ul class="events-list">' +
      items
        .map(function (item) {
          var desc = formatDescription(item);
          var linkAttrs = item.href
            ? ' href="' +
              escapeHtml(item.href) +
              '" target="_blank" rel="noopener noreferrer"'
            : "";
          return (
            '<li class="event-item">' +
            '<div class="event-when">' +
            timeEl(item) +
            "</div>" +
            '<a class="event-main"' +
            linkAttrs +
            ">" +
            '<span class="event-title">' +
            escapeHtml(item.title) +
            "</span>" +
            (desc
              ? '<span class="event-desc">' + desc + "</span>"
              : "") +
            "</a>" +
            "</li>"
          );
        })
        .join("") +
      "</ul>";
  }

  var root = document.querySelector("[data-events]");
  if (root) render(root);
})();
