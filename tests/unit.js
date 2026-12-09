const fs = require("fs"), vm = require("vm"), path = require("path");
const CODE = path.join(__dirname, "..");

function makeCtx(fetchImpl, initStore = {}) {
  const store = { ...initStore };
  const installedListeners = [];
  const ctx = {
    console, URL, Set, Map, Date, JSON, Math, Object, Array, String, Number, RegExp, Error, Promise, setTimeout, encodeURIComponent,
    chrome: {
      action: { onClicked: { addListener() {} } },
      runtime: {
        onMessage: { addListener() {} },
        onInstalled: { addListener(fn) { installedListeners.push(fn); } },
        openOptionsPage() {}
      },
      storage: {
        local: {
          async get(k) {
            if (k === null || k === undefined) return { ...store };
            if (typeof k === "string") return { [k]: store[k] };
            const out = {};
            for (const x of k) out[x] = store[x];
            return out;
          },
          async set(o) { Object.assign(store, o); },
          async remove(keys) { for (const k of [].concat(keys)) delete store[k]; }
        }
      }
    },
    fetch: fetchImpl || (async () => ({ ok: true, status: 200, json: async () => ({ results: [] }) }))
  };
  vm.createContext(ctx);
  vm.runInContext(
    fs.readFileSync(CODE + "/i18n.js", "utf8") + "\n" +
    fs.readFileSync(CODE + "/tables.js", "utf8") + "\n" +
    fs.readFileSync(CODE + "/background.js", "utf8").replace('importScripts("i18n.js", "tables.js");', ""),
    ctx
  );
  return { ctx, store, installedListeners };
}

const { ctx } = makeCtx();
let pass = 0, fail = 0;
const eq = (a, b, msg) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? pass++ : fail++; console.log((ok ? "PASS " : "FAIL ") + msg + (ok ? "" : `  got=${JSON.stringify(a)} want=${JSON.stringify(b)}`)); };
const run = code => vm.runInContext(code, ctx);

// parseCSV
eq(run('parseCSV("a,b\\r\\n1,2\\r\\n")'), [["a","b"],["1","2"]], "CRLF line endings");
eq(run('parseCSV("\\uFEFFa,b\\n1,2")'), [["a","b"],["1","2"]], "BOM removed");
eq(run('parseCSV("x,\\"MEDICINE, GENERAL\\",\\"say \\"\\"hi\\"\\"\\"\\n")'), [["x","MEDICINE, GENERAL",'say "hi"']], "quoted comma and escaped quote");
eq(run('parseCSV("a,b\\n\\n1,2\\n\\n")'), [["a","b"],["1","2"]], "blank lines skipped");
// normalisation
eq(run('normIssn("2052-4463")'), "20524463", "ISSN hyphen removed");
eq(run('normIssn("0028-092x")'), "0028092X", "ISSN check digit X upper-cased");
eq(run('normName("Scientific Data.")'), "scientificdata", "name punctuation/case ignored");
eq(run('normName("ＡＢＣ  Journal")'), "abcjournal", "full-width letters normalised");
// jaccard / tokens
eq(run('jaccard("Impact of Using Social Networks on Wages", "Impact of Using Social Networks on Wages")') , 1, "identical titles -> 1");
eq(run('jaccard("German Job Mobility and Wages", "Immigrant Networks and Their Implications")') < 0.8, true, "unrelated titles below threshold");
console.log("INFO jaccard(CJK title, same title + subtitle) = " + run('jaccard("社会的ネットワークの効果", "社会的ネットワークの効果について")').toFixed(2) + " (threshold 0.8: subtitle variants are rejected)");
eq(run('jaccard("社会的ネットワークの効果", "社会的ネットワークの効果")'), 1, "identical CJK titles -> 1");
// lookupTable
const tbl = run('buildTable("jcr", "Journal,ISSN,eISSN,Category,IF(2024),IF Quartile(2024),IF Rank(2024)\\nFoo Journal,1111-2222,3333-4444,X,2.5,Q2,1/9\\n")');
eq(run('(function(){return lookupTable(' + JSON.stringify(tbl) + ', ["3333-4444"], null)})()'), "IF 2.5 · Q2", "lookup by eISSN");
eq(run('(function(){return lookupTable(' + JSON.stringify(tbl) + ', [], "FOO JOURNAL")})()'), "IF 2.5 · Q2", "lookup by name fallback");
eq(run('(function(){return lookupTable(' + JSON.stringify(tbl) + ', ["9999-9999"], "Other")})()'), null, "no match returns null");
// 2025 JCR with 2 categories picks best quartile
const t2 = run('buildTable("jcr", "Journal,ISSN,IF(2025),IF Quartile(2025)_1,IF Quartile(2025)_2\\nBar,1234-5678,4.0,Q3,Q1\\n")');
eq(run('(function(){return lookupTable(' + JSON.stringify(t2) + ', ["1234-5678"], null)})()'), "IF 4.0 · Q1", "best quartile across categories");
// fqb 2025 level extraction and Top
const t3 = run('buildTable("fqb", "Journal,年份,ISSN/EISSN,大类,大类分区,Top\\nBaz,2025,1111-1111/2222-2222,历史学,4 [625/778],是\\n")');
eq(run('(function(){return lookupTable(' + JSON.stringify(t3) + ', ["2222-2222"], null)})()'), "历史学 4区 · Top", "fqb 2025 '4 [625/778]' -> 4区, Top, EISSN match");
// ccft 2025 indexes both English Journal and Chinese 中文刊名
const t4 = run('buildTable("ccft", "中文刊名,Journal,CN号,语种,主办单位,CCF推荐类别,T分区\\n计算机学报,,11-1826/TP,中文,CCF,目录,T1\\n大数据挖掘与分析,Big Data Mining and Analytics,0-1514/G2,英文,清华大学,目录,T1\\n")');
eq(run('(function(){return lookupTable(' + JSON.stringify(t4) + ', [], "计算机学报")})()'), "T1", "ccft indexes Chinese journal name");
eq(run('(function(){return lookupTable(' + JSON.stringify(t4) + ', [], "Big Data Mining and Analytics")})()'), "T1", "ccft indexes English journal name");
// oaUrl API key helper
eq(run('oaUrl("https://api.openalex.org/works/doi:10.1/a?select=x", "my key")'), "https://api.openalex.org/works/doi:10.1/a?select=x&api_key=my%20key", "oaUrl appends api_key to query");
eq(run('oaUrl("https://api.openalex.org/works/doi:10.1/a", "")'), "https://api.openalex.org/works/doi:10.1/a", "oaUrl unchanged when key empty");
// i18n completeness across zh / ja / en and options.html
const i18nKeys = run('Object.keys(I18N).map(l => [l, Object.keys(I18N[l]).sort()])');
eq(i18nKeys[1][1], i18nKeys[0][1], "i18n ja keys match zh");
eq(i18nKeys[2][1], i18nKeys[0][1], "i18n en keys match zh");
const optHtml = fs.readFileSync(CODE + "/options.html", "utf8");
const htmlKeys = [...optHtml.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]);
eq(htmlKeys.every(k => i18nKeys[0][1].includes(k)), true, "all options.html data-i18n keys exist");

(async () => {
  // title search returns null when OpenAlex has no results (no throw)
  eq(await run('findByTitle("x y z", 2020, ["Mingchao Sun"])'), null, "findByTitle returns null when no results");

  // empty names does not cache null; setting names later triggers fetch and succeeds
  let calls = 0;
  let lastUrl = "";
  const env1 = makeCtx(async url => {
    calls++;
    lastUrl = url;
    return {
      ok: true, status: 200,
      async json() {
        return {
          results: [{
            title: "Test Paper Without DOI",
            publication_year: 2024,
            cited_by_count: 19,
            open_access: { is_oa: true },
            primary_location: { source: null },
            authorships: [{ author: { display_name: "Taro Yamada" } }]
          }]
        };
      }
    };
  }, { openalexKey: "test-key-123" });
  const rEmpty = await vm.runInContext('getMetrics({ title: "Test Paper Without DOI", year: 2024, names: [] })', env1.ctx);
  eq(rEmpty, { citations: null }, "empty names returns null citations");
  eq(calls, 0, "empty names performs no fetch");
  eq(Object.keys(env1.store).filter(k => k.startsWith("ot3:")).length, 0, "empty names writes no cache");

  const rNamed = await vm.runInContext('getMetrics({ title: "Test Paper Without DOI", year: 2024, names: ["Taro Yamada"] })', env1.ctx);
  eq(rNamed.citations, 19, "after setting names, title search succeeds");
  eq(calls, 1, "fetch called once after setting names");
  eq(lastUrl.includes("api_key=test-key-123"), true, "OpenAlex API key sent in request");

  // HTTP 429 in findByTitle throws and is not cached
  const env429 = makeCtx(async () => ({ ok: false, status: 429, async json() { return { error: "rate limit" }; } }));
  let threw429 = false;
  try {
    await vm.runInContext('getMetrics({ title: "Rate Limited Paper", year: 2024, names: ["Taro Yamada"] })', env429.ctx);
  } catch (e) {
    threw429 = /429/.test(String(e));
  }
  eq(threw429, true, "HTTP 429 in findByTitle throws");
  eq(Object.keys(env429.store).length, 0, "HTTP 429 result is not cached");

  // HTTP 500 in getSource throws (not silently cached as journal: null); HTTP 404 returns null
  const envSrc500 = makeCtx(async () => ({ ok: false, status: 500, async json() { return {}; } }));
  let threwSrc = false;
  try {
    await vm.runInContext('getSource("https://openalex.org/S123")', envSrc500.ctx);
  } catch (e) {
    threwSrc = /500/.test(String(e));
  }
  eq(threwSrc, true, "HTTP 500 in getSource throws");
  const envSrc404 = makeCtx(async () => ({ ok: false, status: 404, async json() { return {}; } }));
  eq(await vm.runInContext('getSource("https://openalex.org/S999")', envSrc404.ctx), null, "HTTP 404 in getSource returns null");

  // onInstalled cleans legacy tbl2: and ot2: caches without touching settings or oa2:
  const envUp = makeCtx(null, {
    lang: "ja",
    authorNames: ["Taro"],
    "tbl2:jcr2025": { t: 1, data: {} },
    "ot2:Old Paper": { t: 1, data: { citations: null } },
    "oa2:10.1/ok": { t: 1, data: { citations: 5 } }
  });
  for (const fn of envUp.installedListeners) await fn();
  eq("tbl2:jcr2025" in envUp.store, false, "onInstalled removes legacy tbl2:");
  eq("ot2:Old Paper" in envUp.store, false, "onInstalled removes legacy ot2:");
  eq(envUp.store.lang, "ja", "onInstalled keeps user settings");
  eq(envUp.store["oa2:10.1/ok"].data.citations, 5, "onInstalled keeps valid oa2: cache");

  console.log(`\n${pass} passed, ${fail} failed`);
  if (fail > 0) process.exit(1);
})();
