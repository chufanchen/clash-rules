const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const template = fs.readFileSync(require('node:path').join(__dirname,'../override.js'),'utf8');
function run(cfg, edits = []) {
  let source = template;
  for (const [old, replacement] of edits) { assert(source.includes(old)); source = source.replace(old,replacement); }
  return JSON.parse(JSON.stringify(vm.runInNewContext(source+'\nmain(input)',{input:cfg,console})));
}
function input() {return {proxies:[{name:'US + (01)',type:'ss'},{name:'cheap',type:'ss'}], 'proxy-groups':[{name:'Airport',type:'select',proxies:['cheap']}], rules:['DOMAIN-SUFFIX,example.org,DIRECT','MATCH,Airport'],dns:{enable:true}};}
let cfg=run(input());
assert.deepEqual(cfg['proxy-groups'][0].proxies,['REJECT']);
assert.deepEqual(cfg.rules.slice(-2),input().rules);
assert.equal(cfg.dns.enable,true);
assert.equal(cfg.rules[0],'DOMAIN-SUFFIX,chatgpt.com,MY-AI');
assert.equal(cfg.rules[1],'DOMAIN-SUFFIX,chatgpt.com,REJECT');
assert(cfg['proxy-groups'].some(g=>g.name==='MY-Academic'));
assert(!cfg['rule-providers']['MY-ai-custom']);
cfg=run(input(),[['aiNodes: []','aiNodes: ["US + (01)","missing","DIRECT"]'],['githubRaw: ""','githubRaw: "https://raw.githubusercontent.com/example/clash-rules/main"'],['hideGroups: []','hideGroups: ["Airport"]']]);
assert.deepEqual(cfg['proxy-groups'][0].proxies,['US + (01)']);
assert.equal(cfg['rule-providers']['MY-ai-custom'].url,'https://raw.githubusercontent.com/example/clash-rules/main/rules/ai.yaml');
assert(cfg['proxy-groups'].find(g=>g.name==='Airport').hidden);
const p={...input(),proxies:[], 'proxy-providers':{p:{type:'http'}}};
cfg=run(p,[['aiNodes: []','aiNodes: ["US + (01)"]'],['aiProviders: []','aiProviders: ["p"]']]);
const ai=cfg['proxy-groups'][0];
assert.deepEqual(ai.use,['p']); assert.equal(ai['empty-fallback'],'REJECT');
assert(new RegExp(ai.filter).test('US + (01)')); assert(!new RegExp(ai.filter).test('US + (01) cheap'));
cfg=run({...input(),rules:['MATCH,DIRECT']});
assert(!cfg['proxy-groups'].some(g=>g.name==='MY-Academic'));
console.log('PASS: 4 simulated configurations.');
