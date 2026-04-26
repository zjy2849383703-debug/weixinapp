const PLACEHOLDER = "/images/ui/knowledge-bg.png";

const COMIC_STORIES = [
  {
    id: "story-dayi-office",
    title: "大逸的上班日常",
    panels: [
      "/pkgComic/images/daily-comic/story-dayi-office/01.png",
      "/pkgComic/images/daily-comic/story-dayi-office/02.png",
      "/pkgComic/images/daily-comic/story-dayi-office/03.png",
      "/pkgComic/images/daily-comic/story-dayi-office/04.png",
      "/pkgComic/images/daily-comic/story-dayi-office/05.png",
      "/pkgComic/images/daily-comic/story-dayi-office/06.png",
      "/pkgComic/images/daily-comic/story-dayi-office/07.png",
      "/pkgComic/images/daily-comic/story-dayi-office/08.png",
      "/pkgComic/images/daily-comic/story-dayi-office/09.png",
    ],
  },
  {
    id: "story-duoduo-work",
    title: "在多多的工作里面挖呀挖呀挖",
    panels: [
      "/pkgComic/images/daily-comic/story-duoduo-work/01.png",
      "/pkgComic/images/daily-comic/story-duoduo-work/02.png",
      "/pkgComic/images/daily-comic/story-duoduo-work/03.png",
      "/pkgComic/images/daily-comic/story-duoduo-work/04.png",
      "/pkgComic/images/daily-comic/story-duoduo-work/05.png",
      "/pkgComic/images/daily-comic/story-duoduo-work/06.png",
      "/pkgComic/images/daily-comic/story-duoduo-work/07.png",
      "/pkgComic/images/daily-comic/story-duoduo-work/08.png",
    ],
  },
  {
    id: "story-no-pua",
    title: "拒绝职场pua",
    panels: [
      "/pkgComic/images/daily-comic/story-no-pua/01.png",
      "/pkgComic/images/daily-comic/story-no-pua/02.png",
      "/pkgComic/images/daily-comic/story-no-pua/03.png",
      "/pkgComic/images/daily-comic/story-no-pua/04.png",
    ],
  },
  {
    id: "story-dayi-weekend",
    title: "大逸的周末生活",
    panels: [
      "/pkgComic/images/daily-comic/story-dayi-weekend/01.png",
      "/pkgComic/images/daily-comic/story-dayi-weekend/02.png",
      "/pkgComic/images/daily-comic/story-dayi-weekend/03.png",
      "/pkgComic/images/daily-comic/story-dayi-weekend/04.png",
      "/pkgComic/images/daily-comic/story-dayi-weekend/05.png",
      "/pkgComic/images/daily-comic/story-dayi-weekend/06.png",
      "/pkgComic/images/daily-comic/story-dayi-weekend/07.png",
    ],
  },
  {
    id: "story-dayi-hardworking",
    title: "大逸真的很努力",
    panels: [
      "/pkgComic/images/daily-comic/story-dayi-hardworking/01.png",
      "/pkgComic/images/daily-comic/story-dayi-hardworking/02.png",
      "/pkgComic/images/daily-comic/story-dayi-hardworking/03.png",
      "/pkgComic/images/daily-comic/story-dayi-hardworking/04.png",
    ],
  },
];

function getComicStories() {
  return COMIC_STORIES.map((story, index) => ({
    id: story.id,
    title: story.title,
    cover: story.panels[0] || PLACEHOLDER,
    panelCount: story.panels.length,
    order: index + 1,
  }));
}

function getComicStoryById(id) {
  return COMIC_STORIES.find((story) => story.id === id) || null;
}

module.exports = {
  PLACEHOLDER,
  COMIC_STORIES,
  getComicStories,
  getComicStoryById,
};

