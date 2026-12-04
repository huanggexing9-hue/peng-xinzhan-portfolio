# 彭新展个人作品集

双击 `index.html` 可以预览本地的初始作品。通过管理页操作的作品以上线版本为准。

## 分享给访客

从[作品管理](https://huanggexing9-hue.github.io/peng-xinzhan-portfolio/manage.html)点「复制观看链接」。[公开作品集](https://huanggexing9-hue.github.io/peng-xinzhan-portfolio/)可以直接浏览和播放。变更需要用有仓库编辑权限的 GitHub 账号确认。

## 管理视频

1. 新增时填写标题、分类及简介，点「前往 GitHub 上传视频」。在附件区域选择一支 MP4 或 MOV，最长 10 分钟、最大 500 MB。上传完成后点 **Publish release**。
2. 要替换视频，在视频列表找到作品并点「替换视频」→「前往 GitHub 确认」。上传新附件并点 **Publish release**。网站验证新版后切换，继续使用原来的作品链接和排序。
3. 要下架或恢复视频，点「从网站删除」或「恢复上线」，按提示前往 GitHub 点 **Publish release**。这两个操作无需附件。下架会从公开网站移除卡片和视频文件，原始文件保留在 GitHub。

回到管理页后点「检查上线」或「检查进度」确认结果。保留 GitHub 自动填入的标签和操作说明。

## 维护网站

首页内容在 `index.html`，初始作品和 Web 项目在 `works.js`。GitHub Actions 从 `main` 构建网站，读取 Releases 中的上传和更改记录，并生成公开作品库。同步失败时可在 Actions 页面手动运行「发布作品集」。
