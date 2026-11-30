export type CategoryId = "that" | "thach" | "hai" | "kyuc" | "tam" | "nhanh";

export type Category = {
  id: CategoryId;
  name: string;
  hint: string;
};

export const CATEGORIES: readonly Category[] = [
  { id: "that", name: "Sự thật", hint: "Thật, vừa đủ" },
  { id: "thach", name: "Thách", hint: "Làm ngay tại bàn" },
  { id: "hai", name: "Hài", hint: "Cười là được" },
  { id: "kyuc", name: "Kỷ niệm", hint: "Chuyện của nhóm" },
  { id: "tam", name: "Tâm sự", hint: "Sâu một nấc" },
  { id: "nhanh", name: "Nhanh", hint: "Một nhịp thở" },
];

export type PlayerRef = { id: string; name: string };

export type Drawn = {
  text: string;
  fresh: boolean;
  category: CategoryId;
  fingerprint: string;
  patternId: string;
};

type Template = {
  id: string;
  category: CategoryId;
  text: string;
  others: 0 | 1 | 2;
  fresh: boolean;
};

const PLACES = [
  "quán trà đá",
  "phòng karaoke",
  "xe buýt cuối ngày",
  "bãi biển vắng",
  "sân thượng",
  "quán phở khuya",
  "rạp chiếu suất sớm",
  "công viên vắng",
  "cầu bộ hành",
  "bếp nhà lúc một giờ",
  "quán net cũ",
  "siêu thị đêm",
  "bến xe",
  "quán cà phê góc phố",
  "hồ bơi bỏ hoang",
  "chiếu phim ngoài trời",
];

const FOODS = [
  "phở",
  "bánh mì ốp la",
  "trà đá",
  "cơm tấm",
  "bún đậu",
  "chè",
  "bánh cuốn",
  "xôi mặn",
  "mì gói nâng cấp",
  "cà phê sữa",
  "sinh tố bơ",
  "nem chua",
];

const TIMES = [
  "sáng chủ nhật",
  "đúng giao thừa",
  "lúc trời vừa mưa",
  "giữa một ca đêm",
  "sau bữa cơm",
  "giờ tan tầm",
  "chiều thứ sáu",
  "lúc mất điện",
  "rạng sáng",
  "giờ nghỉ trưa",
];

const THINGS = [
  "cái sạc dự phòng",
  "chiếc áo khoác cũ",
  "cuốn sổ tay",
  "đôi dép",
  "cái mũ",
  "tấm vé xe",
  "dây sạc rối",
  "mảnh giấy ghi chú",
  "chiếc ly đang cầm",
  "cái túi",
];

const TRAITS = [
  "hay đến trễ",
  "nhớ đường rất giỏi",
  "cười trước khi nói xong",
  "giấu đồ ăn ngon",
  "quên sạc mọi lúc",
  "không bao giờ chọn được quán",
  "giữ vé xem lại hoài",
  "nói nhỏ lúc đang vui",
  "chụp đồ ăn trước khi ăn",
  "nhắn một chữ rồi biến mất",
];

const BANS = ["là", "rồi", "mình", "rất", "ok", "nha", "trời", "kiểu"];

const FALLBACKS = [
  "Kể thêm một chi tiết mà chỉ hôm nay bạn mới nhớ ra.",
  "Trả lời chậm, và không được dùng chữ 'bình thường'.",
  "Nói xong phải chỉ đúng một người liên quan.",
  "Thêm một lý do rất nhỏ, gần như vụn.",
  "Nếu ngại, được kể phiên bản nhẹ hơn — nhưng vẫn phải thật.",
];

function seeds(category: CategoryId, lines: string[], fresh: boolean): Template[] {
  return lines.map((text, index) => ({
    id: `${category}-${fresh ? "n" : "s"}-${index}`,
    category,
    text,
    others: (text.includes("{other2}") ? 2 : text.includes("{other}") ? 1 : 0) as 0 | 1 | 2,
    fresh,
  }));
}

const TEMPLATES: Template[] = [
  ...seeds("that", [
    "{self}, điều bạn đang giả vờ không bận tâm là gì?",
    "{self}, lần gần nhất bạn ghen — dù chỉ một chút — là vì chuyện gì?",
    "{self}, bạn đã từng kể hơi quá một câu chuyện cho {other} nghe chưa? Phần nào?",
    "{self}, thói quen nhỏ nào mà bạn nghĩ cả nhóm chưa ai biết?",
    "{self}, tin nhắn gần đây bạn gõ xong rồi xóa, đại ý là gì?",
    "{self}, nếu phải thừa nhận một điểm yếu trước {other}, bạn chọn điểm nào?",
    "{self}, khoản tiêu nhỏ bạn ngại kể với nhóm là cho việc gì?",
    "{self}, điều bạn ngưỡng mộ thật ở {other} — không khen cho có?",
    "{self}, bạn đang nợ ai trong nhóm một lời cảm ơn?",
    "{self}, lần gần nhất bạn thấy mình trẻ con là lúc nào?",
    "{self}, một chuyện bạn chỉ kể khi đã tin người nghe — kể phần được phép kể.",
    "{self}, bạn đã bao giờ gật một kế hoạch chỉ vì ngại từ chối {other} chưa?",
    "{self}, điều gì khiến bạn khó chịu nhưng bạn vẫn cười cho qua?",
    "{self}, nếu nhóm nhìn điện thoại bạn mười giây, bạn sợ họ thấy mục nào?",
    "{self}, bạn đang muốn thay đổi điều gì mà chưa nói thành lời?",
  ], false),
  ...seeds("that", [
    "{self}, kể một chuyện có thật ở {place} mà bạn chưa kể cho {other}.",
    "{self}, {time}, bạn thường nghĩ đến điều gì hơn là việc ngay trước mắt?",
    "{self}, nếu {thing} của bạn biết nói, nó sẽ tố thói gì?",
    "{self}, xung quanh món {food}, bạn đã từng làm một chuyện hơi tham chưa?",
    "{self}, một lần ở {place} bạn đã không thật lòng với {other}.",
    "{self}, bạn có {trait} không? Đưa một bằng chứng nhỏ.",
    "{self}, điều bạn sẽ làm ở {place} nếu không ai trong nhóm nhìn thấy?",
    "{self}, {time} bạn dễ thành thật hơn. Lúc đó bạn hay nhắn ai?",
    "{self}, {thing} đang giữ một thói quen của bạn. Thói đó là gì?",
    "{self}, nếu {other} hỏi thật lúc đang ăn {food}, bạn sẽ thú nhận điều gì?",
  ], true),
  ...seeds("thach", [
    "{self}, bắt chước cách {other} chào cả nhóm. Mười giây, không giải thích.",
    "{self}, khen {other} một câu thật cụ thể. Cấm nói: dễ thương, tốt bụng, vui.",
    "{self}, hát đúng một câu bài bạn nghe gần nhất. To hơn giọng nói chuyện.",
    "{self}, bán cho {other} một đồ vật trên bàn, trong mười lăm giây.",
    "{self}, để {other} chọn một từ. Câu nói kế tiếp của bạn phải có từ đó.",
    "{self}, ngồi đúng tư thế của {other} cho đến lượt quay sau.",
    "{self}, kể một chuyện xấu hổ của chính mình trong hai mươi giây, không được 'ờ'.",
    "{self}, đặt cho {other} một biệt danh dùng được ở quán trà đá, rồi nói vì sao.",
    "{self}, nói một lời thoại phim thật nghiêm, như đang đóng cảnh cuối.",
    "{self}, giới thiệu {other} theo kiểu MC show hẹn hò. Đúng hai câu.",
    "{self}, làm một động tác năm giây. {other} phải đặt tên cho động tác đó.",
    "{self}, nhìn {other} và nói một việc bạn sẽ nhờ họ lúc hai giờ sáng.",
    "{self}, đổi chỗ với một người và cảm ơn họ theo kiểu rất trang trọng.",
    "{self}, đọc to một trạng thái mạng bạn ước mình dám đăng.",
    "{self}, cả nhóm đếm ngược ba nhịp. Bạn phải cười trước khi họ đếm xong — nếu không, kể một bí mật vô hại.",
  ], false),
  ...seeds("thach", [
    "{self}, diễn cảnh vừa bước vào {place}. {other} phải đoán tâm trạng.",
    "{self}, nói về {food} bằng giọng đang rất xúc động, mười giây.",
    "{self}, dùng {thing} làm đạo cụ. Trong mười hai giây, thuyết phục {other} trân trọng nó.",
    "{self}, gọi tên từng người trên bàn, kèm một tính cách, không lặp từ.",
    "{self}, xin lỗi {other} thật trang trọng vì đã chiếm hết {food}.",
    "{self}, mô tả đường tới {place} mà không dùng tên đường. {other} được hỏi một câu.",
    "{self}, nhập vai người {trait} và chào cả bàn.",
    "{self}, ra luật: đến lượt sau {other} không được nói chữ '{ban}'. Bạn phải nhớ để bắt.",
    "{self}, cầm {thing} và giới thiệu nó như đang bán trên sóng, cho {other} mua.",
    "{self}, thì thầm cho {other} một kế hoạch ở {place}, rồi họ kể lại to cho cả bàn.",
  ], true),
  ...seeds("hai", [
    "{self}, nếu {other} là món ăn đường phố, là món gì — và vì sao hơi đúng?",
    "{self}, đặt tên phim cho tình bạn của bạn và {other}. Càng dở càng tốt.",
    "{self}, {other} mở quán ngày mai. Tên quán, và một luật kỳ quặc?",
    "{self}, cả nhóm kẹt thang máy hai tiếng. Ai gây chuyện trước?",
    "{self}, mô tả {other} bằng một thông báo lỗi trên điện thoại.",
    "{self}, nếu hôm nay là một tập phim, tên tập là gì?",
    "{self}, bạn và {other} đổi não đến hết ngày. Thảm họa đầu tiên là gì?",
    "{self}, linh vật của nhóm là con gì, và nó ghét thói quen nào?",
    "{self}, ai trên bàn sẽ tắt máy khi bị gọi họp lúc bảy giờ sáng?",
    "{self}, viết một dòng trạng thái hộ {other} — họ sẽ vừa giận vừa cười.",
    "{self}, {other} cầm micro. Bài nào khiến cả phòng im một nhịp?",
    "{self}, nếu nhóm có nội quy dán tủ lạnh, điều số một do bạn viết là gì?",
    "{self}, ai giữ bí mật chắc nhất, ai giữ kém nhất? Nói hai tên.",
    "{self}, siêu năng lực vô dụng nào hợp với {other}?",
    "{self}, phiên bản phản diện của bạn sẽ mở đầu câu bằng gì?",
  ], false),
  ...seeds("hai", [
    "{self}, {other} bị lạc ở {place} vào {time}. Họ gọi ai, câu đầu tiên là gì?",
    "{self}, nếu {food} là tính cách của {other}, giải thích cho một người lạ.",
    "{self}, {thing} hóa linh vật nhóm. Nó ghét ai nhất bàn này?",
    "{self}, viết biển hiệu cho {place} do {other} quản lý. Một câu, càng thật càng buồn cười.",
    "{self}, {time}, cả nhóm chỉ được nói bằng tên món ăn. {other} là món nào?",
    "{self}, xếp {other} vào phim quay ở {place}. Vai của họ là gì?",
    "{self}, khen {other} theo hướng {trait}, nhưng nghe vẫn ra lời khen.",
    "{self}, cuộc thi ở {place}: ai về nhất, ai bỏ cuộc vì mải {food}?",
    "{self}, {thing} và {other} đổi chỗ cho nhau một ngày. Chuyện gì vỡ trước?",
    "{self}, biển quảng cáo {food} có mặt {other}. Khẩu hiệu một câu?",
  ], true),
  ...seeds("kyuc", [
    "{self}, kỷ niệm rõ nhất với {other} — chỉ một chi tiết nhỏ, không kể cả câu chuyện.",
    "{self}, lần cả nhóm cười nhiều đến đau bụng là lúc nào?",
    "{self}, bữa ăn nào với nhóm mà bạn vẫn còn nhớ mùi?",
    "{self}, ấn tượng thật lúc mới quen {other} là gì?",
    "{self}, một câu {other} từng nói mà bạn vẫn hay nhắc lại?",
    "{self}, buổi tụ tập nào bạn muốn sống lại đúng một giờ?",
    "{self}, chuyện suýt hỏng nhưng thành kỷ niệm đẹp là chuyện gì?",
    "{self}, sự giúp nhỏ của {other} mà bạn chưa kịp cảm ơn?",
    "{self}, thói quen tụ tập nào của nhóm bạn không muốn mất?",
    "{self}, bức ảnh — có thật hoặc trong đầu — bạn muốn cả nhóm chụp lại?",
    "{self}, lần đầu nhóm làm một việc hơi ngốc cùng nhau là lần nào?",
    "{self}, quán rất bình thường nào lại gắn với nhóm?",
    "{self}, một lần {other} xuất hiện đúng lúc bạn cần?",
    "{self}, đường về nào bạn nhớ tiếng ồn hơn là nhớ cảnh?",
    "{self}, kỷ niệm mà mỗi người kể một kiểu — kể phiên bản của bạn.",
  ], false),
  ...seeds("kyuc", [
    "{self}, có kỷ niệm nào với {other} dính đến {food} không? Kể một hình.",
    "{self}, {place} gợi bạn nhớ buổi nào của nhóm?",
    "{self}, {time} bạn hay nhớ một chuyện cũ. Chuyện đó có {other} không?",
    "{self}, {thing} nào từng đi cùng một kỷ niệm với {other}?",
    "{self}, lần gần nhất cả nhóm ở một nơi na ná {place} là khi nào?",
    "{self}, kể một chi tiết rất nhỏ về {other} từ một buổi {time}.",
    "{self}, món {food} nào xuất hiện trong buổi tụ tập bạn còn nhớ tiếng cười?",
    "{self}, nếu làm lại một buổi ở {place} với đúng những người này, bạn muốn giữ nguyên điều gì?",
    "{self}, {thing} có từng bị bỏ quên trong một lần đi với nhóm không?",
    "{self}, {time} là khung giờ một kỷ niệm với {other} đang nằm. Kể nửa đầu thôi.",
  ], true),
  ...seeds("tam", [
    "{self}, điều bạn muốn cả nhóm hiểu về bạn mà bạn ít khi nói?",
    "{self}, lúc này bạn muốn được đối xử theo cách nào?",
    "{self}, nỗi sợ nhỏ nào bạn muốn {other} biết để đùa vừa phải?",
    "{self}, điều bạn tự hào nhưng ngại khoe là gì?",
    "{self}, nếu nhóm chỉ làm được một việc cho bạn trong tháng này, bạn chọn gì?",
    "{self}, bạn đang bỏ lỡ điều gì vì ngại làm phiền?",
    "{self}, câu bạn muốn nghe từ {other} hôm nay — nói thẳng nội dung.",
    "{self}, phần nào của bạn đang đổi mà nhóm có thể chưa thấy?",
    "{self}, ranh giới nào bạn muốn mọi người giữ giúp?",
    "{self}, điều gì khiến bạn thấy mình thuộc về bàn này?",
    "{self}, lúc mệt, bạn cần im lặng hay cần có người ngồi cạnh?",
    "{self}, một lời bạn từng muốn nói với {other} rồi thôi?",
    "{self}, kỳ vọng nào với chính mình đang hơi nặng?",
    "{self}, khi bị hiểu nhầm, bạn thường giải thích hay im?",
    "{self}, điều dịu dàng nhất bạn nhận từ nhóm này là gì?",
  ], false),
  ...seeds("tam", [
    "{self}, {place} là kiểu nơi bạn dễ nói thật. Hôm nay nói thật một câu với {other}.",
    "{self}, {time} bạn dễ yếu. Lúc ấy bạn cần nhóm theo cách nào?",
    "{self}, {thing} đang ví cho một thứ bạn giữ. Nó là gì?",
    "{self}, nếu {food} là cách bạn nhận sự chăm sóc, bạn đang thiếu kiểu chăm sóc nào?",
    "{self}, việc {trait} có đang làm bạn mệt hơn bạn thừa nhận không?",
    "{self}, một điều ở {place} bạn muốn làm với {other} trước khi năm này hết?",
    "{self}, {time} bạn hay so mình với người khác. Bỏ phép so sánh, bạn còn lại điều gì đáng giữ?",
    "{self}, nói với {other} một giới hạn dịu dàng, nhỏ như chuyện {thing}.",
    "{self}, {food} làm bạn nhớ ai trong nhóm? Vì cảm giác gì, không phải vì món?",
    "{self}, nếu {place} chỉ có bạn và {other}, bạn sẽ nói câu đang để dành nào?",
  ], true),
  ...seeds("nhanh", [
    "{self}, biển hay núi — trong một nhịp thở.",
    "{self}, một từ cho {other}. Không giải thích.",
    "{self}, món bạn gọi khi không muốn chọn?",
    "{self}, giờ này bạn thà đang ở đâu?",
    "{self}, {other} hợp với mùa nào?",
    "{self}, cà phê hay trà, cộng thêm đúng bốn từ.",
    "{self}, ai trong nhóm trả lời tin chậm nhất? Một tên.",
    "{self}, đi hay ở?",
    "{self}, màu của hôm nay?",
    "{self}, sáng hay khuya?",
    "{self}, một bài hát — chỉ được nói tên.",
    "{self}, {other} là mưa phùn hay nắng gắt?",
    "{self}, thứ bạn đang thiếu: tiền hay thời gian?",
    "{self}, tuần này cười hay mệt gần hơn?",
    "{self}, một thành phố bạn muốn cả nhóm lạc vào.",
  ], false),
  ...seeds("nhanh", [
    "{self}, {place} hay ở nhà?",
    "{self}, {food}: ăn ngay hay để dành?",
    "{self}, {other} giống {time} hay giống buổi trưa gắt? Chọn một.",
    "{self}, giữ {thing} hay cho đi?",
    "{self}, ai trên bàn hợp nhất với việc {trait}? Chỉ nói tên.",
    "{self}, {food} nào là của {other}? Nói món, không giải thích.",
    "{self}, tới {place}: đi một mình hay rủ {other}?",
    "{self}, đúng hoặc sai — bạn là người {trait}.",
    "{self}, {time} hay ngay bây giờ?",
    "{self}, {thing} của {other}: mượn được hay không?",
  ], true),
];

export function fingerprint(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

export function categoryById(id: CategoryId): Category {
  const found = CATEGORIES.find((item) => item.id === id);
  if (!found) return CATEGORIES[0]!;
  return found;
}

function pick<T>(items: readonly T[], rng: () => number): T {
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index]!;
}

function fill(template: string, bag: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => bag[key] ?? "");
}

export function takeQuestion(opts: {
  category: CategoryId;
  self: PlayerRef;
  players: readonly PlayerRef[];
  used: ReadonlySet<string>;
  recentPatternIds?: readonly string[];
  rng?: () => number;
}): Drawn {
  const rng = opts.rng ?? Math.random;
  const others = opts.players.filter((player) => player.id !== opts.self.id && player.name.trim());
  const recent = new Set(opts.recentPatternIds ?? []);
  const eligible = TEMPLATES.filter((template) => {
    if (template.category !== opts.category) return false;
    if (template.others > others.length) return false;
    return true;
  });
  const preferred = eligible.filter((template) => !recent.has(template.id));
  const pool = preferred.length > 0 ? preferred : eligible;

  const attempt = (template: Template): string | null => {
    const other = others.length > 0 ? pick(others, rng) : opts.self;
    let other2 = other;
    if (others.length >= 2) {
      const rest = others.filter((player) => player.id !== other.id);
      other2 = rest.length > 0 ? pick(rest, rng) : other;
    }
    const text = fill(template.text, {
      self: opts.self.name,
      other: other.name,
      other2: other2.name,
      place: pick(PLACES, rng),
      food: pick(FOODS, rng),
      time: pick(TIMES, rng),
      thing: pick(THINGS, rng),
      trait: pick(TRAITS, rng),
      ban: pick(BANS, rng),
    }).replace(/\s+/g, " ").trim();
    if (!text || text.includes("{") || text.includes("}")) return null;
    const fp = fingerprint(text);
    if (opts.used.has(fp)) return null;
    return text;
  };

  const tried = new Set<string>();
  for (let i = 0; i < 80 && pool.length > 0; i++) {
    const template = pick(pool, rng);
    const text = attempt(template);
    if (!text) continue;
    const fp = fingerprint(text);
    if (tried.has(fp)) continue;
    tried.add(fp);
    return {
      text,
      fresh: template.fresh,
      category: opts.category,
      fingerprint: fp,
      patternId: template.id,
    };
  }

  const base = pool.length > 0 ? pick(pool, rng) : eligible[0];
  const stem = base
    ? attempt(base) ?? `${opts.self.name}, đến lượt bạn.`
    : `${opts.self.name}, đến lượt bạn.`;
  for (let i = 0; i < FALLBACKS.length + 4; i++) {
    const extra = FALLBACKS[i % FALLBACKS.length]!;
    const text = `${stem} ${extra}`;
    const fp = fingerprint(text);
    if (!opts.used.has(fp)) {
      return {
        text,
        fresh: true,
        category: opts.category,
        fingerprint: fp,
        patternId: `fallback-${i}`,
      };
    }
  }

  const text = `${opts.self.name}, câu riêng của vòng này: ${FALLBACKS[0]} Số ${opts.used.size + 1}.`;
  return {
    text,
    fresh: true,
    category: opts.category,
    fingerprint: fingerprint(text),
    patternId: "fallback-last",
  };
}

/** Names mentioned in a question, longest first, for highlighting. */
export function mentionedNames(text: string, names: readonly string[]): string[] {
  return [...names]
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .sort((a, b) => b.length - a.length)
    .filter((name) => text.includes(name));
}
