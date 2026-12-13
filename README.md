# 冬夜来信

一棵可以写信、挂照片、用手势操控的 3D 圣诞树。双击散开星河，点「许愿」看倒计时烟花。

[在线体验](https://snowletter-starlit-2612.upliftingghost7.chatgpt.site/) · [分享海报](poster.jpg) · [原项目说明](ORIGINAL.md)

<img src="./poster.jpg" width="300" alt="冬夜来信扫码海报">


基于 [zwxll 的 Galaxy Christmas Tree](https://github.com/zwxll/galaxy-christmas-tree) 二次创作。原作者抖音号 Vvxxx1223，声明见 ORIGINAL.md。本次改版使用了 AI 编程辅助。

## 运行

1. 安装 VS Code 和 Node.js 24 LTS。解压项目，用 VS Code 打开 SnowLetter.code-workspace。
2. 在菜单「终端」选择「运行生成任务」，或按 Ctrl+Shift+B，Mac 用 Command+Shift+B。首次需要联网安装依赖。
3. 浏览器会自动打开。若未打开，请点击终端里的 Local 地址。停止运行可在终端按 Ctrl+C。

也可以在项目终端依次输入 npm ci 和 npm run dev。不要直接双击 index.html。

## 改成自己的版本

- creator.js 控制页面和新生成海报的创意与改编署名。保存即可刷新。
- src/scene/Experience.js 控制开场推进、相机和触摸。
- src/config/themes.js 控制配色，src/ui/Controls.js 控制祝福。
- worker.mjs 负责分享接口。开发时数据保存在本机 .letters.sqlite 中，本地链接和二维码仅供本机调试。
- 正式站点 https://snowletter-starlit-2612.upliftingghost7.chatgpt.site/ 可生成发给朋友的二维码。本地修改不会自动发布。

## 分享和部署

本包供本地学习与调试，未附带任何线上账户、数据库、用户照片或管理密钥。请保留原项目链接及作者抖音号 Vvxxx1223，公开转载、分发及商用前请阅读 ORIGINAL.md 并确认授权范围。

Preview.html 为免安装演示，修改源码请运行 npm run dev。手势模型与字体需要联网。npm test 运行测试，npm run build 构建前端。supabase 目录仅作原版参考和测试使用。

若自行使用 Cloudflare Workers 部署，先构建前端，在 dist 的同级目录执行 python3 pack.py，使用生成的 dist/server/index.js 作为入口，绑定自己的 D1 数据库，绑定名为 DB。部署前请设置限流和数据保留策略。仅上传 dist 的静态前端不支持云端照片分享。随包赠送的 poster.jpg 指向冬夜来信公开演示站，自行部署后请换成自己的海报。
