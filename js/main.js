// 未来科技展览交互脚本

// 通用：获取今天日期 YYYY-MM-DD
const today = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// 通用：创建并设置文本元素
const makeElement = (tag, text, className) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
};

// 通用：读取 URL 查询参数，没有就返回空字符串
const getQueryParam = (key) => {
  return new URLSearchParams(window.location.search).get(key) ?? "";
};

// 1. 展品页逻辑：分类筛选 + 关键词搜索 + 详情展开 + 交替排列
const initExhibits = () => {
  const filterBtns = document.querySelectorAll(".filters button");
  const rows = document.querySelectorAll(".exhibit-row");
  const searchInput = document.getElementById("search-input");
  const emptyTip = document.getElementById("no-results");
  let activeCategory = "全部";

  const applyExhibitFilter = () => {
    const keyword = searchInput?.value.trim().toLowerCase() ?? "";
    let visibleCount = 0;

    rows.forEach((row) => {
      const matchCat = activeCategory === "全部" || row.dataset.category === activeCategory;
      const matchText = row.textContent.toLowerCase().includes(keyword);

      if (matchCat && matchText) {
        row.style.display = "block";
        row.classList.toggle("reverse", visibleCount % 2 === 1);
        visibleCount++;
      } else {
        row.style.display = "none";
      }
    });

    if (emptyTip) {
      emptyTip.style.display = visibleCount === 0 ? "block" : "none";
    }
  };

  const setActiveFilter = (targetBtn) => {
    filterBtns.forEach((btn) => btn.classList.remove("active"));
    targetBtn.classList.add("active");
    activeCategory = targetBtn.dataset.filter || "全部";
    applyExhibitFilter();
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => setActiveFilter(btn));
  });

  searchInput?.addEventListener("input", applyExhibitFilter);

  // 详情展开与收起（显示与隐藏）
  rows.forEach((row) => {
    const btn = row.querySelector(".detail-btn");
    const detailBox = row.querySelector(".exhibit-detail");
    if (!btn || !detailBox) return;

    btn.addEventListener("click", () => {
      const isOpen = detailBox.style.display === "block";
      detailBox.style.display = isOpen ? "none" : "block";
      btn.textContent = isOpen ? "查看详情" : "收起详情";
    });
  });

  // 支持分类参数和首页展品书签直达。
  const queryCat = getQueryParam("cat");
  if (queryCat) {
    const matchedBtn = [...filterBtns].find((btn) => btn.dataset.filter === queryCat);
    if (matchedBtn) setActiveFilter(matchedBtn);
  }
  const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
  if (target && target.classList.contains("exhibit-row")) {
    searchInput.value = "";
    const category = target.dataset.category;
    const categoryBtn = [...filterBtns].find((btn) => btn.dataset.filter === category);
    if (categoryBtn) setActiveFilter(categoryBtn);
    requestAnimationFrame(() => target.scrollIntoView());
  }
};

// 2. 预约参观页逻辑（localStorage 仅在本页读写，含 2 条预置记录）
const initVisit = () => {
  const storageKey = "future.exhibit.visits.v2";
  const form = document.getElementById("visit-form");
  const {
    visitor: visitorInput,
    zone: zoneSelect,
    day: dayInput,
    slot: slotSelect
  } = form.elements;
  const message = document.getElementById("visit-message");
  const listBox = document.getElementById("visit-records");
  const countAi = document.getElementById("count-ai");
  const countSpace = document.getElementById("count-space");
  const countAll = document.getElementById("count-all");

  const allowedZones = ["全馆通览", "人工智能", "航空航天"];
  const allowedSlots = ["上午 09:30-11:30", "下午 14:00-16:30"];
  const exampleIds = ["V_DEMO_1", "V_DEMO_2"];
  const statusLabel = {
    booked: "已预约",
    cancelled: "已取消"
  };

  dayInput.min = today();
  dayInput.value = today();
  const sourceZone = getQueryParam("zone");
  if (allowedZones.includes(sourceZone)) zoneSelect.value = sourceZone;

  const isExampleRecord = (id) => exampleIds.includes(id);

  // 使用 Date 时间戳拼接编号，保证 file:// 下可直接运行
  const makeRecordId = () => `V${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  const saveRecords = (records) => {
    localStorage.setItem(storageKey, JSON.stringify(records));
  };

  const loadRecords = () => {
    let saved = null;
    try {
      saved = localStorage.getItem(storageKey);
    } catch {
      return [];
    }

    if (saved === null) {
      const defaults = [
        { id: "V_DEMO_1", visitor: "林同学", zone: "人工智能", day: today(), slot: "下午 14:00-16:30", status: "booked" },
        { id: "V_DEMO_2", visitor: "陈同学", zone: "航空航天", day: today(), slot: "上午 09:30-11:30", status: "booked" }
      ];
      try {
        saveRecords(defaults);
      } catch {
        // 存不进去也不影响显示预置记录
      }
      return defaults;
    }

    try {
      return JSON.parse(saved);
    } catch {
      return [];
    }
  };

  const cancelRecord = (id) => {
    if (!confirm("确定取消这条参观预约吗？")) return;
    const records = loadRecords();
    const target = records.find((record) => record.id === id);
    if (!target || target.status !== "booked") {
      message.textContent = "这条预约状态已更新。";
      renderRecords();
      return;
    }
    target.status = "cancelled";
    try {
      saveRecords(records);
    } catch {
      message.textContent = "无法保存更改，请检查浏览器设置。";
      return;
    }
    message.textContent = "已取消参观预约。";
    renderRecords();
  };

  const renderRecords = () => {
    listBox.replaceChildren();
    const records = loadRecords();
    const valid = records.filter((item) => item.status === "booked" && !isExampleRecord(item.id));
    countAi.textContent = `${valid.filter((item) => item.zone === "人工智能").length} 笔`;
    countSpace.textContent = `${valid.filter((item) => item.zone === "航空航天").length} 笔`;
    const wholeCount = valid.filter((item) => item.zone === "全馆通览").length;
    countAll.textContent = `全馆通览 · ${wholeCount} 笔`;
    countAll.hidden = wholeCount === 0;
    if (records.length === 0) {
      listBox.append(makeElement("p", "还没有参观预约记录，可以在上方提交一条。", "record-empty"));
      return;
    }

    records.forEach((item) => {
      const row = makeElement("article", "", "record-item");

      const info = makeElement("div", "", "record-info");
      const title = isExampleRecord(item.id) ? `${item.zone}（示例记录）` : item.zone;
      info.append(
        makeElement("h3", title),
        makeElement("p", `${item.visitor} · ${item.day} · ${item.slot}`)
      );

      const side = makeElement("div", "", "record-side");
      side.append(makeElement("span", statusLabel[item.status] ?? item.status, "record-status"));
      if (item.status === "booked") {
        const btn = makeElement("button", "取消预约", "btn btn-light btn-sm");
        btn.type = "button";
        btn.addEventListener("click", () => cancelRecord(item.id));
        side.append(btn);
      }

      row.append(info, side);
      listBox.append(row);
    });
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = visitorInput.value.trim();
    const zone = zoneSelect.value;
    const day = dayInput.value;
    const slot = slotSelect.value;

    if (name === "") {
      message.textContent = "请填写参观人姓名。";
      return;
    }
    if (!allowedZones.includes(zone)) {
      message.textContent = "请选择要参观的展区。";
      return;
    }
    if (day < today() || !allowedSlots.includes(slot)) {
      message.textContent = "请选择有效的参观日期和时段。";
      return;
    }

    const records = loadRecords();
    // 预置的示例记录不参与重复判断
    const isDuplicate = records.some((item) =>
      item.visitor === name &&
      item.zone === zone &&
      item.day === day &&
      item.slot === slot &&
      item.status === "booked" &&
      !isExampleRecord(item.id)
    );
    if (isDuplicate) {
      message.textContent = "你已经预约过这个展区的同一时段了。";
      return;
    }

    records.unshift({
      id: makeRecordId(),
      visitor: name,
      zone,
      day,
      slot,
      status: "booked"
    });
    try {
      saveRecords(records);
    } catch {
      message.textContent = "无法写入本地记录，请检查浏览器权限。";
      return;
    }

    const [, month, date] = day.split("-");
    const selectedZone = zone === "全馆通览" ? zone : `${zone}展区`;
    message.textContent = `预约成功 · ${selectedZone} · ${Number(month)} 月 ${Number(date)} 日${slot.split(" ")[0]}`;
    visitorInput.value = "";
    slotSelect.value = "";
    renderRecords();
  });

  renderRecords();
};

// 3. 趣味科技倾向测试页逻辑
const initQuiz = () => {
  const form = document.getElementById("quiz-form");
  const resetBtn = document.getElementById("quiz-reset");
  const resultBox = document.getElementById("quiz-result");
  const questionCount = 5;

  // 每种倾向对应的推荐结果，顺序决定同分时谁优先
  const results = [
    {
      type: "ai",
      title: "推荐先逛：人工智能（芯片与脑机接口）",
      desc: "你更关心计算硬件与脑电信号，人工智能展区的芯片和脑机接口图片值得看看。",
      href: "exhibits.html?cat=人工智能#nvidia-chip",
      button: "看 NVIDIA 图形芯片"
    },
    {
      type: "space",
      title: "推荐先逛：航空航天",
      desc: "你对 SpaceX 可回收火箭和神舟二十四号任务更感兴趣，可以先看航空航天展品。",
      href: "exhibits.html?cat=航空航天#rocket-exhibit",
      button: "看火箭回收"
    },
    {
      type: "robot",
      title: "推荐先逛：人工智能（机器人方向）",
      desc: "你喜欢看机械结构与步态控制，点进人工智能展区就能看到宇树 G1 和 Tesla Optimus。",
      href: "exhibits.html?cat=人工智能#unitree-g1",
      button: "看宇树 G1"
    },
    {
      type: "all",
      title: "推荐先逛：全馆综合路线",
      desc: "你习惯把技术放在完整生活场景里对比，从头到尾按展品清单走一遍最舒服。",
      href: "exhibits.html",
      button: "查看全部展品"
    }
  ];

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const scores = results.map(() => 0);
    for (let i = 0; i < questionCount; i++) {
      const selected = document.querySelector(`input[name="q${i}"]:checked`)?.value ?? "";
      if (selected === "") {
        resultBox.replaceChildren(
          makeElement("h3", "还没选完题目"),
          makeElement("p", `请先完成第 ${i + 1} 题再查看测试结果。`)
        );
        resultBox.style.display = "block";
        return;
      }

      const typeIndex = results.findIndex((item) => item.type === selected);
      if (typeIndex !== -1) scores[typeIndex]++;
    }

    // indexOf 返回第一个最高分的位置，同分时取靠前的
    const best = results[scores.indexOf(Math.max(...scores))];
    const link = makeElement("a", best.button, "btn btn-dark btn-sm");
    link.href = best.href;

    resultBox.replaceChildren(
      makeElement("h3", best.title),
      makeElement("p", best.desc),
      link
    );
    resultBox.style.display = "block";
    resultBox.scrollIntoView();
  });

  resetBtn.addEventListener("click", () => {
    resultBox.replaceChildren();
    resultBox.style.display = "none";
  });
};

// 0. 首页顶部三屏轮播：第 1 屏视频，停留后自动切到第 2、3 屏图片并循环
const initHomeCarousel = () => {
  const header = document.querySelector(".site-header");
  const slides = document.querySelectorAll(".hero-slide");
  const dots = document.querySelectorAll(".carousel-dot");
  const prevBtn = document.getElementById("hero-prev");
  const nextBtn = document.getElementById("hero-next");
  const video = document.getElementById("hero-video");
  if (slides.length === 0) return;

  let current = 0;
  let timer = null;

  const scheduleNext = () => {
    clearTimeout(timer);
    // 视频屏用 9 秒展示升空和回落，后两张图片各停留 5 秒。
    const delay = current === 0 ? 9000 : 5000;
    timer = setTimeout(() => showSlide(current + 1), delay);
  };

  const showSlide = (index) => {
    // 首尾相接循环
    current = (index + slides.length) % slides.length;

    header.classList.toggle("light-hero", slides[current].dataset.nav === "dark");
    slides.forEach((slide, i) => slide.classList.toggle("active", i === current));
    dots.forEach((dot, i) => dot.classList.toggle("active", i === current));

    if (video) {
      if (current === 0) {
        video.currentTime = 0;
        // play() 返回 Promise，被浏览器拦截自动播放时会 reject，这里吞掉
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }

    scheduleNext();
  };

  dots.forEach((dot, i) => {
    dot.addEventListener("click", () => showSlide(i));
  });

  prevBtn?.addEventListener("click", () => showSlide(current - 1));
  nextBtn?.addEventListener("click", () => showSlide(current + 1));

  scheduleNext();
};

// 首页滚动时，更新固定导航的底色，并显示进入视野的卡片。
const initHomeScroll = () => {
  const header = document.querySelector(".site-header");
  const carousel = document.querySelector(".hero-carousel");
  const cards = document.querySelectorAll(".home-card");

  const updateOnScroll = () => {
    header.classList.toggle("over-hero", carousel.getBoundingClientRect().bottom > header.offsetHeight);

    cards.forEach((card) => {
      if (card.getBoundingClientRect().top < window.innerHeight * 0.8) {
        card.classList.remove("card-pending");
      }
    });
  };

  // 还没滚到的卡片先标记为待显示
  cards.forEach((card) => {
    if (card.getBoundingClientRect().top >= window.innerHeight * 0.8) {
      card.classList.add("card-pending");
    }
  });

  window.addEventListener("scroll", updateOnScroll, { passive: true });
  window.addEventListener("resize", updateOnScroll);
  updateOnScroll();
};

// 4. 移动端导航：先显示一级栏目，点栏目再展开其子项。
const initMobileNav = () => {
  const toggleBtn = document.getElementById("menu-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggleBtn || !nav) return;

  toggleBtn.addEventListener("click", () => {
    const open = toggleBtn.getAttribute("aria-expanded") !== "true";
    nav.classList.toggle("open", open);
    toggleBtn.textContent = open ? "收起" : "菜单";
    toggleBtn.setAttribute("aria-expanded", String(open));
    if (!open) {
      nav.querySelectorAll(".submenu-open").forEach((item) => item.classList.remove("submenu-open"));
      nav.querySelectorAll(".nav-parent").forEach((link) => link.setAttribute("aria-expanded", "false"));
    }
  });

  nav.querySelectorAll(":scope > ul > li > a").forEach((link) => {
    if (!link.nextElementSibling?.classList.contains("sub-nav")) return;
    link.classList.add("nav-parent");
    link.setAttribute("aria-expanded", "false");
    link.addEventListener("click", (event) => {
      if (window.innerWidth > 768) return;
      event.preventDefault();
      const parent = link.parentElement;
      const opening = !parent.classList.contains("submenu-open");
      nav.querySelectorAll(".submenu-open").forEach((item) => item.classList.remove("submenu-open"));
      nav.querySelectorAll(".nav-parent").forEach((item) => item.setAttribute("aria-expanded", "false"));
      parent.classList.toggle("submenu-open", opening);
      link.setAttribute("aria-expanded", String(opening));
    });
  });
};

// 5. 匿名留言仅在当前页面展示，刷新后恢复示例。
const initFeedback = () => {
  const form = document.getElementById("feedback-form");
  const contentInput = form.elements.content;
  const message = document.getElementById("feedback-message");
  const listBox = document.getElementById("feedback-list");
  const records = [
    { content: "火箭升空的画面很短，但再看双助推器落地的照片，能发现着陆腿已经展开。", example: true },
    { content: "宇树 G1 的腿部关节让我停下来看了很久，和 Optimus 放在一起挺有意思。", example: true }
  ];

  const renderFeedback = () => {
    listBox.replaceChildren();
    records.forEach(({ content, example }) => {
      const box = makeElement("article", "", "feedback-item");
      box.append(
        makeElement("p", content),
        makeElement("small", example ? "匿名观众 · 示例留言" : "匿名观众")
      );
      listBox.append(box);
    });
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const content = contentInput.value.trim();
    if (!content) {
      message.textContent = "请填写留言内容。";
      return;
    }
    records.unshift({ content, example: false });
    message.textContent = "匿名留言已显示在下方。";
    contentInput.value = "";
    renderFeedback();
  });
  renderFeedback();
};

// 页面加载入口
window.addEventListener("load", () => {
  initMobileNav();

  switch (document.body.dataset.page) {
    case "index":
      initHomeCarousel();
      initHomeScroll();
      break;
    case "exhibits":
      initExhibits();
      break;
    case "visit":
      initVisit();
      break;
    case "quiz":
      initQuiz();
      break;
    case "feedback":
      initFeedback();
      break;
  }
});
