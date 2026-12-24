# Island Plugins · 灵动岛插件

为 [Island 灵动岛](https://gitlab.hd123.com/jianglai/island) 独立开发、安装、更新和卸载功能。主程序负责卡片展示、联网与生命周期，插件提供数据源配置和 JavaScript 渲染逻辑。更新天气文案、城市或预报内容时，可以单独发布插件包。

**当前可用**　支持 `island-card/1` 的 Windows 本地测试版已接入文件安装、拖放、启停、切换预设项、定时和手动刷新、隐藏收起条、升级和卸载。普通发行版尚未验证。通用 TypeScript SDK、开发目录热加载和 macOS 属于后续计划。

## 灵动岛与插件手册

| 读者 | 手册 | 内容 |
| --- | --- | --- |
| 开发者 | [插件开发实战手册](docs/plugin-handbook.md) | UI 设计、离线示例、天气联调、测试、打包和发版 |
| 使用者 | 灵动岛使用手册 · [GitLab](https://gitlab.hd123.com/jianglai/island/-/blob/main/docs/plugin-guide.md) · [GitHub](https://github.com/Myjianglai/WindowsIsland/blob/main/docs/plugin-guide.md) | Windows 主程序与插件的安装、更新、卸载，天气设置和常见问题 |

[手册配图](images/) · [UI 设计图](ui-design/README.md) · [主程序源码](https://github.com/Myjianglai/WindowsIsland)

## 在线安装与更新

在线市场读取私有 GitLab 项目。请在「设置 → 版本与更新」配置可读取该项目和软件包的 GitLab 令牌。进入「设置 → 插件 → 市场」搜索天气，选择安装或更新，核对联网目标后确认。需要检查新版本时点击「检查更新」。在「已安装」的更多菜单里可卸载。当前私有测试源使用 HTTPS 和 SHA-256，尚无独立签名，请仅安装可信插件。没有市场权限时可从源码构建并通过文件安装。

## 从源码构建天气插件

在本仓库根目录执行以下命令，使用 Python 3 标准库生成安装包。已有安装包的用户可以跳过构建步骤。

```powershell
python scripts/pack.py com.island.weather
```

1. 在 Windows 测试版打开「设置 → 插件 → 从文件安装」，选择 `artifacts/com.island.weather-1.1.1.island`，也可直接拖到岛上。
2. 核对插件 ID、版本与联网域名，确认后安装并启用。当前本地包未签名，只安装可信代码。
3. 在设置中选择城市，展开岛屿并点击「天气」查看三日预报。详见[天气插件说明](plugins/com.island.weather/README.md)。

| 操作 | 效果 |
| --- | --- |
| 隐藏收起条 | 继续刷新，保留展开页 |
| 停用 | 取消请求，移除动态入口，保留设置和缓存 |
| 更新 | 导入同 ID 更高版本的包，样例验证通过后替换，保留启停状态和仍然有效的城市选择 |
| 卸载 | 确认后删除安装记录、程序、配置和缓存，不删除手中的安装包 |

## 开发与维护

| 目标 | 文档 |
| --- | --- |
| 理解系统分工、插槽、异常与验收 | [功能分析与系统设计](docs/design.md) |
| 编写当前可安装的卡片，了解未来 SDK | [插件开发规范](docs/development.md) |
| 打包、校验、审核和回滚 | [插件发布规范](docs/release.md) |

[Island](https://gitlab.hd123.com/jianglai/island) 维护插件运行时、主程序 UI 和集成测试。[本仓库](https://gitlab.hd123.com/jianglai/island-plugins) 维护 `plugins/<id>/`、`scripts/pack.py` 和规范。构建结果放在 `artifacts/`，不提交二进制包。安装包托管在 GitLab Generic Package Registry，市场读取 main 分支的 [registry.json](registry.json)。
