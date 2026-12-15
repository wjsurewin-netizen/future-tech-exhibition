// 通用：获取今天日期 YYYY-MM-DD
function pad2(n) {
  if (n < 10) return "0" + n;
  return String(n);
}

function today() {
  const now = new Date();
  return now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
}

// 通用：创建并设置文本元素
function makeElement(tag, text, className) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

// 通用：检查数组是否包含目标值
function hasValue(list, target) {
  for (let i = 0; i < list.length; i++) {
    if (list[i] === target) return true;
  }
  return false;
}

// 通用：读取 URL 查询参数
function getQueryParam(key) {
  const search = window.location.search;
  if (!search || search.length < 2) return "";
  let pairs = search.substring(1).split("&");
  for (let i = 0; i < pairs.length; i++) {
    let kv = pairs[i].split("=");
    if (kv[0] === key && kv.length > 1) {
      return decodeURIComponent(kv[1]);
    }
  }
  return "";
}

// 1. 展品页逻辑：分类筛选 + 关键词搜索 + 详情展开 + 交替排列
function initExhibits() {
  const filterBtns = document.querySelectorAll(".filters button");
  const rows = document.querySelectorAll(".exhibit-row");
  const searchInput = document.getElementById("search-input");
  const emptyTip = document.getElementById("no-results");
  let activeCategory = "全部";

  function applyExhibitFilter() {
    let keyword = "";
    if (searchInput && searchInput.value) {
      keyword = searchInput.value.trim().toLowerCase();
    }

    let visibleCount = 0;
    for (let i = 0; i < rows.length; i++) {
      let row = rows[i];
      let cat = row.getAttribute("data-category");
      let text = (row.textContent || "").toLowerCase();
      let matchCat = activeCategory === "全部" || cat === activeCategory;
      let matchText = keyword === "" || text.indexOf(keyword) !== -1;

      if (matchCat && matchText) {
        row.style.display = "block";
        if (visibleCount % 2 === 1) {
          row.classList.add("reverse");
        } else {
          row.classList.remove("reverse");
        }
        visibleCount++;
      } else {
        row.style.display = "none";
      }
    }

    if (emptyTip) {
      emptyTip.style.display = visibleCount === 0 ? "block" : "none";
    }
  }

  function setActiveFilter(targetBtn) {
    for (let i = 0; i < filterBtns.length; i++) {
      filterBtns[i].classList.remove("active");
    }
    targetBtn.classList.add("active");
    activeCategory = targetBtn.getAttribute("data-filter") || "全部";
    applyExhibitFilter();
  }

  function bindFilterButton(btn) {
    btn.onclick = function () {
      setActiveFilter(btn);
    };
  }

  for (let i = 0; i < filterBtns.length; i++) {
    bindFilterButton(filterBtns[i]);
  }

  if (searchInput) {
    searchInput.oninput = applyExhibitFilter;
  }

  // 详情展开与收起（显示与隐藏）
  function bindDetailButton(btn, detailBox) {
    btn.onclick = function () {
      if (detailBox.style.display === "block") {
        detailBox.style.display = "none";
        btn.textContent = "查看详情";
      } else {
        detailBox.style.display = "block";
        btn.textContent = "收起详情";
      }
    };
  }

  for (let j = 0; j < rows.length; j++) {
    let btn = rows[j].querySelector(".detail-btn");
    let detailBox = rows[j].querySelector(".exhibit-detail");
    if (btn && detailBox) {
      bindDetailButton(btn, detailBox);
    }
  }

  // 展品书签优先于分类参数，避免目标被筛选隐藏。
  let queryCat = getQueryParam("cat");
  const target = document.getElementById(window.location.hash.substring(1));
  const isExhibit = target && target.classList.contains("exhibit-row");
  if (isExhibit) {
    queryCat = target.getAttribute("data-category");
    searchInput.value = "";
  }
  if (queryCat) {
    for (let k = 0; k < filterBtns.length; k++) {
      if (filterBtns[k].getAttribute("data-filter") === queryCat) {
        setActiveFilter(filterBtns[k]);
        break;
      }
    }
  }
  if (isExhibit) target.scrollIntoView();
}

// 2. 预约参观页逻辑（localStorage 仅在本页读写，含 2 条预置记录）
function initVisit() {
  const storageKey = "future.exhibit.visits.v2";
  const form = document.getElementById("visit-form");
  const visitorInput = form.elements["visitor"];
  const zoneSelect = form.elements["zone"];
  const dayInput = form.elements["day"];
  const slotSelect = form.elements["slot"];
  const message = document.getElementById("visit-message");
  const listBox = document.getElementById("visit-records");
  const countAi = document.getElementById("count-ai");
  const countSpace = document.getElementById("count-space");
  const countAll = document.getElementById("count-all");
  const barSummary = document.getElementById("visit-live-summary");

  const allowedZones = ["全馆通览", "人工智能", "航空航天"];
  const allowedSlots = ["上午 09:30-11:30", "下午 14:00-16:30"];
  const statusLabel = {
    booked: "已预约",
    cancelled: "已取消"
  };

  dayInput.min = today();
  dayInput.value = today();
  let sourceZone = getQueryParam("zone");
  if (hasValue(allowedZones, sourceZone)) zoneSelect.value = sourceZone;

  function updateVisitBar() {
    if (!barSummary) return;
    const name = visitorInput.value.trim() || "待填姓名";
    barSummary.textContent = name + " · " + zoneSelect.value + " · " + dayInput.value + " · " + (slotSelect.value || "尚未选择时段");
  }
  visitorInput.oninput = updateVisitBar;
  zoneSelect.onchange = updateVisitBar;
  dayInput.onchange = updateVisitBar;
  slotSelect.onchange = updateVisitBar;

  // 用时间和随机数生成预约编号。
  function makeRecordId() {
    return "V" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000);
  }

  function saveRecords(records) {
    localStorage.setItem(storageKey, JSON.stringify(records));
  }

  function loadRecords() {
    let saved = null;
    try {
      saved = localStorage.getItem(storageKey);
    } catch (e) {
      return [];
    }
    if (saved === null) {
      let defaults = [
        { id: "V_DEMO_1", visitor: "林同学", zone: "人工智能", day: today(), slot: "下午 14:00-16:30", status: "booked" },
        { id: "V_DEMO_2", visitor: "陈同学", zone: "航空航天", day: today(), slot: "上午 09:30-11:30", status: "booked" }
      ];
      try {
        saveRecords(defaults);
      } catch (e) {}
      return defaults;
    }
    try {
      return JSON.parse(saved);
    } catch (e) {
      return [];
    }
  }

  function cancelRecord(id) {
    if (!confirm("确定取消这条参观预约吗？")) return;
    let records = loadRecords();
    let target = null;
    for (let i = 0; i < records.length; i++) {
      if (records[i].id === id) {
        target = records[i];
        break;
      }
    }
    if (!target || target.status !== "booked") {
      message.textContent = "这条预约状态已更新。";
      renderRecords();
      return;
    }
    target.status = "cancelled";
    try {
      saveRecords(records);
    } catch (e) {
      message.textContent = "无法保存更改，请检查浏览器设置。";
      return;
    }
    message.textContent = "已取消参观预约。";
    renderRecords();
  }

  function bindCancelButton(btn, recordId) {
    btn.onclick = function () {
      cancelRecord(recordId);
    };
  }

  function isExampleRecord(id) {
    return id === "V_DEMO_1" || id === "V_DEMO_2";
  }

  function renderRecords() {
    listBox.innerHTML = "";
    let records = loadRecords();
    let ai = 0;
    let space = 0;
    let all = 0;
    for (let n = 0; n < records.length; n++) {
      if (records[n].status !== "booked" || isExampleRecord(records[n].id)) continue;
      if (records[n].zone === "人工智能") ai++;
      if (records[n].zone === "航空航天") space++;
      if (records[n].zone === "全馆通览") all++;
    }
    countAi.textContent = ai + " 笔";
    countSpace.textContent = space + " 笔";
    countAll.textContent = "全馆通览 · " + all + " 笔";
    countAll.hidden = all === 0;
    if (records.length === 0) {
      listBox.appendChild(makeElement("p", "还没有参观预约记录，可以在上方提交一条。", "record-empty"));
      return;
    }

    for (let i = 0; i < records.length; i++) {
      let item = records[i];
      let row = makeElement("article", "", "record-item");

      let info = makeElement("div", "", "record-info");
      let title = item.zone;
      if (isExampleRecord(item.id)) title += "（示例记录）";
      info.appendChild(makeElement("h3", title));
      info.appendChild(makeElement("p", item.visitor + " · " + item.day + " · " + item.slot));
      row.appendChild(info);

      let side = makeElement("div", "", "record-side");
      side.appendChild(makeElement("span", statusLabel[item.status] || item.status, "record-status"));
      if (item.status === "booked") {
        let btn = makeElement("button", "取消预约", "btn btn-light btn-sm");
        btn.type = "button";
        bindCancelButton(btn, item.id);
        side.appendChild(btn);
      }
      row.appendChild(side);
      listBox.appendChild(row);
    }
  }

  form.onsubmit = function () {
    let name = visitorInput.value.trim();
    let zone = zoneSelect.value;
    let day = dayInput.value;
    let slot = slotSelect.value;

    if (name === "") {
      message.textContent = "请填写参观人姓名。";
      return false;
    }
    if (!hasValue(allowedZones, zone)) {
      message.textContent = "请选择要参观的展区。";
      return false;
    }
    if (day < today() || !hasValue(allowedSlots, slot)) {
      message.textContent = "请选择有效的参观日期和时段。";
      return false;
    }

    let records = loadRecords();
    for (let i = 0; i < records.length; i++) {
      let item = records[i];
      if (item.visitor === name && item.zone === zone && item.day === day && item.slot === slot && item.status === "booked") {
        if (isExampleRecord(item.id)) continue;
        message.textContent = "你已经预约过这个展区的同一时段了。";
        return false;
      }
    }

    records.unshift({
      id: makeRecordId(),
      visitor: name,
      zone: zone,
      day: day,
      slot: slot,
      status: "booked"
    });
    try {
      saveRecords(records);
    } catch (e) {
      message.textContent = "无法写入本地记录，请检查浏览器权限。";
      return false;
    }

    message.textContent = "已在本机保存预约：" + day + " " + slot + "（" + zone + "）。";
    visitorInput.value = "";
    slotSelect.value = "";
    updateVisitBar();
    renderRecords();
    return false;
  };

  renderRecords();
  updateVisitBar();
}

// 3. 趣味科技倾向测试页逻辑
function initQuiz() {
  const form = document.getElementById("quiz-form");
  const resetBtn = document.getElementById("quiz-reset");
  const resultBox = document.getElementById("quiz-result");
  const barSummary = document.getElementById("quiz-live-summary");
  function updateQuizBar() {
    if (!barSummary) return;
    let answered = 0;
    let missing = [];
    for (let i = 0; i < 5; i++) {
      let options = document.getElementsByName("q" + i);
      let found = false;
      for (let j = 0; j < options.length; j++) {
        if (options[j].checked) found = true;
      }
      if (found) answered++;
      else missing.push(i + 1);
    }
    if (answered === 5) barSummary.textContent = "已完成 5 / 5 题，可点击右侧查看推荐路线";
    else barSummary.textContent = "已完成 " + answered + " / 5 题，还差第 " + missing.join("、") + " 题";
  }
  form.onchange = updateQuizBar;

  let types = ["ai", "space", "robot", "all"];
  let titles = [
    "推荐先逛：人工智能（芯片与脑机接口）",
    "推荐先逛：航空航天",
    "推荐先逛：人工智能（机器人方向）",
    "推荐先逛：全馆综合路线"
  ];
  let descs = [
    "你更关心计算硬件与脑电信号，人工智能展区的芯片和脑机接口图片值得看看。",
    "你对 SpaceX 可回收火箭和神舟二十四号任务更感兴趣，可以先看航空航天展品。",
    "你喜欢看机械结构与步态控制，点进人工智能展区就能看到宇树 G1 和 Tesla Optimus。",
    "你习惯把技术放在完整生活场景里对比，从头到尾按展品清单走一遍最舒服。"
  ];
  let linkTexts = [
    "看 NVIDIA 图形芯片",
    "看火箭回收",
    "看宇树 G1",
    "查看全部展品"
  ];
  let linkHrefs = [
    "exhibits.html?cat=人工智能#nvidia-chip",
    "exhibits.html?cat=航空航天#rocket-exhibit",
    "exhibits.html?cat=人工智能#unitree-g1",
    "exhibits.html"
  ];

  form.onsubmit = function () {
    let scores = [0, 0, 0, 0];
    for (let i = 0; i < 5; i++) {
      let options = document.getElementsByName("q" + i);
      let selected = "";
      for (let j = 0; j < options.length; j++) {
        if (options[j].checked) {
          selected = options[j].value;
          break;
        }
      }
      if (selected === "") {
        resultBox.innerHTML = "";
        resultBox.appendChild(makeElement("h3", "还没选完题目"));
        resultBox.appendChild(makeElement("p", "请先完成第 " + (i + 1) + " 题再查看测试结果。"));
        resultBox.style.display = "block";
        return false;
      }
      for (let k = 0; k < types.length; k++) {
        if (selected === types[k]) {
          scores[k]++;
        }
      }
    }

    let best = 0;
    for (let n = 1; n < scores.length; n++) {
      if (scores[n] > scores[best]) {
        best = n;
      }
    }

    resultBox.innerHTML = "";
    resultBox.appendChild(makeElement("h3", titles[best]));
    resultBox.appendChild(makeElement("p", descs[best]));

    let link = makeElement("a", linkTexts[best], "btn btn-dark btn-sm");
    link.href = linkHrefs[best];
    resultBox.appendChild(link);
    resultBox.style.display = "block";
    resultBox.scrollIntoView();
    return false;
  };

  resetBtn.onclick = function () {
    resultBox.innerHTML = "";
    resultBox.style.display = "none";
    setTimeout(updateQuizBar, 0);
  };
  updateQuizBar();
}

// 首页轮播。减少动态效果时只允许手动切换。
function initHomeCarousel(motion, updatePage) {
  const header = document.querySelector(".site-header");
  const slides = document.querySelectorAll(".hero-slide");
  const dots = document.querySelectorAll(".carousel-dot");
  const video = document.getElementById("hero-video");
  let current = 0;
  let timer;

  function showSlide(index) {
    clearTimeout(timer);
    current = (index + slides.length) % slides.length;
    header.classList.toggle("light-hero", slides[current].getAttribute("data-nav") === "dark");
    for (let i = 0; i < slides.length; i++) {
      slides[i].classList.toggle("active", i === current);
      dots[i].classList.toggle("active", i === current);
      dots[i].setAttribute("aria-pressed", i === current);
    }

    video.controls = motion.matches;
    if (current === 0 && !motion.matches && !document.hidden) {
      video.currentTime = 0;
      video.play().catch(function (error) {
        // 浏览器限制自动播放时仍可手动观看。
        if (error.name === "NotAllowedError") video.controls = true;
      });
    } else {
      video.pause();
    }
    if (!motion.matches && !document.hidden) {
      timer = setTimeout(function () {
        showSlide(current + 1);
      }, current === 0 ? 9000 : 5000);
    }
  }

  for (let i = 0; i < dots.length; i++) {
    dots[i].onclick = function () { showSlide(i); };
  }
  document.getElementById("hero-prev").onclick = function () { showSlide(current - 1); };
  document.getElementById("hero-next").onclick = function () { showSlide(current + 1); };
  document.onvisibilitychange = function () {
    if (document.hidden) {
      clearTimeout(timer);
      video.pause();
    } else if (!motion.matches) {
      showSlide(current);
    }
  };
  showSlide(0);
  motion.onchange = function () {
    updatePage();
    showSlide(current);
  };
}

function initHomeEffects() {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const header = document.querySelector(".site-header");
  const carousel = document.querySelector(".hero-carousel");
  const cards = document.querySelectorAll(".home-stack-card");
  const progress = document.getElementById("home-scroll-progress");
  const backTop = document.getElementById("home-back-top");
  const items = document.querySelectorAll("[data-reveal]");
  const pending = [];

  // 只把首屏以外的内容加入渐入队列。没有脚本时正文默认可见。
  for (let i = 0; i < items.length; i++) {
    if (!motion.matches && items[i].getBoundingClientRect().top >= window.innerHeight) {
      items[i].classList.add("reveal-pending");
      pending.push(items[i]);
    }
  }

  function updatePage() {
    const height = window.innerHeight;
    const top = Math.max(0, document.documentElement.scrollTop);
    const distance = document.documentElement.scrollHeight - height;
    const overHero = carousel.getBoundingClientRect().bottom > header.offsetHeight;
    const positions = [];
    const heights = [];
    const stackEnabled = getComputedStyle(cards[0]).position === "sticky";
    if (stackEnabled) {
      for (let i = 0; i < cards.length; i++) {
        positions.push(cards[i].getBoundingClientRect().top);
        heights.push(cards[i].offsetHeight);
      }
    }
    for (let i = pending.length - 1; i >= 0; i--) {
      if (motion.matches || pending[i].getBoundingClientRect().top < height * 0.92) {
        pending[i].classList.remove("reveal-pending");
        pending.splice(i, 1);
      }
    }

    header.classList.toggle("over-hero", overHero);
    backTop.classList.toggle("show", top > 600);
    const ratio = distance > 0 ? Math.min(1, top / distance) : 0;
    progress.style.transform = "scaleX(" + ratio + ")";

    // 下一张展板靠近时逐渐缩小当前展板，最多缩小 5.5%。
    for (let i = 0; i < cards.length - 1; i++) {
      if (!stackEnabled) {
        cards[i].style.transform = "";
        continue;
      }
      const gap = positions[i + 1] - positions[i];
      const amount = Math.max(0, Math.min(1, 1 - gap / heights[i]));
      cards[i].style.transform = "scale(" + (1 - amount * 0.055) + ")";
    }
  }

  // 外层跟随鼠标，内层图片独立缩放。
  if (window.matchMedia("(hover: hover)").matches) {
    carousel.onmousemove = function (event) {
      if (motion.matches) return;
      const rect = carousel.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
      const y = ((event.clientY - rect.top) / rect.height - 0.5) * 9;
      carousel.querySelector(".active .hero-media").style.transform = "translate(" + x + "px," + y + "px)";
    };
    carousel.onmouseleave = function () {
      const media = carousel.querySelectorAll(".hero-media");
      for (let i = 0; i < media.length; i++) media[i].style.transform = "";
    };
  }

  // 每排复制一组，平移一半宽度后恰好回到起点。
  const tracks = document.querySelectorAll(".home-marquee-track");
  for (let i = 0; i < tracks.length; i++) {
    const copy = tracks[i].firstElementChild.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    tracks[i].appendChild(copy);
  }
  const voices = document.querySelector(".home-voices");
  voices.classList.add("loop-ready");
  const pause = document.getElementById("pause-voices");
  pause.onclick = function () {
    const paused = voices.classList.toggle("paused");
    pause.textContent = paused ? "继续滚动" : "暂停滚动";
  };
  backTop.onclick = function () {
    window.scrollTo({ top: 0, behavior: motion.matches ? "auto" : "smooth" });
  };
  window.onscroll = updatePage;
  window.onresize = updatePage;
  updatePage();
  initHomeCarousel(motion, updatePage);
}

// 4. 电脑端展示图片和快捷链接，手机端保留折叠菜单。
function initNavigation() {
  const header = document.querySelector(".site-header");
  const toggle = document.getElementById("menu-toggle");
  const nav = document.getElementById("site-nav");
  const buttons = nav.querySelectorAll(".nav-parent");
  const desktop = window.matchMedia("(min-width: 769px)");
  const mouse = window.matchMedia("(hover: hover)");
  let hoverTimer;
  const previews = {
    "exhibits-panel": [
      ["NVIDIA 图形芯片", "nvidia-rtx-3090-chip.jpg", "exhibits.html?cat=人工智能#nvidia-chip"],
      ["Tesla Optimus", "tesla-optimus.jpg", "exhibits.html?cat=人工智能#tesla-optimus"],
      ["火箭回收", "rocket.jpg", "exhibits.html?cat=航空航天#rocket-exhibit"]
    ],
    "services-panel": [
      ["智能辅助驾驶专题", "tesla-fsd.jpg", "zone-ai.html#driving"],
      ["人形机器人对比", "unitree-g1.jpg", "zone-ai.html#robot-compare"],
      ["观看火箭升空", "spacex-crs34-hero.jpg", "index.html#rocket-video"]
    ]
  };

  // 首次展开时才加载对应的三张图片。
  function addPreviews(panel) {
    const inner = panel.querySelector(".nav-panel-inner");
    if (inner.querySelector(".nav-previews")) return;
    const items = previews[panel.id];
    const row = makeElement("div", "", "nav-previews");
    for (let i = 0; i < items.length; i++) {
      const link = document.createElement("a");
      link.href = items[i][2];
      const frame = document.createElement("span");
      const image = document.createElement("img");
      image.src = "images/" + items[i][1];
      image.alt = "";
      frame.appendChild(image);
      link.appendChild(frame);
      link.appendChild(document.createTextNode(items[i][0]));
      row.appendChild(link);
    }
    inner.insertBefore(row, inner.firstChild);
  }

  function showPanel(button) {
    clearTimeout(hoverTimer);
    for (let i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-expanded", buttons[i] === button);
    }
    header.classList.toggle("panel-open", desktop.matches && button !== null);
    if (desktop.matches && button) addPreviews(button.nextElementSibling);
  }

  function setMenu(open) {
    showPanel(null);
    nav.classList.toggle("open", open);
    toggle.textContent = open ? "收起" : "菜单";
    toggle.setAttribute("aria-expanded", open);
  }

  toggle.onclick = function () {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  };

  // 斜向移动到图片时会短暂经过其他栏目，停留后才切换。
  const entries = header.querySelectorAll(".site-logo, .site-nav > ul > li > a, .nav-parent");
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const isButton = entry.classList.contains("nav-parent");
    entry.onmouseenter = function () {
      if (!desktop.matches || !mouse.matches) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () {
        showPanel(isButton ? entry : null);
      }, 120);
    };
    entry.onmouseleave = function () { clearTimeout(hoverTimer); };
    if (isButton) {
      entry.onclick = function () {
        const open = entry.getAttribute("aria-expanded") === "true";
        const canCollapse = !desktop.matches || !mouse.matches || !entry.matches(":hover");
        showPanel(open && canCollapse ? null : entry);
      };
    }
  }

  header.onmouseleave = function () {
    if (desktop.matches) showPanel(null);
  };
  header.onfocusout = function (event) {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  };
  document.onclick = function (event) {
    if (!header.contains(event.target) || event.target.closest(".nav-panel a")) setMenu(false);
  };
  document.onkeydown = function (event) {
    if (event.key !== "Escape") return;
    const active = nav.querySelector('.nav-parent[aria-expanded="true"]');
    if (active) {
      showPanel(null);
      active.focus();
    } else if (nav.classList.contains("open")) {
      setMenu(false);
      toggle.focus();
    }
  };
  desktop.onchange = function () { setMenu(false); };
}

// 5. 匿名留言只在当前页面显示。
function initFeedback() {
  const form = document.getElementById("feedback-form");
  const contentInput = form.elements["content"];
  const message = document.getElementById("feedback-message");
  let list = document.getElementById("feedback-list");
  let records = [
    { content: "火箭升空的画面很短，但再看双助推器落地的照片，能发现着陆腿已经展开。", example: true },
    { content: "宇树 G1 的腿部关节让我停下来看了很久，和 Optimus 放在一起挺有意思。", example: true }
  ];
  function renderFeedback() {
    list.innerHTML = "";
    for (let i = 0; i < records.length; i++) {
      let box = makeElement("article", "", "feedback-item");
      box.appendChild(makeElement("p", records[i].content));
      box.appendChild(makeElement("small", records[i].example ? "匿名观众 · 示例留言" : "匿名观众"));
      list.appendChild(box);
    }
  }
  form.onsubmit = function () {
    let content = contentInput.value.trim();
    if (!content) { message.textContent = "请填写留言内容。"; return false; }
    records.unshift({ content: content, example: false });
    contentInput.value = "";
    message.textContent = "匿名留言已显示在下方。";
    renderFeedback();
    return false;
  };
  renderFeedback();
}

// 6. 机器人型号对比。
function initRobotCompare() {
  const buttons = document.querySelectorAll(".option-card[data-robot]");
  const img = document.getElementById("robot-img");
  const title = document.getElementById("robot-title");
  if (!img || !title) return;
  let values = {
    g1: ["宇树 G1 人形机器人", "images/unitree-g1.jpg", "宇树 G1 人形机器人", "127–132 cm", "35 kg", "23–43 个", "图片展示 G1 的人形外观和双足结构，身形紧凑且支持折叠收纳，可重点观察腿部关节与协调平衡。"],
    optimus: ["Tesla Optimus（Gen 2）", "images/tesla-optimus.jpg", "Tesla Optimus 人形机器人", "173 cm", "57 kg", "28 个", "从人形结构与手部触觉操作认识 Tesla Bot，了解它面向日常任务的设计方向。"]
  };
  function bindButton(button) {
    button.onclick = function () {
      let key = button.getAttribute("data-robot");
      let item = values[key];
      if (!item) return;
      for (let i = 0; i < buttons.length; i++) buttons[i].classList.remove("active");
      button.classList.add("active");
      img.src = item[1];
      img.alt = item[2];
      if (key === "g1") img.classList.add("robot-product-photo");
      else img.classList.remove("robot-product-photo");
      title.textContent = item[0];
      document.getElementById("robot-stat-1-val").textContent = item[3];
      document.getElementById("robot-stat-2-val").textContent = item[4];
      document.getElementById("robot-stat-3-val").textContent = item[5];
      document.getElementById("robot-stat-3-label").textContent = key === "g1" ? "关节自由度" : "躯干关节自由度";
      document.getElementById("robot-desc").textContent = item[6];
    };
  }
  for (let i = 0; i < buttons.length; i++) bindButton(buttons[i]);
}

// 7. 点击图片标签查看部位说明。
function initHotspots() {
  const pins = document.querySelectorAll(".hotspot-pin");
  let notes = {
    chip: {
      core: ["核心芯片（GA102-300-A1）", "照片中央金属盖下方是显卡的图形处理核心，表面印有 NVIDIA 字样与 GA102-300-A1 型号标识。"],
      substrate: ["绿色多层封装基板", "核心周围青绿色的方形基板连接芯片与电路板。"],
      caps: ["外围贴片电容阵列", "绕着核心一圈密排的微型贴片电容负责稳压滤波。"]
    },
    rocket: {
      booster: ["双助推器同步着陆", "左侧助推器已接近地面，右侧助推器还在下降，可以对比两枚火箭的高度。"],
      legs: ["4 根可展开着陆腿", "每枚助推器底部装有 4 根着陆腿，在落地前展开。"],
      plume: ["着陆反推减速喷焰", "助推器靠发动机重新点火反推减速，平稳降落在着陆坪上。"]
    }
  };
  function bindPin(pin) {
    pin.onclick = function () {
      let group = pin.getAttribute("data-group");
      let spot = pin.getAttribute("data-spot");
      if (!notes[group] || !notes[group][spot]) return;
      for (let i = 0; i < pins.length; i++) {
        if (pins[i].getAttribute("data-group") === group) pins[i].classList.remove("active");
      }
      pin.classList.add("active");
      document.getElementById(group + "-spot-title").textContent = notes[group][spot][0];
      document.getElementById(group + "-spot-desc").textContent = notes[group][spot][1];
    };
  }
  for (let i = 0; i < pins.length; i++) bindPin(pins[i]);
}

// 页面加载入口
function initPage() {
  initNavigation();
  let pageName = document.body.getAttribute("data-page");
  if (pageName === "index") {
    initHomeEffects();
  } else if (pageName === "exhibits") {
    initExhibits();
  } else if (pageName === "zone-ai") {
    initRobotCompare();
    initHotspots();
  } else if (pageName === "zone-space") {
    initHotspots();
  } else if (pageName === "visit") {
    initVisit();
  } else if (pageName === "quiz") {
    initQuiz();
  } else if (pageName === "feedback") {
    initFeedback();
  }
}

// 所有页面都通过 defer 加载脚本，导航无需等待图片和视频下载完成。
initPage();
