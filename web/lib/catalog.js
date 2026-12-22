const works = [
  {
    id: "tram-mua",
    title: "Trạm Mưa",
    author: "MangaTool",
    format: "novel",
    accent: "plum",
    cover: "rain",
    rating: 4.8,
    reads: 12840,
    status: "ongoing",
    synopsis: "Một người gác ga tìm thấy chiếc vé đến nơi đã biến mất khỏi mọi bản đồ.",
    tags: ["Bí ẩn", "Kỳ ảo"],
    chapters: [
      {
        id: "ve-cuoi",
        title: "Tấm vé cuối",
        paragraphs: [
          "Đúng sáu giờ, chuông nhà ga ngân một tiếng. Linh gấp tờ báo, tắt quạt và đưa tay về phía công tắc đèn.",
          "Trên băng ghế đối diện quầy, một tấm vé ướt đang nằm bên cạnh chiếc ô màu vàng. Cả buổi chiều không có ai vào ga.",
          "Điểm đến được in bằng mực xanh: Trạm Mưa. Linh lật mặt sau. Bên dưới ngày khởi hành là nét chữ của chính cô.",
          "Đừng để chuyến tàu cuối đi qua.",
          "Ngoài cửa kính, đèn tín hiệu chuyển từ đỏ sang xanh. Đường ray sáng lên trong màn nước, còn chiếc đồng hồ treo tường bắt đầu quay ngược.",
        ],
      },
      {
        id: "duong-ray",
        title: "Đường ray thứ ba",
        paragraphs: [
          "Linh bước ra sân ga. Dưới lớp nước mưa, hai đường ray quen thuộc lặng lẽ tách ra, nhường chỗ cho một đường ray mới.",
          "Chuyến tàu không kéo còi. Khi nó dừng, người lái mở cửa và đặt một chiếc áo mưa khô lên bậc thềm.",
          "‘Cô đến đúng lúc,’ ông nói. ‘Nhà ga bên kia vẫn còn sáng đèn.’",
        ],
      },
    ],
  },
  {
    id: "tin-nhan-quy-dao",
    title: "Tin Nhắn Từ Quỹ Đạo",
    author: "MangaTool",
    format: "chat",
    accent: "mint",
    cover: "stars",
    rating: 4.9,
    reads: 9500,
    status: "complete",
    synopsis: "Hai kỹ sư trao đổi qua một kênh liên lạc mà vệ tinh đã ngừng sử dụng.",
    tags: ["Khoa học viễn tưởng"],
    chapters: [
      {
        id: "kenh-so-bay",
        title: "Kênh số bảy",
        messages: [
          { speaker: "An", text: "Kênh số bảy, có ai nghe thấy không?" },
          { speaker: "Vy", text: "Tôi nghe thấy. Đồng hồ của anh chỉ mấy giờ?" },
          { speaker: "An", text: "02:17. Sao vậy?" },
          { speaker: "Vy", text: "Bên này là 02:17, nhưng cách anh đúng một ngày." },
        ],
      },
    ],
  },
  {
    id: "ban-do-sao", title: "Bản Đồ Sao", author: "Lam Vũ", format: "comic",
    accent: "mint", cover: "stars", rating: 4.9, reads: 24680, status: "ongoing",
    synopsis: "Ở nơi những vì sao rơi xuống biển, một người vẽ bản đồ tìm đường trở về nhà.",
    tags: ["Phiêu lưu", "Kỳ ảo"],
    chapters: [
      { id: "hai-dang", title: "Đài quan sát cuối cùng", images: ["stars"], captions: ["Ngày thứ 27. Đài quan sát vẫn chờ một vì sao quay lại.", "Bản đồ trong tay cô sáng lên. Lần đầu tiên, những chòm sao bắt đầu di chuyển.", "Phía bên kia đại dương, một lối đi vừa mở."] },
      { id: "bien-may", title: "Phía bên kia biển mây", images: ["stars"], captions: ["Cô ghi lại hướng gió, gấp tấm bản đồ và bước về phía biển.", "Đôi khi đường về nhà bắt đầu bằng một chuyến đi xa hơn."] },
    ],
  },
  {
    id: "thu-vien-gio", title: "Thư Viện Của Gió", author: "Hạ An", format: "novel",
    accent: "plum", cover: "rain", rating: 4.7, reads: 7800, status: "complete",
    synopsis: "Mỗi cuốn sách được trả về đều mang theo một ký ức của thành phố.",
    tags: ["Đời thường", "Kỳ ảo"],
    chapters: [{ id: "sach-tra-muon", title: "Cuốn sách trả muộn", paragraphs: ["Bà thủ thư đã nghỉ hưu ba năm, nhưng sáng nay chiếc chuông cửa vẫn gọi đúng tên bà.", "Trên quầy là một quyển sách không có tên tác giả. Giữa hai trang giấy có mùi gió biển, một chiếc lá vẫn còn xanh.", "Bà mở sổ cho mượn. Ở dòng cuối cùng, ngày trả sách được ghi là ngày mai."] }],
  },
  {
    id: "hen-o-tang-may", title: "Hẹn Ở Tầng Mây", author: "Mộc", format: "chat",
    accent: "mint", cover: "stars", rating: 4.6, reads: 6200, status: "ongoing",
    synopsis: "Một tin nhắn gửi nhầm đưa hai người lạ đến cùng một sân thượng.",
    tags: ["Đời thường", "Tình cảm"],
    chapters: [{ id: "gui-nham", title: "Tin nhắn gửi nhầm", messages: [{ speaker: "Minh", text: "Cậu còn giữ chậu bạc hà chứ?" }, { speaker: "Linh", text: "Chắc bạn nhắn nhầm rồi. Nhưng tôi cũng có một chậu bạc hà." }, { speaker: "Minh", text: "Nó có đang ở trên sân thượng không?" }, { speaker: "Linh", text: "Đúng. Tầng mây thứ năm, cạnh cầu thang." }] }],
  },
  {
    id: "chuyen-tau-dem", title: "Chuyến Tàu Đêm", author: "Lam Vũ", format: "comic",
    accent: "plum", cover: "rain", rating: 4.8, reads: 18400, status: "complete",
    synopsis: "Chuyến tàu cuối ngày đưa hành khách đến nơi họ cần tới nhất.",
    tags: ["Bí ẩn", "Phiêu lưu"],
    chapters: [{ id: "san-ga", title: "Sân ga không tên", images: ["rain"], captions: ["Chiếc đồng hồ dừng lại đúng lúc chuyến tàu đến.", "Trên tấm vé, tên người hành khách đã nhạt đi. Chỉ còn lại một nơi để trở về."] }],
  },
];

export function seedCatalog() { return structuredClone(works); }

function searchable(text) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replaceAll("đ", "d");
}

function summary(work) {
  const { chapters, ...metadata } = work;
  return {
    ...metadata,
    chapters: chapters.map(({ id, title }) => ({ id, title })),
  };
}

export function listWorks(query = "") {
  const terms = searchable(query.trim()).split(/\s+/).filter(Boolean);
  return works.filter((work) => {
    const index = searchable([work.title, work.author, ...work.tags].join(" "));
    return terms.every((term) => index.includes(term));
  }).map(summary);
}

export function getWork(id) {
  const work = works.find((item) => item.id === id);
  return work ? summary(work) : null;
}

export function getChapter(workId, chapterId) {
  const work = works.find((item) => item.id === workId);
  if (!work) return null;
  const index = work.chapters.findIndex((chapter) => chapter.id === chapterId);
  if (index === -1) return null;
  return {
    ...work.chapters[index],
    workId,
    format: work.format,
    previousId: work.chapters[index - 1]?.id ?? null,
    nextId: work.chapters[index + 1]?.id ?? null,
  };
}
