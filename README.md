<div align="center">
  <img src="resources/icon-dev.png" alt="SevMind Logo" width="108" height="108" />
  <h1>SevMind</h1>
  <p>面向多智能体并行开发的桌面工作台（基于 MIT 开源项目 <a href="https://github.com/stablyai/orca">stablyai/orca</a> 深度定制）</p>
</div>

## 特性亮点

- **多引擎原生对话**：原生支持 Antigravity、Claude、Codex 等多智能体并行会话、队列与中途插话，默认原生聊天界面与 Prompt Cache 倒计时。
- **思考等级渐变进度条**：按思考强度从青蓝 → 靛紫 → 玫粉 → 琥珀橙平滑渐变，拖拽实时响应。
- **项目分组 & 项目内置顶**：支持左侧新建项目分组、拖拽归组，会话置顶保留在当前项目顶部并带图钉标识。
- **插件生态与工作流联动**：支持右侧边栏插件扩展（如 `git-panel` GitFlow 工作台联动工作树与会话）、活动中心、任务（GitHub Projects）、自动化与 Bots。
- **跨平台安装包与自动更新**：通过 GitHub Actions 自动构建 macOS（Apple Silicon / Intel）与 Windows（x64）安装包，并内置基于 GitHub Releases 的应用内检查更新。

## 下载安装

前往 [Releases](https://github.com/RunAiWan/SevMind/releases) 下载对应平台安装包：

- **macOS (Apple Silicon)**：`SevMind-<version>-mac-arm64.dmg`
- **macOS (Intel)**：`SevMind-<version>-mac-x64.dmg`
- **Windows (x64)**：`SevMind-<version>-win-x64-setup.exe`

## 本地开发与发版

```bash
# 安装依赖（需要 Node 24 + pnpm 10）
pnpm install

# 类型检查
pnpm run typecheck:web
pnpm run typecheck:node

# 构建 Electron 桌面包
pnpm run build:electron-vite:parallel

# 本地打包 macOS / Windows 安装包
pnpm run build:sevmind:mac
pnpm run build:sevmind:win
```

### 触发新版本发布（自动构建 macOS + Windows + 自动更新清单）

```bash
# 1. 更新 package.json 中的 version，提交代码
git tag v1.0.1
git push origin main --tags
```

GitHub Actions 会自动编译双架构 macOS（`.dmg` / `.zip` / `latest-mac.yml`）与 Windows（`.exe` / `latest.yml`）并发布到 GitHub Releases，客户端内即可直接检查并更新。

## 开源许可

MIT License（保留上游 `stablyai/orca` 原始许可声明）。
