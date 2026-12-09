# clash-rules — Clash Verge Rev / Mihomo

保留机场订阅和 DNS、原始代理组、原始 rules 与 MATCH；扩展脚本在原规则之前增加个人分流。不需要自建转换服务。

## 安装

1. 在 GitHub 新建仓库 `clash-rules`，选择 public（普通 Raw URL 不支持匿名读取 private 仓库），默认分支 `main`。只上传本模板中的规则、说明、未填写真实节点的脚本。绝不要上传订阅 URL、token、密码、UUID、真实节点地址、个人内网域名或完整订阅文件。
2. 上传 `rules/`、`README.md`、`override.js`、`.gitignore`（和可选 `tests/`）。确认 `https://raw.githubusercontent.com/你的用户名/clash-rules/main/rules/ai.yaml` 返回 YAML 正文，而非 404。
3. Clash Verge Rev → 订阅 → 右键当前机场订阅 → 扩展脚本。备份已有脚本；如果已有其他自定义逻辑，需要合并而不是盲目覆盖。
4. 粘贴 `override.js`。在本地编辑顶部 OPT：`githubRaw` 填仓库 Raw 基地址（不含 `/rules`）；`aiNodes` 填已实际验证的精确节点名；若节点由 `proxy-providers` 提供，再填写 `aiProviders` 中的精确 provider 名称。`generalGroup` 可填原有常规代理组名，留空则从原 MATCH 推断，仅在确实指向现有组时启用非 AI 新分组。`hideGroups` 填不想显示的原分组名，勿删除其引用。
5. 保存并应用订阅，选择 Rule 模式。代理页选 MY-AI 中的可信节点。确认 Connections 中 AI 域名走 MY-AI 的可信节点，科研/开发/流媒体按预期分配。
6. 可在客户端规则集/规则页面检查 MY- 前缀 provider 更新状态；如无法下载 GitHub，先确认 URL、网络和仓库权限，必要时把 `downloadProxy` 填为已存在的可用代理组名。社区规则可用 `communityRules:false` 临时关闭排查。

## 更新

- `rules/*.yaml`：GitHub 提交后，由 Mihomo 按 86400 秒周期更新（以客户端运行及下载成功为前提）。修改后也可在支持的客户端界面手动刷新规则集。
- `override.js`：组、优先级、固定核心域名及白名单是本地脚本逻辑；更新仓库脚本不会自动更新已经粘贴到客户端的脚本，需手动同步，实际节点名只在本地保存。
- 机场节点仍按原订阅周期更新。节点改名、迁移或出口 IP 变化时，重新检查及维护白名单。
- payload 使用 DOMAIN / DOMAIN-SUFFIX，不附带策略名称。不要将公共规则文件写成任意逻辑、进程或 IP 规则；共享 CDN/认证域名需按实际连接日志谨慎处理。AI 核心域名同时内置于脚本；想移除这些域名必须同步修改脚本。社区 AI 规则也可能覆盖自定义列表删除的域名。
- 不需要 GitHub Actions 来定时更新域名；直接使用 MetaCubeX 上游规则，个人规则手动提交即可。

## 安全边界

- MY-AI 不包含 DIRECT、普通代理组或自动测速组。没有可信匹配时拒绝。对已识别的 AI 规则追加同条件 REJECT，防止 UDP 不支持时继续匹配下方普通规则。
- 规则仅能约束被 Mihomo 捕获且匹配到的流量，不保证应用所有域名、IP-only 流量、DNS、语音/UDP、外部进程或系统绕行均被覆盖。尤其要验证语音、登录、附件及第三方认证。避免为了 AI 把所有 google.com / cloudflare.com 一刀切代理。
- AI 节点名只是白名单标识，不验证出口实际 IP、IP 信誉或平台内部判断。服务商可更改同名节点的出口，定期实测。不要把公共 IP 评分当平台可用性保证，遵守服务地区及使用条款。
- 本模板未经真实订阅与 Mihomo 内核运行验证；Node 测试仅覆盖脚本结构、规则顺序、白名单、provider 过滤、原规则保留和隐藏分组。若加载失败，可恢复备份扩展脚本。

## 测试

`node tests/test.js`（Node.js 18+）。YAML 文件可用任意 YAML 校验器检查。真实内核配置请使用 Clash Verge Rev 的配置检查和连接日志验证。

## 文档

- Clash Verge Rev 扩展：https://github.com/clash-verge-rev/clash-verge-rev.github.io/blob/main/docs/guide/extend.md
- Mihomo rules：https://wiki.metacubex.one/config/rules/
- Mihomo rule providers：https://wiki.metacubex.one/en/config/rule-providers/
- MetaCubeX：https://github.com/MetaCubeX/meta-rules-dat
