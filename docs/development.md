# 插件开发规范

[返回首页](../README.md) · [当前插件实战手册](plugin-handbook.md) · [系统设计](design.md) · [发布规范](release.md)

**状态**　API v1 草案。下文的 SDK、工具和接口均为设计约定，当前尚未发布。文中的「必须」作为首版验收要求，「建议」允许在合并请求中说明替代方案。

## 当前可用的 Windows 卡片协议

要制作今天可安装的插件，请从[天气源码](../plugins/com.island.weather/src/index.js)和[实际清单](../plugins/com.island.weather/plugin.json)开始。下文「项目与命名」起是目标 SDK 草案，其示例不能直接导入当前运行时。

1. 在 `plugins/<id>/` 新建 `plugin.json`、`src/index.js` 与 `sample.json`。ID 至少三段，清单使用三段数字版本。当前仅接受 `runtime = island-card/1`、`apiVersion = 1`、Windows、离线或单项 network 权限。无需图标和 npm 依赖。
2. 离线插件的 permissions、network 均为空数组，choices 的值全部为空字符串，sample.json 作为实际本地数据。联网插件按以下规则配置。除离线数据外，样例只用于验证。
   `setting` 为选择框标题，`choices` 为选项名到 HTTPS URL 的映射，第一项为默认值。允许 1 至 100 项，每项仅访问 `https://api.open-meteo.com/v1/forecast?` 下的查询。刷新间隔 `refreshMinutes` 为 10 至 1440 分钟。
3. 脚本定义同步函数 `render({ choice, data })`，输入为选项名和响应 JSON。返回 `{ compact, title, metric, lines }`。三个字符串分别最多 16、60、48 个 UTF-16 单元，lines 最多 8 行，每行最多 140 个单元。所有内容非空且不含控制字符。禁止导入模块。无文件、网络或宿主对象绑定。
4. 使用不含个人信息的固定样例模拟接口返回。安装和升级时样例渲染失败会阻止替换。联网插件实际展示不使用样例。
5. 执行 `python scripts/pack.py <id>`。从「设置 → 插件」导入。对相同 ID 再次发布时必须提高版本。详见[发布步骤](release.md)。

当前协议也支持可选的 options 对象。每个键对应一个选择项，值为 2 至 8 个互不相同的字符串，首项为默认值。宿主将用户选择传给 render 的 options 字段。可选 icon 值 cloud-sun 使用天气图标。示例见天气 1.1.0。

## 项目与命名

每个插件放在 `plugins/<id>/`，独立维护版本、依赖、许可证、测试和变更记录。ID 使用小写反向域名，至少三段，每段以字母开头，仅含小写字母、数字和连字符。`com.island.*` 保留给官方插件。发布后禁止更改 ID 或复用已撤销的 ID。

```text
plugins/com.island.focus/
├── plugin.json
├── icon.png
├── src/index.ts
├── tests/
├── package.json
├── package-lock.json
├── README.md
├── CHANGELOG.md
└── LICENSE
```

TypeScript 启用严格检查。依赖锁文件入库。构建生成 `dist/index.js`，入口及依赖打入单一 ES 模块，SDK 由宿主提供。禁止依赖 Node.js 内置模块、DOM、原生扩展或运行时下载安装依赖。

## 最小示例

「专注状态」插件在收起条显示状态，在展开页提供切换按钮。状态仅保存在本次运行的内存中，停用后重新启用会回到「空闲」。示例无需网络、存储或通知授权。

**plugin.json**

```json
{
  "id": "com.island.focus",
  "name": "专注状态",
  "version": "1.0.0",
  "author": "Island",
  "description": "在空闲和专注之间切换",
  "icon": "icon.png",
  "apiVersion": 1,
  "platforms": ["windows"],
  "main": "dist/index.js",
  "permissions": [],
  "network": [],
  "contributes": {
    "slots": ["compact.left", "expanded.tab", "expanded.card"]
  }
}
```

**src/index.ts**

```typescript
import { definePlugin } from "@island/sdk";

export default definePlugin({
  async activate(ctx) {
    let focused = false;

    async function render() {
      const text = focused ? "专注" : "空闲";
      await ctx.compact.update({ slot: "compact.left", text });
      await ctx.panel.update({
        title: "专注状态",
        children: [
          { type: "text", value: text },
          { type: "button", label: "切换状态", action: "toggle" }
        ]
      });
    }

    ctx.commands.register("toggle", async () => {
      focused = !focused;
      await render();
    });
    await render();
  },

  async deactivate() {
    // 本例的动作和视图由宿主回收。
  }
});
```

验证时先确认收起条与详情均显示「空闲」。点击一次均变为「专注」。重载后点击一次仍只切换一次。停用后两个入口均消失。

## 清单契约

清单必须是 UTF-8 JSON 对象，禁止重复键。按下表验证，未知权限、插槽和不支持的 API 主版本均拒绝加载。未识别的普通描述字段可忽略并警告。

| 字段 | 要求 |
| --- | --- |
| id、name、author、description | 必填非空字符串。显示名可以本地化，所有持久引用使用 ID |
| version | 必填，使用 SemVer，正式版如 `1.0.0`，预发布如 `1.1.0-rc.1` |
| apiVersion | 必填正整数，表示所需的协议主版本。以宿主公布的支持列表判断 |
| platforms | 非空数组，值为 `windows` 或 `macos`，仅声明已验证平台 |
| main、icon | 必填，包内相对路径，使用正斜杠，入口为 JS，图标为 PNG |
| permissions | 必填去重数组，v1 允许 `storage`、`network`、`notification` |
| network | 域名数组，无网络能力时为空。申请 network 时至少一个精确主机名，不含路径、通配符、端口、协议或凭据 |
| contributes.slots | 必填去重数组，取值见[插槽表](design.md#5-展示与操作)。发送通知同时要求通知插槽和权限 |

例如天气插件申请 `network`，在 `network` 数组中填写 `api.open-meteo.com`。插件 README 必须解释请求目的、发送的数据、缓存期限、拒绝授权后的行为。仅切换专注状态的插件不得申请此权限。

## SDK 与通信边界

| 接口草案 | 契约 |
| --- | --- |
| `activate(ctx)`、`deactivate()` | 每代实例各调用至多一次。先注册动作并绘制初始界面，再异步刷新。清理可重复执行 |
| `ctx.compact.update`、`ctx.panel.update` | 传可序列化数据，更新相同视图时覆盖旧状态。宿主决定可见性与布局 |
| `ctx.commands.register` | 动作 ID 在插件内唯一。参数要验证，失败后恢复按钮可用状态 |
| `ctx.settings.register/get/onChange` | 声明字段类型、默认值、范围及变更处理。配置变化后取消过时请求 |
| `ctx.storage.get/set` | 仅保存自身 JSON 数据，显式维护数据版本。敏感令牌不得写入普通存储 |
| `ctx.http.request` | 通过宿主代理，请求应传入超时和取消信号，响应数据需校验 |
| `ctx.scheduler.every` | 使用宿主调度，跳过重叠任务。禁止空转轮询 |
| `ctx.notifications.send` | 提供去重键，遵守勿扰与用户设置，不重复推送同一事件 |

SDK 负责封装通信。以下为一次收起条更新的请求与响应，供宿主契约测试使用。身份和实例代次取自已绑定连接。

```json
{
  "jsonrpc": "2.0",
  "id": 17,
  "method": "compact.update",
  "params": { "slot": "compact.left", "text": "专注" }
}
```

```json
{ "jsonrpc": "2.0", "id": 17, "result": { "accepted": true } }
```

参数非法使用 `-32602`。应用错误暂定 `-32001` 权限不足、`-32002` 实例已失效、`-32003` 超出配额、`-32004` 能力不可用。SDK 将错误转换为可处理的异常。权限不足时给出设置入口，禁止循环重试。

## 界面和数据质量

- 首版支持 text、icon、image、metric、progress、button、list、row、column。设置表单支持 toggle、input、select。优先使用主题色和系统字号，图片仅引用包内资源。
- 为加载中、空结果、离线、失败和权限不足分别提供可理解的提示。使用缓存时显示最后成功时间。收起条内容优先保留数值与单位。
- 对网络失败采用有上限的退避重试，遵守服务端限流。切换城市后迟到的响应不得覆盖新城市。写操作不得盲目重试。
- 日志只保留插件 ID、版本、操作、错误码、耗时等诊断信息，禁止记录凭据、原始响应、剪贴板和用户输入。
- 数据结构变更必须提供版本化迁移和旧数据样例，迁移在副本执行。首版缺少安全凭据接口时，不发布需要持久保存密钥的功能。

## 开发与提交检查

拟议工具链按 `npm ci`、`npm run check`、`npm test`、`npm run build`、`npm run pack` 执行，命令在插件目录运行。脚手架和脚本落地后再启用这些步骤。开发者模式选择包含清单和已构建入口的目录，调试实例不得覆盖同 ID 正式安装。

合并请求标题建议使用 `feat(focus): 增加专注状态切换`。提交前逐项核对。

- [ ] 清单、目录 ID、入口、图标和版本一致。依赖与资源允许再分发。
- [ ] 单测覆盖正常、空值、超时、取消、重复点击和异常返回。测试用假时钟与模拟网络，不依赖真实账号。
- [ ] 宿主契约测试覆盖未声明插槽、拒绝授权、超限、重载和旧响应。
- [ ] 在声明平台用最终包测试全新安装、停用、升级、卸载和数据清理。首次发布注明无历史升级基线。
- [ ] 更新 README、CHANGELOG、截图、权限变化说明和回滚方法。提交测试结果及对应的[设计验收编号](design.md#8-交付阶段与验收)。
