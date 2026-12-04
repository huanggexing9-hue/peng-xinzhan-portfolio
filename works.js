const works = [
  {
    "id": "puppet-horror",
    "type": "video",
    "title": "傀儡恐怖",
    "category": "AI 漫剧 · 恐怖悬疑",
    "duration": "0:35",
    "cover": "assets/images/puppet-horror.webp",
    "video": "assets/videos/puppet-horror.mp4",
    "description": "雾气、提灯和悬线下的红裙傀儡，构成一段恐怖短片。原片约第 18 秒起进入黑场，音轨仍在继续。"
  },
  {
    "id": "yinuo-hongzhuang",
    "type": "video",
    "title": "一诺红妆",
    "category": "AI 漫剧 · 古风剧情",
    "duration": "2:25",
    "cover": "assets/images/yinuo-hongzhuang.webp",
    "video": "assets/videos/yinuo-hongzhuang.mp4?v=2",
    "description": "从江南水乡的初遇讲起，以一方绣帕串起两人的情缘。"
  },
  {
    "id": "confession",
    "type": "video",
    "title": "初三那年，我向班里沉默寡言的她表白了",
    "category": "剧情短片",
    "duration": "1:43",
    "cover": "assets/images/confession.webp",
    "video": "assets/videos/confession.mp4",
    "description": "把教室、课间和一封告白信串进同一个猫 Meme 故事，讲一段从初中开始的暗恋。"
  },
  {
    "id": "snack",
    "type": "video",
    "title": "妙脆角喜好视频",
    "category": "西语内容",
    "duration": "0:26",
    "cover": "assets/images/snack.webp",
    "poster": "assets/images/snack-portrait.webp",
    "video": "assets/videos/snack.mp4",
    "portrait": true,
    "description": "用喜好测试串起周末爱吃的食物和爱做的事，让猫咪的表情负责给出答案。"
  },
  {
    "id": "guests",
    "type": "video",
    "title": "当妈妈说家里马上要来客人",
    "category": "生活喜剧",
    "duration": "0:56",
    "cover": "assets/images/guests.webp",
    "poster": "assets/images/guests-portrait.webp",
    "video": "assets/videos/guests.mp4",
    "portrait": true,
    "description": "客人还有五分钟就到，客厅还没收拾。一个靠倒计时和猫咪反应推动的竖屏喜剧。"
  },
  {
    "id": "shopping",
    "type": "video",
    "title": "购物节",
    "category": "本地化内容",
    "duration": "1:17",
    "cover": "assets/images/shopping.webp",
    "video": "assets/videos/shopping.mp4",
    "description": "以墨西哥购物节 El Buen Fin 为背景，用猫 Meme 演出原本想存钱、最后忍不住下单的过程。"
  },
  {
    "id": "0623",
    "type": "video",
    "title": "0623",
    "category": "照片混剪",
    "duration": "0:12",
    "cover": "assets/images/0623.webp",
    "video": "assets/videos/0623.mp4",
    "description": "把镜前自拍、日常特写和水族馆片段剪进同一支短片，中间穿插照片叠放和拼贴转场。"
  },
  {
    "id": "pendulum",
    "type": "video",
    "title": "钟摆",
    "category": "遮罩转场",
    "duration": "0:26",
    "cover": "assets/images/pendulum.webp",
    "video": "assets/videos/pendulum.mp4",
    "description": "以左右摆动的钟表作为转场，让分割线在两组画面之间来回切换。"
  },
  {
    "id": "photo-rotation",
    "type": "video",
    "title": "3D 照片轮转",
    "category": "空间动效",
    "duration": "0:14",
    "cover": "assets/images/photo-rotation.webp",
    "video": "assets/videos/photo-rotation.mp4",
    "description": "以前景人物剪影和后景轮转的照片做出前后层次，沿转动轨迹依次展示照片。"
  },
  {
    "id": "split-screen",
    "type": "video",
    "title": "分屏卡点",
    "category": "节奏剪辑",
    "duration": "0:14",
    "cover": "assets/images/split-screen.webp",
    "video": "assets/videos/split-screen.mp4",
    "description": "把画面切成多条竖栏，随着节拍逐格显影，再用同样的分屏节奏切换照片。"
  },
  {
    "id": "color-restart",
    "type": "video",
    "title": "重启色彩",
    "category": "色彩与遮罩",
    "duration": "0:08",
    "cover": "assets/images/color-restart.webp",
    "video": "assets/videos/color-restart.mp4",
    "description": "用圆形遮罩在黑白画面与水族馆的蓝色光影之间切换，让色彩从局部扩展到整幅画面。"
  },
  {
    "id": "layered-text",
    "type": "video",
    "title": "双层文字",
    "category": "文字动效",
    "duration": "0:24",
    "cover": "assets/images/layered-text.webp",
    "video": "assets/videos/layered-text.mp4",
    "description": "用叠层文字和笔刷字形盖过画面，再配合音乐的节奏让字逐句出现。"
  },
  {
    "id": "spark",
    "type": "web",
    "title": "视频转二维码工具站",
    "category": "全栈开发",
    "visual": "spark",
    "link": "https://spark520.online/",
    "description": "独立设计、开发和部署的 Web 工具。上传视频后，可以生成可扫码访问的二维码，还能自定义二维码样式和查看访问数据。"
  },
  {
    "id": "recipe",
    "type": "web",
    "title": "AI 智能食谱网站",
    "category": "AI 应用",
    "visual": "recipe",
    "link": "https://shiguang-kitchen-56600.app.workbuddy.host/?sharecode=N3SLU47PC2#/",
    "description": "以家里现有的食材为起点，提供食谱推荐、食材匹配和图文生成，帮助用户决定下一餐做什么。"
  }
];
