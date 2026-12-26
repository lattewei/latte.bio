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
    var inner = item.image
      ? '<img src="' +
        escapeHtml(item.image) +
        '" alt="" loading="lazy" decoding="async" width="48" height="48" />'
      : '<span class="event-thumb-fallback" aria-hidden="true"></span>';
    if (item.href) {
      return (
        '<a class="event-thumb" href="' +
        escapeHtml(item.href) +
        '" target="_blank" rel="noopener noreferrer" aria-label="' +
        label +
        '">' +
        inner +
        "</a>"
      );
    }
    return '<span class="event-thumb" aria-hidden="true">' + inner + "</span>";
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
            thumb(item) +
            '<a class="event-main"' +
            linkAttrs +
            ">" +
            '<span class="event-head">' +
            '<span class="event-title">' +
            escapeHtml(item.title) +
            "</span>" +
            timeEl(item) +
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
