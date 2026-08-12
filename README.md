# 赣数通 · 高三数学复习助手

完整的 React + NestJS/TypeScript 全栈项目。

## 本次修复

- 保留并接入 `server/` 后端，新增学习状态及学情统计 API。
- 修复原讲义 PDF 的发布基路径，章节知识点支持跳转至原讲义页。
- 全局按钮统一为黑底白字，并包含 hover、focus、disabled 状态。
- 讲义模块补充知识点浏览，“全部模块/学习中”筛选可用。
- 复习日历支持月份切换、日期选择、任务安排与后端保存。
- 学情看板支持本周、本月、累计三种统计范围。

## 开发与构建

```bash
npm install
npm run dev
npm run type:check
npm run build
```

讲义文件位于 `client/public/2027-gaokao-math-handout.pdf`。
