# Island 插件实战手册

[插件首页](../README.md) · [设计 UI](#一设计-ui) · [开发](#二开发第一个插件) · [测试](#三打包与测试) · [发版](#四发布到-gitlab) · [撤回](#五故障与撤回)

适用范围为 Windows `island-card/1`、API 1 和私有 GitLab 测试市场。先用离线「工作状态」跑通开发流程，再用[天气 1.1.1](../plugins/com.island.weather/README.md)验证真实联网和升级。示例版本已发布，请勿重复上传。

| 改动 | 维护位置 | 交付物 |
| --- | --- | --- |
| 内容、文案、数据映射、预设项、单位 | 本仓库 `plugins/<id>/` | 独立版本的 `.island` 文件 |
| 市场推荐版本、摘要与撤回 | 本仓库 `registry.json` 和 GitLab 软件包 | 可回读的制品和索引提交 |
| 新控件、全局样式、网络白名单、运行时协议 | [Island 主仓库](https://gitlab.hd123.com/jianglai/island) 的 `src/Island.App/UI` 和 `Plugins` | 兼容的主程序版本，先验证宿主再发布依赖它的插件 |

## 一、设计 UI

先写一句用户目标，再决定收起时要看什么、展开后能做什么。以天气为例，用户扫一眼知道气温，展开后能判断未来三天是否需要带伞。

![天气展开页的标题、主读数、分列预报和刷新时间](../images/weather-card.png)

| 界面 | 插件提供 | 设计与验收要点 |
| --- | --- | --- |
| 市场、已安装 | `name`、`description`、`author`、`category`、`icon` | 名称简短，描述首句说清用途。当前 `cloud-sun` 有天气图形，其余图标回退到名称首字 |
| 收起条 | `compact` | 最多 16 个 UTF-16 单元。把状态与单位放在一起，如「多云 12°C」 |
| 展开页 | `title`、`metric` | 标题最多 60，主读数最多 48。标题给上下文，主读数给结果。刷新按钮及时间由宿主提供 |
| 明细 | `lines` | 最多 8 行，每行最多 140。当前 Windows 展开页将四个连续半角空格分隔的 2～5 个字段排成列。多行保持列数一致，普通段落用单空格 |
| 设置 | `setting`、`choices`、`options` | 主选择器放城市或模式。选项值恰为 `["开启","关闭"]` 时显示开关，其余显示分段按钮。首值为默认，选项名变更会影响旧配置 |
| 详情 | 清单、运行状态和日志 | 由宿主绘制概览、设置、运行情况、诊断。联网说明应和实际访问域名一致 |

**UI 走查**　用窄窗和宽窗分别查看长名称、最大数值、中文与英文单位。确认收起条不截掉单位，展开预报对齐，浅色和深色下文字清楚。若改动宿主，检查标签选中只显示下划线，详情顶部和底栏固定，正文可滚动，「…」菜单卸载单列，Esc 可关闭弹框。

**异常状态**　首次加载不编造数值。可选字段缺失时省略对应信息，必要字段无效时抛错，交给宿主显示失败状态。刷新失败时可能仍有旧数据，应核对上次更新时间。第三方数据需要署名时预留一行。

## 二、开发第一个插件

市场详情从主分支读取插件目录下的 `README.md` 和 `CHANGELOG.md`。请将面向用户的功能说明、使用入口和限制放在 README 的「## 构建」章节之前。更新日志按版本倒序列出变化、权限和迁移事项。客户端只做简单文本排版，每份文档限 64 KiB，最多读取前 300 行。不要让关键信息只出现在图片或链接中。

在插件仓库根目录创建下列三个 UTF-8 文件。示例 ID 仅供本地练习，正式发布前换成团队拥有的稳定标识，并同步更改目录名。

### 1. 清单 `plugins/org.example.status/plugin.json`

```json
{
  "id": "org.example.status",
  "name": "工作状态",
  "version": "1.0.0",
  "apiVersion": 1,
  "runtime": "island-card/1",
  "main": "dist/index.js",
  "platforms": ["windows"],
  "author": "Example",
  "description": "在岛上显示当前工作状态和对应提示。",
  "category": "效率",
  "permissions": [],
  "network": [],
  "setting": "状态",
  "choices": { "专注": "", "休息": "" },
  "options": { "显示提示": ["开启", "关闭"] },
  "refreshMinutes": 30
}
```

### 2. 数据 `plugins/org.example.status/sample.json`

```json
{ "专注": "稍后回复消息", "休息": "起来走一走" }
```

### 3. 脚本 `plugins/org.example.status/src/index.js`

```js
function render({ choice, data, options }) {
  const tip = data[choice];
  if (typeof tip !== "string" || !tip.trim()) throw new Error("缺少状态提示");
  const show = (options || {})["显示提示"] !== "关闭";
  return { compact: choice, title: "工作状态", metric: choice, lines: show ? [tip] : [] };
}
```

宿主调用同步函数 `render`，传入选中的键、数据和已保存的选项。离线模式使用 `sample.json` 作为实际数据。返回可序列化的普通对象，所有显示字符串都必须非空且不含换行、制表符等控制字符。完整返回值经 JSON 序列化后最多 4096 个 UTF-16 单元。

### 4. 联网插件与配置边界

对照[天气清单](../plugins/com.island.weather/plugin.json)、[样例](../plugins/com.island.weather/sample.json)和[脚本](../plugins/com.island.weather/src/index.js)。天气由宿主请求 JSON，脚本完成温度、风速换算与预报排版。安装前用固定样例试运行，正常使用时只显示实际请求结果。

| 项目 | 当前约束 |
| --- | --- |
| 标识与版本 | ID 最多 80 个字符，至少三段，以点分隔，每段以小写字母开头，其余可用小写字母、数字、短横线。版本用 `1.2.3`，不带 `v`、前导零或预发布后缀 |
| 名称与说明 | `name`、`setting`、选择键、选项名和值最多 20 个 UTF-16 单元。市场需要作者和描述，分别最多 80 和 300，分类 1～16 |
| 预设与刷新 | `choices` 1～100 项，首项默认。`options` 至多 12 组，每组 2～8 个互异值。`refreshMinutes` 10～1440 分钟 |
| 离线 | `permissions` 和 `network` 都是空数组，所有 `choices` 值为空字符串 |
| 联网 | 仅接受 `permissions: ["network"]` 和 `network: ["api.open-meteo.com"]`。每个 URL 必须以 `https://api.open-meteo.com/v1/forecast?` 开头，最长 1024。宿主不跟随跳转，超时 18 秒，响应上限 128 KiB |
| 脚本 | Jint 同步执行，限制 2 秒、50,000 条语句、递归 48 层、内存计量 16,000,000 字节。无 DOM、模块加载器或直接网络接口。包内不得包含凭据 |

## 三、打包与测试

### 1. 本地构建

在插件仓库根目录用 Python 3 标准库打包。以下命令分别构建练习和天气插件。

```powershell
python scripts/pack.py org.example.status
python scripts/pack.py com.island.weather
Get-FileHash -Algorithm SHA256 -LiteralPath .\artifacts\com.island.weather-1.1.1.island
```

[打包脚本](../scripts/pack.py)输出路径和 SHA-256。包为 ZIP 格式，仅允许根目录 `plugin.json`、`sample.json` 和 `dist/index.js` 三个条目。脚本自动把 `src/index.js` 写成 `dist/index.js`。每个文件非空且不超过 64 KiB，整包不超过 256 KiB。打包成功后仍需用真实宿主验证。

进入「设置 → 插件 → 从文件安装」，选择 `artifacts/org.example.status-1.0.0.island`。确认不联网，安装后切换到「休息」，应出现「起来走一走」。关闭「显示提示」后只保留标题和主状态。调试重装请递增版本，避免卸载丢失配置。

### 2. 天气集成测试

准备 .NET 10 SDK 和支持插件的 Windows 已发布可执行文件。切到 **Island 主仓库**，按实际路径调整变量。请用测试环境，避免在个人配置上做卸载或降级试验。

```powershell
$exe = 'D:\MyProject\src\Island.App\bin\local-plugins-dialog\Island.exe'
$pkg = 'D:\Island-Plugins\artifacts\com.island.weather-1.1.1.island'
dotnet run --project tests/Island.PluginTests -- $exe $pkg --live
```

该测试程序依赖天气包的联网行为，使用临时目录和真实渲染进程。检查退出码为 0，输出包含 `PASS live data` 和 `PASS uninstall during request`。去掉 `--live` 只跳过实时数据断言，仍可能发起请求。测试程序在内存中构造索引，不能代替真实 GitLab 下载验证。独立离线插件按上节手测，并补充与其数据结构匹配的用例。

### 3. 发版验收表

| 场景 | 操作 | 预期 |
| --- | --- | --- |
| 首装 | 文件选择、单文件拖放分别测试，先取消再确认 | 取消不写入，确认后仅一个同 ID 实例 |
| 设置与重启 | 更换城市和单位，关闭收起条，重启 Island | 设置保留，展开页可用，收起条隐藏 |
| 异常 | 断网刷新、恢复网络再试，在测试包中放入缺失字段的样例 | 有失败提示，联网恢复可刷新，必要字段缺失时阻止替换 |
| 升级 | 安装旧版并停用，再装同 ID 高版本 | 保留停用和有效选项。重新启用后拉取新数据 |
| 拒绝错误包 | 测试同版、低版、错误摘要、权限不一致及超时脚本 | 对应校验失败，旧安装可继续使用 |
| 卸载 | 刷新过程中卸载，再重启 | 设置、缓存和岛上入口消失，无迟到数据写回，原始安装包仍在 |

## 四、发布到 GitLab

**先上传并回读包，再更新市场索引。** 当前是手动测试渠道。项目 [jianglai/island-plugins](https://gitlab.hd123.com/jianglai/island-plugins) 的编号为 `4371`，市场读取 `main` 的 [registry.json](../registry.json)。未配置独立作者签名。

1. **定版。** 保持 ID，修复递增补丁号，兼容功能递增次版本，破坏性变更递增主版本并说明迁移。同步更新清单、说明、`CHANGELOG.md`。记录测试结果和最终摘要。
2. **上传。** 用有发布权限的账号向下方 Generic Package 地址执行 PUT，请求体为原始包字节。先确认该版本不存在。已有版本只回读核对，同版本不同摘要必须停止。凭据由受保护的发布环境注入，不放进仓库、URL 或日志。
3. **回读。** 对同一地址执行 GET，保存为独立临时文件。确认字节数和 SHA-256 都与本地一致。下载失败或不一致时不得更新索引。

```text
https://gitlab.hd123.com/api/v4/projects/4371/packages/generic/<id>/<version>/<id>-<version>.island
```

4. **生成索引。** 先同步最新主分支，避免覆盖其他插件。以下 PowerShell 片段在插件仓库执行，输入实际待发 ID 和上一步回读文件的路径。

```powershell
$id = Read-Host '待发布插件 ID'
$m = Get-Content -LiteralPath "plugins/$id/plugin.json" -Raw -Encoding utf8 | ConvertFrom-Json
$file = "$id-$($m.version).island"
$local = Get-Item -LiteralPath "artifacts/$file"
$remote = Get-Item -LiteralPath (Read-Host '回读文件路径')
if ($remote.FullName -eq $local.FullName -or $local.Length -ne $remote.Length -or
    (Get-FileHash -LiteralPath $local.FullName -Algorithm SHA256).Hash -ne
    (Get-FileHash -LiteralPath $remote.FullName -Algorithm SHA256).Hash) {
    throw '请检查回读文件和摘要，停止发布'
}
python scripts/index_package.py $file
if ($LASTEXITCODE -ne 0) { throw '索引生成失败' }
git diff -- registry.json
```

[索引脚本](../scripts/index_package.py)读取本地包，不负责上传或回读。新条目应使 `revision` 加一，完全相同的重跑不变。核对 ID、版本、分类、推荐标记、权限、域名、大小和摘要，确保其他插件及 `revoked` 未误改。

5. **发布。** 审核后把源码、变更记录和索引一并提交。为对应提交创建 `plugins/<id>/v<version>` 标签，将主分支和标签原子推送到插件项目。不要把 `artifacts/` 提交到 Git。仅上传制品或仅推送开发分支都不会更新市场。
6. **线上复验。** 使用普通只读账号打开市场，检查更新。用干净测试配置完成新装和刷新，用另一份旧版配置验证在线更新保留偏好，最后卸载并重启。首次发版没有旧版时记录「升级不适用」，下一版补验。
7. **归档。** 记录 ID、版本、提交、标签、制品地址、字节数、SHA-256、索引 revision、主程序版本、权限变化、测试结果、审核人及回退方案。见[发布记录模板](release.md#7-发布记录模板)。

## 五、故障与撤回

- **上传成功但索引未发布**　保持现有市场入口，核对已上传包，重新生成并审核索引，不覆盖制品。
- **新版本有问题**　撤下故障条目或恢复已验证条目，递增 revision。严重问题将故障包 SHA-256 加入 `revoked`，验证客户端刷新后不再推荐该包。
- **已安装用户**　撤回只能阻止市场继续分发，不能自动停用现有安装或拦截本地导入。通知用户停用，优先发布更高版本修复。确需降级时先记录配置，再卸载并安装可信旧包。
- **新增宿主能力**　先让目标主程序支持并通过验证，再发布依赖新能力的插件。未来 SDK、签名和自动流水线见[设计文档](design.md)与[发布规范](release.md)，实际操作以当前协议和脚本为准。
