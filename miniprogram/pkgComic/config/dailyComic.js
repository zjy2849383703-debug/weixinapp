const PLACEHOLDER = "/images/ui/knowledge-bg.png";

const COMIC_STORIES = [
  {
    id: "story-dayi-office",
    title: "大逸的上班日常",
    panels: [
      "/pkgComic/images/daily-comic/story-dayi-office/01.jpg",
      "/pkgComic/images/daily-comic/story-dayi-office/02.jpg",
      "/pkgComic/images/daily-comic/story-dayi-office/03.jpg",
      "/pkgComic/images/daily-comic/story-dayi-office/04.jpg",
      "/pkgComic/images/daily-comic/story-dayi-office/05.jpg",
      "/pkgComic/images/daily-comic/story-dayi-office/06.jpg",
      "/pkgComic/images/daily-comic/story-dayi-office/07.jpg",
      "/pkgComic/images/daily-comic/story-dayi-office/08.jpg",
      "/pkgComic/images/daily-comic/story-dayi-office/09.jpg",
    ],
  },
  {
    id: "story-duoduo-work",
    title: "在多多的工作里面挖呀挖呀挖",
    panels: [
      "/pkgComic/images/daily-comic/story-duoduo-work/01.jpg",
      "/pkgComic/images/daily-comic/story-duoduo-work/02.jpg",
      "/pkgComic/images/daily-comic/story-duoduo-work/03.jpg",
      "/pkgComic/images/daily-comic/story-duoduo-work/04.jpg",
      "/pkgComic/images/daily-comic/story-duoduo-work/05.jpg",
      "/pkgComic/images/daily-comic/story-duoduo-work/06.jpg",
      "/pkgComic/images/daily-comic/story-duoduo-work/07.jpg",
      "/pkgComic/images/daily-comic/story-duoduo-work/08.jpg",
    ],
  },
  {
    id: "story-no-pua",
    title: "拒绝职场pua",
    panels: [
      "/pkgComic/images/daily-comic/story-no-pua/01.jpg",
      "/pkgComic/images/daily-comic/story-no-pua/02.jpg",
      "/pkgComic/images/daily-comic/story-no-pua/03.jpg",
      "/pkgComic/images/daily-comic/story-no-pua/04.jpg",
    ],
  },
  {
    id: "story-dayi-weekend",
    title: "大逸的周末生活",
    panels: [
      "/pkgComic/images/daily-comic/story-dayi-weekend/01.jpg",
      "/pkgComic/images/daily-comic/story-dayi-weekend/02.jpg",
      "/pkgComic/images/daily-comic/story-dayi-weekend/03.jpg",
      "/pkgComic/images/daily-comic/story-dayi-weekend/04.jpg",
      "/pkgComic/images/daily-comic/story-dayi-weekend/05.jpg",
      "/pkgComic/images/daily-comic/story-dayi-weekend/06.jpg",
      "/pkgComic/images/daily-comic/story-dayi-weekend/07.jpg",
    ],
  },
  {
    id: "story-dayi-hardworking",
    title: "大逸真的很努力",
    panels: [
      "/pkgComic/images/daily-comic/story-dayi-hardworking/01.jpg",
      "/pkgComic/images/daily-comic/story-dayi-hardworking/02.jpg",
      "/pkgComic/images/daily-comic/story-dayi-hardworking/03.jpg",
      "/pkgComic/images/daily-comic/story-dayi-hardworking/04.jpg",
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

