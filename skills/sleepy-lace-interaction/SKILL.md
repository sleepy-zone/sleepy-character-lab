---
name: sleepy-lace-interaction
description: 制作或改造 Filament 风格的 Three.js 蕾丝袖套交互网页。适用于可拉扯、撕裂、剪开和回弹的织物，带手腕与独立指节联动的手部实验，以及同类离线 WebGL 2 展示页。Use for interactive lace sleeves, tearable fabric and articulated hand demos.
---

# Filament 蕾丝交互

先确认用户要新页面、嵌入已有页面，还是只调整手感。新页面默认保留三种构图、四种配色、拉扯与剪切、单指控制、自动演示和触屏操作。以用户要求决定哪些保留。

## 生成新页面

将下例的 `SKILL` 赋值为本文件所在目录的绝对路径。使用 Node.js 20+，在已有父目录下选择一个尚不存在的项目目录。生成阶段不联网，也不需要安装 npm 依赖。

```sh
node "$SKILL/scripts/create.mjs" ./iris --title Iris --swatch blue --petals 5 --response 0.85 --view sleeve --intact
```

- 直接用支持 WebGL 2 的浏览器打开输出的 `Filament.html`。只需看默认效果时可直接打开 [内置演示](assets/Filament.html)。
- 用 `node "$SKILL/scripts/create.mjs" --help` 查看参数。省略选项会生成珍珠白、六瓣花、全景、带破口的版本。完整参数和改造路径见[实现手册](references/implementation.md)。
- 项目已存在时先检查入口和样式。按需在独立目录生成参照版本，只合并所需模块。保留现有路由、构建方式和用户改动。

## 定制与交付

先按需求改生成目录中的 `settings.json`。需要改设计或行为时，读[实现手册](references/implementation.md)对应章节，编辑源码。页面排版在 `viewer.html`，镜头和拾取在 `main.js`，花纹与投影在 `lace.js`，破口与弹性在 `cloth.js`，手型在 `arm.js`，关节变形与延迟在 `hand.js`。生成的 HTML 是构建产物。

- 源码或设置改动后，在生成目录执行 `npm ci`、`npm test`、`npm run build`。若只用生成器参数，HTML 已同步。
- 在全景拉动袖口两侧，观察手指响应差异，再松开、剪开、复原。切到手部单独拖动指尖，检查甲面跟随和关节厚度。在窄屏检查按钮遮挡、缩放和背景旋转。
- 交付可打开的网页和可编辑工程，说明实际验证的浏览器与未验证项。保留 [LICENSE](LICENSE) 和内嵌的 Three.js 许可。说明弹性与手指是单向联动，极端拉伸可能穿插。
