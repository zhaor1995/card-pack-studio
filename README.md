# Card Pack Studio · 拆卡包站点工作室

给 Codex 一点灵感和一张主体参考图，制作一套有主题、有角色一致性、有揭晓节奏的卡牌素材，并生成可运行的拆卡包网站。

这是一个 Codex Skill，包含设计方法、可复用生图提示词、静态网站模板、素材导出与站点组装脚本。图片由使用者环境中的生图工具生成。

## 效果展示

https://github.com/user-attachments/assets/a11222c2-4a87-4003-a375-a63d978c2cbd

## 安装

将仓库克隆到 Codex 的 skills 目录：

```sh
mkdir -p "${CODEX_HOME:-$HOME/.codex}/skills"
git clone https://github.com/zhaor1995/card-pack-studio.git "${CODEX_HOME:-$HOME/.codex}/skills/card-pack-studio"
```

如果目标目录已有同名 Skill，请先确认其中是否有自己的修改，避免覆盖。安装后开启新的 Codex 会话。

也可以下载仓库 ZIP，解压到 skills 目录下，确保路径为 `card-pack-studio/SKILL.md`。

## 使用

附上一张主体参考图，或给出图片的本地路径，然后输入：

```text
$card-pack-studio
用这张黑猫图片做一个旅行主题的拆卡包网站，温暖手绘风。
```

也可以换成其他方向：

```text
$card-pack-studio
用我的头像做一个太空探索主题卡包，最后进入个人介绍页。
```

无需预先写好完整分镜。Skill 会从简短灵感推导角色约束、场景差异、配色、材质、稀有度和落地页内容；有明确要求时以你的要求为准。

## 会制作什么

- **主题与分镜**：主体身份特征、五张卡的不同场景、普通与稀有层级、开场到落地页的视觉延续。
- **默认九张图片素材**：透明包装、四张普通卡面、一张 UR 卡面、普通卡背、UR 卡背、流光纹理。保留原图、实际提示词与导出记录。
- **完整拆包流程**：资源加载 → 鼠标靠近反馈 → 拖动撕开与回弹 → 破封飞卡 → 四张普通卡依次揭晓 → UR 蓄力与翻面 → 主题首页。
- **可运行站点**：本地图片、真实加载进度、失败重试、重播与跳过、键盘操作、手机布局、减少动态效果。
- **质量检查**：审阅生成素材和浏览器截图，验证翻面、拖拽、加载及不同屏幕的可读性，记录尚未验证的设备。

默认编排为四张普通牌加一张 UR。其他数量需要同步调整布局与时序。特效配色、粒子强度、震动强度可配置。不会自动发布到外部服务器。

## 环境要求

| 用途 | 要求 |
| --- | --- |
| 使用 Skill | 支持本地 Skills 的 Codex 环境 |
| 生成与修改素材 | 可用的图片生成工具；仓库不包含密钥或生图服务 |
| 组装及本地预览 | Python 3；脚本使用标准库 |
| 图片导出 | Pillow，可通过 `uv run --with pillow` 临时运行 |
| 浏览器验收 | 可用的浏览器自动化工具；检查 WebKit 需要相应浏览器环境 |

生成的站点使用 HTML、CSS、JavaScript，无前端框架或 npm 安装步骤。需通过 HTTP 预览，不能直接双击 `index.html`。

## 文件结构

```text
SKILL.md                    Skill 入口
agents/openai.yaml          Codex 展示信息
references/
  art-direction.md          主体一致性与场景设计
  prompts.md                分层、可复用的生图提示词
  motion.md                 动效原则与分镜节奏
  runtime.md                配置与构建说明
  qa.md                     验收与迭代标准
assets/site-template/       可移植的静态网站模板
scripts/
  prepare_asset.py          保留原稿的 WebP 导出与透明度检查
  create_site.py            校验配置、复制素材并组装站点
```

已有素材时，按 [配置说明](references/runtime.md) 准备 JSON 后运行：

```sh
python3 scripts/create_site.py --config /path/to/design/config.json --assets /path/to/assets --output /path/to/site
python3 -m http.server 5191 --bind 127.0.0.1 --directory /path/to/site
```

输出目录须为空或尚未存在。构建会写入图片字节清单和内容版本，帮助加载进度与缓存保持一致。

这套流程已用黑猫旅行主题进行素材生成、桌面及 WebKit 手机模拟验证，并根据独立试跑修正缓存、重试焦点、手机溢出和主题配置。实际效果仍需根据新主体审阅；手机模拟不代表实体设备验证。
