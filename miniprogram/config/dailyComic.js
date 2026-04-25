const COMIC_COUNT = 24;
const EXT = "png";
const BASE = "/images/daily-comic/";

function buildComics() {
  return Array.from({ length: COMIC_COUNT }).map((_, idx) => {
    const no = String(idx + 1).padStart(3, "0");
    return {
      id: `ep_${no}`,
      no,
      src: `${BASE}${no}.${EXT}`,
    };
  });
}

module.exports = {
  COMIC_COUNT,
  EXT,
  BASE,
  buildComics,
};

