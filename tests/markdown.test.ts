import assert from "node:assert/strict";
import { test } from "node:test";
import { DocError, toHtml } from "../server/docs/md.ts";

test("text", () => {
  for (const [given, want] of Object.entries({
    "a **b** *c* `d*e*` [f](g.html)": '<p>a <strong>b</strong> <em>c</em> <code>d*e*</code> <a href="g.html">f</a></p>',
    "2 < 3 & <your-name>": "<p>2 &lt; 3 &amp; &lt;your-name&gt;</p>",
    "<script>x</script>": "<p>&lt;script&gt;x&lt;/script&gt;</p>",
    "- a\n- b\n  - c": "<ul><li>a</li><li>b\n<ul><li>c</li></ul></li></ul>",
    "3. a\n4. b": '<ol start="3"><li>a</li><li>b</li></ol>',
    "text\n- a": "<p>text</p>\n<ul><li>a</li></ul>",
    "```Mac\na\n\n:::x\n{{ $json }}\n```": '<pre data-on="Mac">a\n\n:::x\n&#123;&#123; $json &#125;&#125;</pre>',
    ":::warning\nx\n:::": '<div class="note warn"><p>x</p></div>',
    "## A b {#c}": '<h2 id="c">A b</h2>',
  })) assert.equal(toHtml(given), want, given);
  assert.ok(toHtml("| a | b |\n| --- | --- |\n| `x \\| y` | z |").includes("<td><code>x | y</code></td><td>z</td>"));
});

test("mistakes are explained", () => {
  for (const bad of ["```Mac\nx", ":::note\nx", ":::", ":::foo\n:::", ":::steps\nx\n:::", "![](a)", "![a](https://x.y/z.png)", "see ![a](b) here", '![a](b "c")[d](e.html)', "[a](javascript:x)"]) assert.throws(() => toHtml(bad), DocError, bad);
});
