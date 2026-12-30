# 从干净源码首次发布

仅适用于全新项目。需要已安装 Git、Node 24 和 GitHub CLI。使用自己的个人账号登录 GitHub CLI，并确认可创建公开仓库、写入工作流及启用 Pages。不要把凭据写入源码或聊天。

```bash
gh auth login --hostname github.com --web --git-protocol https --scopes workflow
gh api user --jq .login
```

确认登录账号后，在干净解压目录中运行。将 YOUR_LOGIN 替换成目标个人账号。若已在独立的本地 Git 仓库内，跳过初始化与首次提交。只在目标不存在时创建仓库。创建命令如有报错应停止，避免覆盖同名项目。

```bash
set -eu
owner=YOUR_LOGIN
test "$(gh api user --jq .login)" = "$owner"
repo="$owner/open-roads"
npm ci
npm run typecheck
npm test
npm run build
node test/check-dist.js
git init -b main
git add .github/workflows/pages.yml .gitignore DESIGN.md README.md LICENSE PUBLISH.md index.html check.html phone.html package.json package-lock.json tsconfig.json vite.config.ts public src test
git diff --cached --check
git commit -m "Release Open Roads 0.2.0"
gh repo create "$repo" --source=. --remote=origin --public
gh api --method POST "repos/$repo/pages" -f build_type=workflow
git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push -u origin main
gh run list -R "$repo" --workflow pages.yml
gh api "repos/$repo/pages" --jq .html_url
```

若空仓库暂不能开启 Pages，先推送 main，再从 Settings → Pages → Build and deployment 选择 GitHub Actions，在 Actions 中对 main 运行 Test and deploy。若账号默认分支不是 main，需要在 Settings 中先把 main 设为默认分支。验证部署时应检查 verify 和 deploy 都成功，打开 Pages 返回的网址，并实际驾驶。
