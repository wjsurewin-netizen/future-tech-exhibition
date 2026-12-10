// 未来科技展览交互脚本（课堂写法：let / const / function / for 循环）

// 通用：获取今天日期 YYYY-MM-DD
function pad2(n) {
  if (n < 10) return "0" + n;
  return String(n);
}

function today() {
  const now = new Date();
  return now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
}

// 通用：增删 className（保留原有按钮样式类）
function addClass(el, cls) {
  let current = el.className ? el.className.split(" ") : [];
  for (let i = 0; i < current.length; i++) {
    if (current[i] === cls) return;
  }
  current.push(cls);
  el.className = current.join(" ");
}

function removeClass(el, cls) {
  let current = el.className ? el.className.split(" ") : [];
  let kept = [];
  for (let i = 0; i < current.length; i++) {
    if (current[i] !== "" && current[i] !== cls) {
      kept.push(current[i]);
    }
  }
  el.className = kept.join(" ");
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

// 通用：读取 URL 查询参数（不使用 URLSearchParams）
function getQueryParam(key) {
  let search = window.location.search;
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
      keyword = searchInput.value.replace(/^\s+|\s+$/g, "").toLowerCase();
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
          addClass(row, "reverse");
        } else {
          removeClass(row, "reverse");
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
      removeClass(filterBtns[i], "active");
    }
    addClass(targetBtn, "active");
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
    searchInput.onkeyup = applyExhibitFilter;
    searchInput.onchange = applyExhibitFilter;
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

  // 支持从首页 ?cat=xxx 直接定位到对应展区
  let queryCat = getQueryParam("cat");
  if (queryCat) {
    for (let k = 0; k < filterBtns.length; k++) {
      if (filterBtns[k].getAttribute("data-filter") === queryCat) {
        setActiveFilter(filterBtns[k]);
        break;
      }
    }
  }
  let hash = window.location.hash.substring(1);
  let target = hash ? document.getElementById(decodeURIComponent(hash)) : null;
  if (target && hasValue(["nvidia-chip", "rocket-exhibit", "unitree-g1"], hash)) {
    searchInput.value = "";
    for (let m = 0; m < filterBtns.length; m++) {
      if (filterBtns[m].getAttribute("data-filter") === target.getAttribute("data-category")) {
        setActiveFilter(filterBtns[m]);
        break;
      }
    }
    target.scrollIntoView();
  }
}

// 2. 预约参观页逻辑（localStorage 仅在本页读写，含 2 条预置记录）
function initVisit() {
  let storageKey = "future.exhibit.visits.v2";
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
  const barSubmit = document.getElementById("visit-bar-submit");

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
    let name = visitorInput.value.replace(/^\s+|\s+$/g, "") || "待填姓名";
    barSummary.textContent = name + " · " + zoneSelect.value + " · " + dayInput.value + " · " + (slotSelect.value || "尚未选择时段");
  }
  visitorInput.oninput = updateVisitBar;
  zoneSelect.onchange = updateVisitBar;
  dayInput.onchange = updateVisitBar;
  slotSelect.onchange = updateVisitBar;
  if (barSubmit) barSubmit.onclick = function () { form.querySelector('button[type="submit"]').click(); };

  // 使用 Date 时间戳拼接编号，保证 file:// 下可直接运行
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
    let name = visitorInput.value.replace(/^\s+|\s+$/g, "");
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
  const barSubmit = document.getElementById("quiz-bar-submit");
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
  if (barSubmit) barSubmit.onclick = function () { form.querySelector('button[type="submit"]').click(); };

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

// 0. 首页顶部三屏轮播：第 1 屏视频，停留后自动切到第 2、3 屏图片并循环
function initHomeCarousel() {
  const header = document.querySelector(".site-header");
  const slides = document.querySelectorAll(".hero-slide");
  const dots = document.querySelectorAll(".carousel-dot");
  const prevBtn = document.getElementById("hero-prev");
  const nextBtn = document.getElementById("hero-next");
  const video = document.getElementById("hero-video");
  if (!slides || slides.length === 0) return;

  let current = 0;
  let timer = null;

  function scheduleNext() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    // 视频屏用 9 秒展示升空和回落，后两张图片各停留 5 秒。
    let delay = current === 0 ? 9000 : 5000;
    timer = setTimeout(function () {
      showSlide(current + 1);
    }, delay);
  }

  function showSlide(index) {
    let next = index;
    if (next >= slides.length) next = 0;
    if (next < 0) next = slides.length - 1;
    current = next;

    if (slides[current].getAttribute("data-nav") === "dark") {
      addClass(header, "light-hero");
    } else {
      removeClass(header, "light-hero");
    }

    for (let i = 0; i < slides.length; i++) {
      if (i === current) {
        addClass(slides[i], "active");
      } else {
        removeClass(slides[i], "active");
      }
    }

    for (let j = 0; j < dots.length; j++) {
      if (j === current) {
        addClass(dots[j], "active");
      } else {
        removeClass(dots[j], "active");
      }
    }

    if (video) {
      if (current === 0) {
        try {
          video.currentTime = 0;
          video.play();
        } catch (e) {}
      } else {
        try {
          video.pause();
        } catch (e) {}
      }
    }

    scheduleNext();
  }

  function bindDot(btn, index) {
    btn.onclick = function () {
      showSlide(index);
    };
  }

  for (let k = 0; k < dots.length; k++) {
    bindDot(dots[k], k);
  }

  if (prevBtn) {
    prevBtn.onclick = function () {
      showSlide(current - 1);
    };
  }

  if (nextBtn) {
    nextBtn.onclick = function () {
      showSlide(current + 1);
    };
  }

  scheduleNext();
}

// 首页滚动时，更新固定导航的底色，并显示进入视野的卡片。
function initHomeScroll() {
  const header = document.querySelector(".site-header");
  const carousel = document.querySelector(".hero-carousel");
  const cards = document.querySelectorAll(".home-card");

  function updateOnScroll() {
    if (carousel.getBoundingClientRect().bottom > header.offsetHeight) {
      addClass(header, "over-hero");
    } else {
      removeClass(header, "over-hero");
    }

    for (let i = 0; i < cards.length; i++) {
      if (cards[i].getBoundingClientRect().top < window.innerHeight * 0.8) {
        removeClass(cards[i], "card-pending");
      }
    }
  }

  for (let i = 0; i < cards.length; i++) {
    if (cards[i].getBoundingClientRect().top >= window.innerHeight * 0.8) {
      addClass(cards[i], "card-pending");
    }
  }

  window.onscroll = updateOnScroll;
  window.onresize = updateOnScroll;
  updateOnScroll();
}

// 4. 移动端导航：点击菜单，再点击栏目展开子项。
function initMobileNav() {
  const toggle = document.getElementById("menu-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;
  const links = nav.querySelectorAll(".nav-parent");
  function closeSubmenus() {
    for (let i = 0; i < links.length; i++) {
      removeClass(links[i].parentNode, "submenu-open");
      links[i].setAttribute("aria-expanded", "false");
    }
  }
  toggle.onclick = function () {
    let open = toggle.getAttribute("aria-expanded") !== "true";
    if (open) addClass(nav, "open");
    else { removeClass(nav, "open"); closeSubmenus(); }
    toggle.textContent = open ? "收起" : "菜单";
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  };
  function bindParent(link) {
    link.onclick = function () {
      let opening = link.getAttribute("aria-expanded") !== "true";
      closeSubmenus();
      if (opening) addClass(link.parentNode, "submenu-open");
      link.setAttribute("aria-expanded", opening ? "true" : "false");
    };
  }
  for (let i = 0; i < links.length; i++) bindParent(links[i]);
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
    let content = contentInput.value.replace(/^\s+|\s+$/g, "");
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
      for (let i = 0; i < buttons.length; i++) removeClass(buttons[i], "active");
      addClass(button, "active");
      img.src = item[1];
      img.alt = item[2];
      if (key === "g1") addClass(img, "robot-product-photo");
      else removeClass(img, "robot-product-photo");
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
        if (pins[i].getAttribute("data-group") === group) removeClass(pins[i], "active");
      }
      addClass(pin, "active");
      document.getElementById(group + "-spot-title").textContent = notes[group][spot][0];
      document.getElementById(group + "-spot-desc").textContent = notes[group][spot][1];
    };
  }
  for (let i = 0; i < pins.length; i++) bindPin(pins[i]);
}

// 页面加载入口
window.onload = function () {
  initMobileNav();
  let pageName = document.body.getAttribute("data-page");
  if (pageName === "index") {
    initHomeCarousel();
    initHomeScroll();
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
};
