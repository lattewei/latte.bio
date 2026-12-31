/*
 * Browser adaptation of @traptitech/markdown-it-katex (MIT).
 * Source: https://github.com/traptitech/markdown-it-katex
 * Renders $...$ and $$...$$ with the global katex object.
 */
(function (root) {
  "use strict";

  function isValidDelim(state, pos) {
    var prevChar, nextChar,
      max = state.posMax,
      can_open = true,
      can_close = true;

    prevChar = pos > 0 ? state.src.charCodeAt(pos - 1) : -1;
    nextChar = pos + 1 <= max ? state.src.charCodeAt(pos + 1) : -1;

    // Non-whitespace conditions for opening and closing, and closing
    // delimiter must not be followed by a digit.
    if (prevChar === 0x20 || prevChar === 0x09 ||
      (nextChar >= 0x30 && nextChar <= 0x39)) {
      can_close = false;
    }
    if (nextChar === 0x20 || nextChar === 0x09) {
      can_open = false;
    }

    return { can_open: can_open, can_close: can_close };
  }

  function mathInline(state, silent) {
    var start, match, token, res, pos;

    if (state.src[state.pos] !== "$") { return false; }

    res = isValidDelim(state, state.pos);
    if (!res.can_open) {
      if (!silent) { state.pending += "$"; }
      state.pos += 1;
      return true;
    }

    // Find the next unescaped dollar sign.
    start = state.pos + 1;
    match = start;
    while ((match = state.src.indexOf("$", match)) !== -1) {
      pos = match - 1;
      while (state.src[pos] === "\\") { pos -= 1; }
      if ((match - pos) % 2 === 1) { break; }
      match += 1;
    }

    if (match === -1) {
      if (!silent) { state.pending += "$"; }
      state.pos = start;
      return true;
    }

    // Do not parse empty math ($$).
    if (match - start === 0) {
      if (!silent) { state.pending += "$$"; }
      state.pos = start + 1;
      return true;
    }

    res = isValidDelim(state, match);
    if (!res.can_close) {
      if (!silent) { state.pending += "$"; }
      state.pos = start;
      return true;
    }

    if (!silent) {
      token = state.push("math_inline", "math", 0);
      token.markup = "$";
      token.content = state.src.slice(start, match);
    }

    state.pos = match + 1;
    return true;
  }

  function mathBlock(state, start, end, silent) {
    var firstLine, lastLine, next, lastPos, found = false, token,
      pos = state.bMarks[start] + state.tShift[start],
      max = state.eMarks[start];

    if (pos + 2 > max) { return false; }
    if (state.src.slice(pos, pos + 2) !== "$$") { return false; }

    pos += 2;
    firstLine = state.src.slice(pos, max);

    if (silent) { return true; }
    if (firstLine.trim().slice(-2) === "$$") {
      firstLine = firstLine.trim().slice(0, -2);
      found = true;
    }

    for (next = start; !found;) {
      next += 1;
      if (next >= end) { break; }

      pos = state.bMarks[next] + state.tShift[next];
      max = state.eMarks[next];

      if (pos < max && state.tShift[next] < state.blkIndent) {
        break;
      }

      if (state.src.slice(pos, max).trim().slice(-2) === "$$") {
        lastPos = state.src.slice(0, max).lastIndexOf("$$");
        lastLine = state.src.slice(pos, lastPos);
        found = true;
      }
    }

    state.line = next + 1;

    token = state.push("math_block", "math", 0);
    token.block = true;
    token.content = (firstLine && firstLine.trim() ? firstLine + "\n" : "") +
      state.getLines(start + 1, next, state.tShift[start], true) +
      (lastLine && lastLine.trim() ? lastLine : "");
    token.map = [start, state.line];
    token.markup = "$$";
    return true;
  }

  function escapeHtml(unsafe) {
    return String(unsafe)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function mathPlugin(md, options) {
    options = options || {};
    var katex = options.katex || root.katex;
    var blockClass = options.blockClass || "";

    function renderLatex(latex, displayMode) {
      if (!katex) {
        return null;
      }
      try {
        return katex.renderToString(latex, {
          displayMode: displayMode,
          throwOnError: true,
          strict: "ignore"
        });
      } catch (error) {
        return null;
      }
    }

    function errorMarkup(latex, errorTag) {
      return "<" + errorTag + " class=\"katex-error\">" + escapeHtml(latex) + "</" + errorTag + ">";
    }

    function katexInline(latex) {
      var rendered = renderLatex(latex, false);
      if (rendered === null) {
        return "<code class=\"katex-error\">" + escapeHtml(latex) + "</code>";
      }
      return rendered;
    }

    function katexBlock(latex) {
      var rendered = renderLatex(latex, true);
      var className = "katex-block" + (blockClass ? " " + blockClass : "");
      if (rendered === null) {
        return "<p class=\"" + className + " katex-block-error\">" +
          errorMarkup(latex, "code") + "</p>";
      }
      return "<p class=\"" + className + "\">" + rendered + "</p>";
    }

    md.inline.ruler.after("escape", "math_inline", mathInline);
    md.block.ruler.after("blockquote", "math_block", mathBlock, {
      alt: ["paragraph", "reference", "blockquote", "list"]
    });
    md.renderer.rules.math_inline = function (tokens, idx) {
      return katexInline(tokens[idx].content);
    };
    md.renderer.rules.math_block = function (tokens, idx) {
      return katexBlock(tokens[idx].content) + "\n";
    };
  }

  root.markdownItKatex = mathPlugin;
})(typeof window !== "undefined" ? window : this);
