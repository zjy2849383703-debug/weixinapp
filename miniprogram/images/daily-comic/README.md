## 每日小漫图片放置说明

把“每日小漫”的单页漫画图片放到本目录即可：

- 目录：`miniprogram/images/daily-comic/`

### 命名规则（重要）

按集数从 1 开始，使用三位数补零命名：

- `001.jpg`
- `002.jpg`
- `003.jpg`
- ...

### 我有 20+ 张图，怎么让它全显示？

打开 `miniprogram/pages/dailyComic/dailyComic.js`，把这里的数量改成你的实际张数（或更大）：

- `const COMIC_COUNT = 20;`

如果你用的不是 jpg（例如 png/webp），也在同一个文件把扩展名改掉：

- `const EXT = "jpg";`

