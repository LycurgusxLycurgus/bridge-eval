Here is an essay grader that runs in your browser. I assumed **general academic essays at high school level, scored out of 100**.

**To use it:** paste the code below into Notepad, save it as `essay-grader.html` (set "Save as type" to "All files"), and double-click it. For each essay, type the student's name, pick a level for each criterion, add a note, and click **Save grade**. **Export CSV** gives you a gradebook that opens in Excel.

```html
<!doctype html>
<meta charset="utf-8">
<title>Essay Grader</title>
<style>
  body{font-family:system-ui,sans-serif;max-width:720px;margin:2em auto;padding:0 1em}
  label{display:block;margin:1em 0 .3em;font-weight:600}
  input,select,textarea{width:100%;padding:.5em;box-sizing:border-box;font:inherit}
  button{margin:1em .5em 0 0;padding:.6em 1em}
  pre{white-space:pre-wrap;background:#f3f3f3;padding:1em}
</style>
<h1>Essay Grader</h1>
<label for="name">Student</label><input id="name">
<label for="title">Essay title</label><input id="title">
<div id="rubric"></div>
<label for="note">Comment to student</label><textarea id="note" rows="4"></textarea>
<h2 id="total"></h2>
<pre id="feedback"></pre>
<button id="save">Save grade</button><button id="export">Export CSV</button>
<p id="status"></p>
<script>
const criteria = [
  ["Thesis and focus", 20, "a clear, arguable thesis held throughout", "stating a specific, arguable thesis and keeping to it"],
  ["Evidence and analysis", 30, "relevant evidence that is well explained", "explaining how each piece of evidence supports your point"],
  ["Organization", 20, "a logical structure with smooth transitions", "giving each paragraph one idea and linking paragraphs"],
  ["Style and voice", 15, "precise wording and varied sentences", "choosing precise words and varying sentence length"],
  ["Grammar and citations", 15, "very few errors and correct citations", "proofreading and checking your citation format"]
];
const levels = [["Excellent",1],["Good",.85],["Fair",.7],["Weak",.55],["Missing",0]];
const $ = id => document.getElementById(id);
const selects = criteria.map(([name, max], i) => {
  const label = document.createElement("label");
  label.textContent = `${name} (${max} pts)`;
  label.htmlFor = "c" + i;
  const s = document.createElement("select");
  s.id = "c" + i;
  s.add(new Option("Choose a level", ""));
  levels.forEach(([l, f]) => s.add(new Option(`${l}: ${Math.round(max * f)}`, Math.round(max * f))));
  s.onchange = update;
  $("rubric").append(label, s);
  return s;
});
const total = () => selects.reduce((sum, s) => sum + Number(s.value), 0);
const letter = t => t >= 90 ? "A" : t >= 80 ? "B" : t >= 70 ? "C" : t >= 60 ? "D" : "F";
const complete = () => selects.every(s => s.value !== "");
function update() {
  $("total").textContent = complete() ? `${total()}/100 (${letter(total())})` : "Score all criteria";
  const lines = criteria.flatMap(([name, max, strong, grow], i) => {
    if (selects[i].value === "") return [];
    const v = Number(selects[i].value);
    const text = v === 0 ? `Missing. Work on ${grow}.` : v / max >= .84 ? `Strength: ${strong}.` : `Next step: work on ${grow}.`;
    return [`${name} ${v}/${max}. ${text}`];
  });
  if ($("note").value) lines.push("", $("note").value);
  $("feedback").textContent = lines.join("\n");
}
$("note").oninput = update;
const load = () => JSON.parse(localStorage.getItem("grades") || "[]");
$("save").onclick = () => {
  const name = $("name").value.trim(), title = $("title").value.trim();
  if (!name || !complete()) { $("status").textContent = "Add a name and score all criteria."; return; }
  const rows = load().filter(r => !(r[0] === name && r[1] === title));
  rows.push([name, title, ...selects.map(s => Number(s.value)), total(), letter(total()), $("note").value]);
  localStorage.setItem("grades", JSON.stringify(rows));
  $("status").textContent = `Saved ${name}. ${rows.length} grade(s) stored.`;
  ["name", "note"].forEach(id => $(id).value = "");
  selects.forEach(s => s.value = "");
  update();
};
$("export").onclick = () => {
  const head = ["Student", "Title", ...criteria.map(c => c[0]), "Total", "Letter", "Comment"];
  const cell = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const csv = [head, ...load()].map(r => r.map(cell).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], {type: "text/csv"}));
  a.download = "grades.csv";
  a.click();
};
update();
</script>
```

I haven't been able to run it here, so try it with a made-up student first. Grades are stored only in that browser on your computer, and clearing browser data erases them, so export regularly.

You can also paste an essay here (without the student's name) and I'll suggest a score and comments on the same rubric for you to check. If your students write in another language, or you teach a different level or use different weights, tell me and I'll adjust it.
