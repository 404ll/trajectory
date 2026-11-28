# 设计与动效基线

状态：保留当前六页桌面原型；动效作为此次新增迭代。正式实现须按真实数据和状态复核。

## 品牌与颜色

- Logo 为用户提供的橙色山峰与旗帜，原图位于 `prototype/src/assets/logo-original.png`。保留原始素材，不把栅格图假装为矢量文件。
- **Logo 仅用于网站品牌位置**，不放入成长方向、数据卡片、周报内容、能力图谱或信息装饰中。
- Logo 的品牌橙色与产品的 02「暖白＋陶土」语义色分开使用。保留现有界面配色，不整体改成高饱和橙色。
- 图标使用 Lucide；图表颜色绑定 CSS 语义变量，在深浅主题中保持层级。

## 组件

| 场景 | 当前实现 |
| --- | --- |
| 雷达与横向统计 | Recharts；组织方式参考 shadcn/ui Chart |
| 能力与证据图谱 | React Flow 自定义节点、控件、MiniMap |
| 提示、日期弹层 | Radix UI Tooltip / Popover |
| 主题切换 | Magic UI AnimatedThemeToggler |
| 状态过渡、弹簧、透视 | Motion for React 与 CSS 3D |

保留短标题、数值、状态与操作。非必要解释收进提示；周报、经历与证据正文保留。统计口径以 PRD 为准。

## 动效目的与预算

| 位置 | 行为 | 约束 |
| --- | --- | --- |
| 页面切换 | 9px 位移＋淡入，约 280ms | 不延迟点击，不增加滚动跳动 |
| 左侧导航 | 选中背景用弹簧移动 | 文本与图标保持稳定 |
| 总览指标 | 数字在约 550ms 内过渡 | 屏幕阅读器读取最终值；非随机计数 |
| 热力图 | 按列短暂入场，hover 轻抬 | 记录仍可键盘导航、提示和点击 |
| 雷达/统计 | 数据形状约 550–650ms 过渡 | 统一量纲，不以动画制造增长假象 |
| 周报卡片 | 指针驱动约 ±3.5° 透视、轻抬、局部光泽 | 指针离开复位，触屏不启用倾斜 |
| 周报图标 | 三层纸张共享透视、hover 调整角度 | 只是周报档案层次，不使用品牌 Logo |
| 图谱 | 节点出现与选中阴影、关联线短时流动 | React Flow 平移/缩放不受干扰；流动三次即停止 |
| 详情/弹层 | 短滑入或缩放淡入 | 保留原生 dialog 焦点与 Escape 行为 |

优先使用 transform 与 opacity。透视只用于局部展示卡片；表单、正文、图表坐标轴不随指针倾斜。暂不引入 Three.js、持续旋转的全屏场景或重型 WebGL 依赖。

## 减少动态效果

尊重系统 `prefers-reduced-motion`。关闭数字滚动、页面位移、卡片跟随、热力图入场、连线流动与图表动画，保留最终状态与静态纸张层次。主题切换沿用组件的减少动态效果处理。

动效应可中断，不锁定鼠标或键盘，不通过长时间转场阻断操作。需要持续动画时另行设计暂停机制；当前连线只作短时反馈。

## 验收

- 浅色、深色和减少动态效果三种状态均可阅读和操作。
- 周报倾斜过程中，查看周报按钮仍可点击，鼠标离开后回到正面。
- 图谱节点选择、搜索定位、缩放、适应画布与拖动继续可用。
- 页面切换不出现横向滚动，数字过渡不挤压邻近布局。
- Logo 不出现在信息卡片中；无需通过动效理解关键状态。

## 参考

- [Motion for React](https://motion.dev/docs/react)、[useReducedMotion](https://motion.dev/docs/react-use-reduced-motion)
- [shadcn/ui Chart](https://ui.shadcn.com/docs/components/radix/chart)
- [React Flow](https://reactflow.dev/)
- [Magic UI AnimatedThemeToggler](https://magicui.design/docs/components/animated-theme-toggler)
