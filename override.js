// Clash Verge Rev: paste into the subscription's extension script.
// Keep this file as a public template; fill actual names only in your local copy.
function main(config) {
  const OPT = {
    githubRaw: "https://raw.githubusercontent.com/chufanchen/clash-rules/main", // https://raw.githubusercontent.com/OWNER/clash-rules/main (no final slash)
    aiNodeRegex: "家宽|住宅|ISP",
    aiNodes: [], // exact, individually verified node names, e.g. ["US Dedicated 01"]
    aiProviders: [], // exact provider names if the subscription uses proxy-providers
    generalGroup: "", // exact existing group name; empty = infer from original MATCH
    hideGroups: [], // exact original group names, never deleted
    academic: true,
    development: true,
    streaming: true,
    communityRules: true,
    downloadProxy: "" // empty = Mihomo default; or exact existing group / DIRECT
  };
  const prefix = "MY-";
  const existingGroups = Array.isArray(config["proxy-groups"]) ? config["proxy-groups"] : [];
  const oldRules = Array.isArray(config.rules) ? config.rules : [];
  const groups = [...existingGroups];
  const groupNames = new Set(groups.map(g => g.name));
  const proxies = Array.isArray(config.proxies) ? config.proxies : [];
  const providers = config["proxy-providers"] || {};
  const ruleProviders = {...(config["rule-providers"] || {})};
  const additions = [];
  const newGroups = [];
  const names = new Set(proxies.map(p => p.name));
  const match = oldRules.map(r => typeof r === "string" && /^MATCH\s*,\s*(.+?)\s*$/.exec(r)).find(Boolean);
  const general = OPT.generalGroup || (match ? match[1] : "");
  const generalOK = groupNames.has(general) && !general.startsWith(prefix);
  const base = OPT.githubRaw.trim().replace(/\/+$/, "");
  const upstream = "https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/";
  const reserved = new Set(["DIRECT", "REJECT", "REJECT-DROP", "PASS", "COMPATIBLE", "GLOBAL"]);
  const allow = [...new Set(
    OPT.aiNodes.filter(n =>
      typeof n === "string" &&
      n &&
      !reserved.has(n) &&
      !groupNames.has(n)
    )
  )];
  const regex = OPT.aiNodeRegex ? new RegExp(OPT.aiNodeRegex, "i"): null;
  const selected = proxies
    .filter(p =>
      !reserved.has(p.name) &&
      !groupNames.has(p.name) &&
      !["direct", "reject", "pass"].includes(
        String(p.type).toLowerCase()
      ) &&
      (allow.includes(p.name) ||
        (regex && regex.test(p.name)))
    )
    .map(p => p.name);
  const patterns = allow.map(n =>
    "^" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"
  );
  if (regex) patterns.push(OPT.aiNodeRegex);
  const use = patterns.length
    ? OPT.aiProviders.filter(p =>
        Object.prototype.hasOwnProperty.call(providers, p))
    : [];
  const ai = {
    name: prefix + "AI",
    type: "select",
    "empty-fallback": "REJECT"
  };
  if (selected.length) ai.proxies = selected;
  if (use.length) {
    ai.use = use;
    ai.filter = "(?i)(" + patterns.join("|") + ")";
  }
  if (!selected.length && !use.length) {
    ai.proxies = ["REJECT"];
  }
  if (selected.length) ai.proxies = selected;
  if (use.length) {
    ai.use = use;
    ai.filter = "^(" + allow.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")$";
  }
  if (!selected.length && !use.length) ai.proxies = ["REJECT"];
  function addGroup(group) {
    if (groupNames.has(group.name) || names.has(group.name)) throw new Error("Name collision: " + group.name);
    newGroups.push(group);
    groupNames.add(group.name);
  }
  addGroup(ai);
  function addProvider(key, url, behavior, format) {
    const name = prefix + key;
    if (Object.prototype.hasOwnProperty.call(ruleProviders,name)) throw new Error("Rule-provider collision: " + name);
    const entry = {type:"http", behavior, format, url, interval:86400, path:"./ruleset/my-clash/"+key+"."+format};
    if (OPT.downloadProxy && (OPT.downloadProxy === "DIRECT" || groupNames.has(OPT.downloadProxy))) entry.proxy = OPT.downloadProxy;
    ruleProviders[name] = entry;
    return "RULE-SET," + name;
  }
  function route(rule, target, strict) {
    additions.push(rule + "," + target);
    // Mihomo may continue matching if a selected outbound lacks UDP support.
    // The identical reject rule stops that fallthrough for recognized AI traffic.
    if (strict) additions.push(rule + ",REJECT");
  }
  function domains(list, target, strict) { list.forEach(rule => route(rule,target,strict)); }
  function own(key, file, target, strict) {
    if (base) route(addProvider(key,base+"/rules/"+file+".yaml","classical","yaml"),target,strict);
  }
  function community(key, file, target, strict) {
    if (OPT.communityRules) route(addProvider(key,upstream+file+".mrs","domain","mrs"),target,strict);
  }
  // Built-in essentials remain even if the public custom list is unavailable.
  const aiCore = [
    "DOMAIN-SUFFIX,chatgpt.com", "DOMAIN-SUFFIX,openai.com", "DOMAIN-SUFFIX,oaistatic.com",
    "DOMAIN-SUFFIX,oaiusercontent.com", "DOMAIN-SUFFIX,oaistatsig.com", "DOMAIN-SUFFIX,claude.ai",
    "DOMAIN-SUFFIX,anthropic.com", "DOMAIN-SUFFIX,perplexity.ai", "DOMAIN-SUFFIX,grok.com", "DOMAIN-SUFFIX,x.ai",
    "DOMAIN,gemini.google.com", "DOMAIN,aistudio.google.com", "DOMAIN,generativelanguage.googleapis.com",
    "DOMAIN,notebooklm.google.com", "DOMAIN-SUFFIX,cursor.com", "DOMAIN-SUFFIX,cursor.sh",
    "DOMAIN,copilot.microsoft.com", "DOMAIN-SUFFIX,githubcopilot.com", "DOMAIN,copilot-proxy.githubusercontent.com"
  ];
  domains(aiCore, ai.name, true);
  own("ai-custom","ai",ai.name,true);
  community("ai-community","category-ai-!cn",ai.name,true);
  // Optional personal direct exceptions never take precedence over AI.
  own("direct-custom","direct","DIRECT",false);
  if (generalOK) {
    if (OPT.academic) {
      const name = prefix + "Academic";
      addGroup({name,type:"select",proxies:[general,"DIRECT"]});
      own("academic-custom","academic",name,false);
      domains(["DOMAIN,scholar.google.com","DOMAIN-SUFFIX,arxiv.org","DOMAIN-SUFFIX,overleaf.com","DOMAIN-SUFFIX,webofscience.com","DOMAIN-SUFFIX,scopus.com"],name,false);
      community("academic-community","category-scholar-!cn",name,false);
    }
    if (OPT.development) {
      const name = prefix + "Development";
      addGroup({name,type:"select",proxies:[general,"DIRECT"]});
      own("development-custom","development",name,false);
      domains(["DOMAIN-SUFFIX,github.com","DOMAIN-SUFFIX,githubusercontent.com","DOMAIN-SUFFIX,gitlab.com","DOMAIN-SUFFIX,huggingface.co","DOMAIN-SUFFIX,docker.com","DOMAIN-SUFFIX,docker.io"],name,false);
    }
    if (OPT.streaming) {
      const name = prefix + "Streaming";
      addGroup({name,type:"select",proxies:[general,"DIRECT"]});
      own("streaming-custom","streaming",name,false);
      domains(["DOMAIN-SUFFIX,youtube.com","DOMAIN-SUFFIX,googlevideo.com","DOMAIN-SUFFIX,ytimg.com","DOMAIN-SUFFIX,netflix.com","DOMAIN-SUFFIX,nflxvideo.net","DOMAIN-SUFFIX,spotify.com","DOMAIN-SUFFIX,disneyplus.com"],name,false);
      community("youtube-community","youtube",name,false);
      community("netflix-community","netflix",name,false);
    }
    own("proxy-custom","proxy",general,false);
  } else {
    console.log("MY: General group not found; non-AI custom proxy groups skipped. Set OPT.generalGroup.");
  }
  config["proxy-groups"] = [...newGroups, ...groups.map(g => OPT.hideGroups.includes(g.name) ? {...g,hidden:true} : g)];
  config["rule-providers"] = ruleProviders;
  config.rules = [...additions,...oldRules];
  return config;
}
