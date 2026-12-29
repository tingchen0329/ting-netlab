/* 備份與還原：往返一致、清除後可還原、惡意內容會被拒絕 */
global.window = globalThis;
const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } };
const assert = require('node:assert/strict'), A = require('path').join(__dirname, '..', '/');
for (const f of ['lessons-core', 'lessons-adv', 'lessons-wired', 'lessons-wifi', 'lessons-field', 'lessons-ccna', 'questions', 'sim', 'labs', 'store']) require(A + f + '.js');
const S = NL.store;
S.done('done', 'osi'); S.done('labs', 'basic'); S.answer('base-1', false);
S.s.hist.push({ e: 'encor', s: 80, n: 20, t: Date.now() - 5 }, { e: 'encor', s: 60, n: 20, t: Date.now() - 9 }); S.save();
const b = S.backup();
S.reset(); assert.deepEqual(S.s.done, {});
assert.equal(S.restore(b), true);
assert.ok(S.s.done.osi && S.s.labs.basic && S.s.wrong['base-1'] && S.s.hist.length === 2);
S.done('done', 'vlan'); S.restore(b); assert.ok(S.s.done.vlan, '還原不可蓋掉現有進度');
for (const x of ['', 'x', '{}', '[]', 'null', '{"app":"other"}']) assert.equal(S.restore(x), false);
S.restore('{"app":"netlab","data":{"done":{"__proto__":1,"<img>":5},"hist":[{"e":"encor","s":"<b>","n":1,"t":1}],"wrong":{"zz":{"b":0,"t":1,"u":1}}}}');
assert.ok(!('<img>' in S.s.done) && !S.s.wrong.zz && S.s.hist.every(h => typeof h.s === 'number') && ({}).polluted === undefined);
assert.equal(S.s.pref.music, true, '背景音樂預設開啟');
S.s.pref.music = false; S.save(); S.restore(b); S.reset(); assert.equal(S.s.pref.music, false, '還原或清除進度不可改變音樂開關');
console.log('store 測試通過');
