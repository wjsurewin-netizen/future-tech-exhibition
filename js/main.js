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
  const resultCount = document.getElementById("result-count");
  const zoneLinks = document.querySelectorAll("#exhibits-panel a");
  const emptyTip = document.getElementById("no-results");
  const frontierIntro = document.getElementById("frontier-intro");
  const searchTexts = [];
  let activeCategory = "全部";

  // 只收集展品信息和别名，排除按钮、图源和跳转链接。
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const category = row.getAttribute("data-category");
    let text = category + " " + (row.getAttribute("data-keywords") || "");
    if (category === "人工智能") text += " AI";
    const parts = row.querySelectorAll("h2, .exhibit-desc, .exhibit-detail li, .exhibit-detail p:not(.detail-link)");
    for (let j = 0; j < parts.length; j++) {
      text += " " + parts[j].textContent;
    }
    searchTexts.push(text.toLowerCase());
  }

  function applyExhibitFilter() {
    let keyword = "";
    if (searchInput && searchInput.value) {
      keyword = searchInput.value.trim().toLowerCase();
    }

    let visibleCount = 0;
    for (let i = 0; i < rows.length; i++) {
      let row = rows[i];
      let cat = row.getAttribute("data-category");
      let matchCat = activeCategory === "全部" || cat === activeCategory;
      let matchText = keyword === "" || searchTexts[i].indexOf(keyword) !== -1;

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

    frontierIntro.hidden = activeCategory !== "前沿科技";
    resultCount.textContent = "共找到 " + visibleCount + " 件展品";
    emptyTip.style.display = visibleCount === 0 ? "block" : "none";
  }

  function setActiveFilter(targetBtn) {
    for (let i = 0; i < filterBtns.length; i++) {
      const selected = filterBtns[i] === targetBtn;
      filterBtns[i].classList.toggle("active", selected);
      filterBtns[i].setAttribute("aria-pressed", selected);
    }
    activeCategory = targetBtn.getAttribute("data-filter") || "全部";
    const menuTitle = activeCategory === "全部" ? "全部展品" : activeCategory;
    for (let i = 0; i < zoneLinks.length; i++) {
      zoneLinks[i].classList.toggle("active", zoneLinks[i].textContent === menuTitle);
    }
    applyExhibitFilter();
  }

  // 用书签保留手选分类，返回时可以恢复，切换分类也不会堆积历史记录。
  for (let i = 0; i < filterBtns.length; i++) {
    filterBtns[i].onclick = function () {
      // 只在手动换区时清空关键词，从专题返回时仍保留搜索。
      if (activeCategory !== filterBtns[i].getAttribute("data-filter")) searchInput.value = "";
      setActiveFilter(filterBtns[i]);
      window.location.replace("#filter-" + i);
    };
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
        btn.setAttribute("aria-expanded", "false");
      } else {
        detailBox.style.display = "block";
        btn.textContent = "收起详情";
        btn.setAttribute("aria-expanded", "true");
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

  function selectCategory(category) {
    for (let i = 0; i < filterBtns.length; i++) {
      if (filterBtns[i].getAttribute("data-filter") === category) {
        setActiveFilter(filterBtns[i]);
        return;
      }
    }
    setActiveFilter(filterBtns[0]);
  }

  // 先按网址选择展区。只有目标被分类隐藏时，才退回全部展品。
  function showTarget(id) {
    searchInput.value = "";
    selectCategory(getQueryParam("cat") || activeCategory);
    const target = document.getElementById(id);
    if (!target) return;
    const row = target.closest(".exhibit-row");
    if (!row) return;
    if (row.style.display === "none") setActiveFilter(filterBtns[0]);
    if (target.classList.contains("exhibit-detail")) {
      const button = row.querySelector(".detail-btn");
      if (button.getAttribute("aria-expanded") === "false") button.click();
    }
    row.scrollIntoView();
  }

  function showFromUrl() {
    const id = window.location.hash.substring(1);
    if (id.indexOf("filter-") === 0) {
      const index = Number(id.substring(7));
      setActiveFilter(filterBtns[index] || filterBtns[0]);
    } else if (id) {
      showTarget(id);
    } else {
      selectCategory(getQueryParam("cat") || "全部");
    }
  }

  showFromUrl();
  window.onhashchange = showFromUrl;
  // 浏览器返回时可能先显示页面，再恢复搜索框，等恢复完成后再筛选。
  window.onpageshow = function () {
    setTimeout(applyExhibitFilter, 0);
  };
  function repeatTarget(event) {
    const link = event.target.closest("a");
    if (link && link.hash && link.hash === window.location.hash) {
      showTarget(link.hash.substring(1));
    }
  }
  document.getElementById("exhibits-panel").onclick = repeatTarget;
  frontierIntro.onclick = repeatTarget;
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
  const countFrontier = document.getElementById("count-frontier");
  const countTotal = document.getElementById("count-total");
  const examples = document.getElementById("visit-examples");
  const countAll = document.getElementById("count-all");
  const barSummary = document.getElementById("visit-live-summary");

  const allowedZones = ["全馆通览", "人工智能", "航空航天", "前沿科技"];
  const allowedSlots = ["上午 09:30-11:30", "下午 14:00-16:30"];
  const slotHint = document.getElementById("slot-hint");

  // 只比较本地日期和时间，上午、下午分别在 11:30 和 16:30 结束。
  function hasEnded(day, slot) {
    const currentDay = today();
    if (day !== currentDay) return day < currentDay;
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    if (slot === allowedSlots[0]) return minutes >= 11 * 60 + 30;
    return minutes >= 16 * 60 + 30;
  }

  dayInput.value = today();
  let sourceZone = getQueryParam("zone");
  if (hasValue(allowedZones, sourceZone)) zoneSelect.value = sourceZone;

  function updateVisitBar() {
    if (!barSummary) return;
    const name = visitorInput.value.trim() || "待填姓名";
    barSummary.textContent = dayInput.value + " · " + (slotSelect.value || "尚未选择时段") + " · " + zoneSelect.value + " · " + name;
  }

  function updateSlots() {
    dayInput.min = today();
    const day = dayInput.value;
    let available = 0;
    for (let i = 1; i < slotSelect.options.length; i++) {
      const option = slotSelect.options[i];
      option.disabled = !day || hasEnded(day, option.value);
      if (option.disabled && option.selected) slotSelect.value = "";
      if (!option.disabled) available++;
    }
    if (!day) slotHint.textContent = "请先选择参观日期。";
    else if (available === 0) slotHint.textContent = "当天时段均已结束，请选择其他日期。";
    else if (available === 1) slotHint.textContent = "上午场已结束，今天还可以预约下午场。";
    else slotHint.textContent = "";
    updateVisitBar();
  }
  visitorInput.oninput = updateVisitBar;
  zoneSelect.onchange = updateVisitBar;
  dayInput.onchange = updateSlots;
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

  function isExampleRecord(id) {
    return id === "V_DEMO_1" || id === "V_DEMO_2";
  }

  function cancelRecord(id) {
    if (isExampleRecord(id)) return;
    const records = loadRecords();
    for (let i = 0; i < records.length; i++) {
      if (records[i].id === id) {
        records.splice(i, 1);
        try {
          saveRecords(records);
        } catch (e) {
          message.textContent = "无法保存更改，请检查浏览器设置。";
          return;
        }
        message.textContent = "已取消预约并删除本机记录。";
        renderRecords();
        return;
      }
    }
    message.textContent = "这条预约已不存在。";
    renderRecords();
  }

  function bindCancelButton(btn, recordId) {
    btn.onclick = function () {
      cancelRecord(recordId);
    };
  }

  function renderRecords() {
    listBox.innerHTML = "";
    examples.innerHTML = "";
    const records = loadRecords();
    let ai = 0;
    let space = 0;
    let frontier = 0;
    let all = 0;

    for (let i = 0; i < records.length; i++) {
      const item = records[i];
      // 旧版本保留了已取消的记录，不再列出或计数。
      if (item.status !== "booked") continue;
      const row = makeElement("article", "", "record-item");
      const info = makeElement("div", "", "record-info");
      info.appendChild(makeElement("h3", item.zone));
      info.appendChild(makeElement("p", item.visitor + " · " + item.day + " · " + item.slot));
      row.appendChild(info);

      const side = makeElement("div", "", "record-side");
      row.appendChild(side);
      const ended = hasEnded(item.day, item.slot);
      if (isExampleRecord(item.id)) {
        side.appendChild(makeElement("span", ended ? "示例记录 · 已结束" : "示例记录", "record-status"));
        examples.appendChild(row);
        continue;
      }

      listBox.appendChild(row);
      if (ended) {
        side.appendChild(makeElement("span", "已结束", "record-status"));
        continue;
      }

      if (item.zone === "人工智能") ai++;
      if (item.zone === "航空航天") space++;
      if (item.zone === "前沿科技") frontier++;
      if (item.zone === "全馆通览") all++;
      side.appendChild(makeElement("span", "已预约", "record-status"));
      const btn = makeElement("button", "取消预约", "btn btn-light btn-sm");
      btn.type = "button";
      bindCancelButton(btn, item.id);
      side.appendChild(btn);
    }

    const total = ai + space + frontier + all;
    countAi.textContent = ai + " 笔";
    countSpace.textContent = space + " 笔";
    countFrontier.textContent = frontier + " 笔";
    countAll.textContent = all + " 笔";
    countTotal.textContent = "有效预约共 " + total + " 笔（不含示例和已结束的场次）";
    examples.parentNode.hidden = examples.children.length === 0;
    if (listBox.children.length === 0) {
      listBox.appendChild(makeElement("p", "还没有参观预约记录，可以在上方提交一条。", "record-empty"));
    }
  }

  // 从页面底部提交时，也能看到提示并回到需要修改的输入框。
  function showVisitError(field, text) {
    message.textContent = text;
    barSummary.textContent = text;
    field.focus();
  }

  form.onsubmit = function () {
    let name = visitorInput.value.trim();
    let zone = zoneSelect.value;
    let day = dayInput.value;
    let slot = slotSelect.value;

    if (name === "") {
      showVisitError(visitorInput, "请填写参观人姓名。");
      return false;
    }
    if (name.length > 20) {
      showVisitError(visitorInput, "参观人姓名请控制在 20 个字符以内。");
      return false;
    }
    if (!hasValue(allowedZones, zone)) {
      showVisitError(zoneSelect, "请选择要参观的展区。");
      return false;
    }
    if (!day || day < today()) {
      showVisitError(dayInput, "请选择今天或以后的参观日期。");
      return false;
    }
    if (!hasValue(allowedSlots, slot)) {
      showVisitError(slotSelect, "请选择可预约的时段。");
      return false;
    }
    // 用户可能在选好时段后停留较久，提交前再次核对。
    if (hasEnded(day, slot)) {
      updateSlots();
      renderRecords();
      showVisitError(slotSelect, "这个时段已结束，请重新选择。");
      return false;
    }

    let records = loadRecords();
    for (let i = 0; i < records.length; i++) {
      let item = records[i];
      if (item.visitor === name && item.zone === zone && item.day === day && item.slot === slot && item.status === "booked") {
        if (isExampleRecord(item.id)) continue;
        showVisitError(slotSelect, "你已经预约过这个展区的同一时段了。");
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

  // 页面一直开着时，也在场次结束和跨日时更新。
  let visitTimer;
  function refreshVisit() {
    clearTimeout(visitTimer);
    updateSlots();
    renderRecords();
    const now = new Date();
    const next = new Date();
    if (!hasEnded(today(), allowedSlots[0])) next.setHours(11, 30, 0, 0);
    else if (!hasEnded(today(), allowedSlots[1])) next.setHours(16, 30, 0, 0);
    else next.setHours(24, 0, 0, 0);
    visitTimer = setTimeout(refreshVisit, next.getTime() - now.getTime());
  }
  window.onpageshow = refreshVisit;
  refreshVisit();
}

// 3. 趣味科技倾向测试页逻辑
function initQuiz() {
  const form = document.getElementById("quiz-form");
  const items = form.querySelectorAll(".quiz-item");
  const radios = form.querySelectorAll(".quiz-option input");
  const resultBox = document.getElementById("quiz-result");
  const barSummary = document.getElementById("quiz-live-summary");
  const types = ["ai", "space", "frontier", "all"];
  const titles = ["人工智能", "航空航天", "前沿科技", "全馆综合"];
  const descs = [
    "先对照车窗外的道路和车载屏幕，再对比两款人形机器人的关节，最后点击芯片上的三个标记。",
    "先看火箭着陆时的反推喷焰，再从轨道上观察地球，最后看看无人机如何保持画面稳定。",
    "从固态电池里的离子出发，走近量子计算和城市交通模型，最后看看手腕上的柔性电子。",
    "从图形芯片出发，接着观察火箭回收，再去前沿科技展区看看固态电池。"
  ];
  const links = ["zone-ai.html", "zone-space.html", "exhibits.html?cat=前沿科技", "exhibits.html"];

  // 返回这一题选中的方向，空字符串表示还没作答。
  function getAnswer(index) {
    const options = document.getElementsByName("q" + index);
    for (let i = 0; i < options.length; i++) {
      if (options[i].checked) return options[i].value;
    }
    return "";
  }

  function updateQuizBar() {
    resultBox.style.display = "none";
    resultBox.innerHTML = "";
    // 单选框的父元素是整行选项，改选和重置时一起更新。
    for (let i = 0; i < radios.length; i++) {
      radios[i].parentNode.classList.toggle("selected", radios[i].checked);
    }
    let answered = 0;
    let missing = [];
    for (let i = 0; i < items.length; i++) {
      items[i].classList.remove("missing");
      if (getAnswer(i)) answered++;
      else missing.push(i + 1);
    }
    const progress = "已完成 " + answered + " / " + items.length + " 题";
    if (missing.length === 0) barSummary.textContent = progress + "，可查看推荐路线";
    else barSummary.textContent = progress + "，还差第 " + missing.join("、") + " 题";
  }

  form.onchange = updateQuizBar;
  form.onreset = function () {
    // 等浏览器清除单选框后再统计。
    setTimeout(updateQuizBar, 0);
  };

  form.onsubmit = function () {
    const scores = [0, 0, 0, 0];
    for (let i = 0; i < items.length; i++) {
      const selected = getAnswer(i);
      if (selected === "") {
        barSummary.textContent = "请先完成第 " + (i + 1) + " 题，再查看结果";
        items[i].classList.add("missing");
        items[i].querySelector("input").focus();
        items[i].scrollIntoView();
        return false;
      }
      for (let j = 0; j < types.length; j++) {
        if (selected === types[j]) scores[j]++;
      }
    }

    // 遇到更高的分数时重新判断，只有最高分并列才推荐全馆。
    let best = 0;
    let tied = false;
    for (let i = 1; i < scores.length; i++) {
      if (scores[i] > scores[best]) {
        best = i;
        tied = false;
      } else if (scores[i] === scores[best]) {
        tied = true;
      }
    }
    if (tied) best = 3;

    resultBox.innerHTML = "";
    resultBox.appendChild(makeElement("h3", "推荐路线：" + titles[best]));
    let reason = "";
    if (tied) reason = "两个方向并列第一，推荐你把三个展区都逛一遍。";
    resultBox.appendChild(makeElement("p", reason + descs[best]));
    const link = makeElement("a", best === 3 ? "查看全部展品" : "进入" + titles[best] + "展区", "btn btn-dark btn-sm");
    link.href = links[best];
    resultBox.appendChild(link);
    const bookZone = best === 3 ? "全馆通览" : titles[best];
    const bookLink = makeElement("a", "去预约该展区", "btn btn-light btn-sm");
    bookLink.href = "visit.html?zone=" + bookZone;
    resultBox.appendChild(bookLink);
    resultBox.style.display = "block";
    barSummary.textContent = "推荐路线：" + titles[best];
    resultBox.scrollIntoView();
    return false;
  };

  updateQuizBar();
  window.onpageshow = function (event) {
    if (!event.persisted) setTimeout(updateQuizBar, 0);
  };
}

// 首页轮播。减少动态效果时只允许手动切换。
function initHomeCarousel(motion, updatePage) {
  const header = document.querySelector(".site-header");
  const slides = document.querySelectorAll(".hero-slide");
  const dots = document.querySelectorAll(".carousel-dot");
  const video = document.getElementById("hero-video");
  let current = 0;
  let timer;

  function showSlide(index, playRequested) {
    clearTimeout(timer);
    current = (index + slides.length) % slides.length;
    header.classList.toggle("light-hero", slides[current].getAttribute("data-nav") === "dark");
    for (let i = 0; i < slides.length; i++) {
      slides[i].classList.toggle("active", i === current);
      dots[i].classList.toggle("active", i === current);
      dots[i].setAttribute("aria-pressed", i === current);
    }

    video.controls = motion.matches;
    if (current === 0 && (playRequested || !motion.matches) && !document.hidden) {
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
  showSlide(0, window.location.hash === "#rocket-video");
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
    const overHero = carousel.getBoundingClientRect().bottom > header.getBoundingClientRect().bottom;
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
  window.onscroll = updatePage;
  window.onresize = updatePage;
  updatePage();
  initHomeCarousel(motion, updatePage);
}

// 返回顶部与首页的滚动效果共用窗口，各自更新。
function initBackTop() {
  const button = document.querySelector(".back-top");
  function updateBackTop() {
    button.classList.toggle("show", window.scrollY > 400);
  }
  button.onclick = function () {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };
  window.addEventListener("scroll", updateBackTop);
  updateBackTop();
}

// 4. 电脑端下拉菜单与手机端抽屉导航。
function initNavigation() {
  const header = document.querySelector(".site-header");
  const toggle = document.getElementById("menu-toggle");
  const nav = document.getElementById("site-nav");
  const buttons = nav.querySelectorAll(".nav-parent");
  const desktop = window.matchMedia("(min-width: 769px)");
  const mouse = window.matchMedia("(hover: hover)");
  let hoverTimer;

  function showPanel(button) {
    clearTimeout(hoverTimer);
    for (let i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-expanded", buttons[i] === button);
    }
    header.classList.toggle("panel-open", desktop.matches && button !== null);
  }

  function setMenu(open) {
    showPanel(null);
    nav.classList.toggle("open", open);
    header.classList.toggle("menu-open", open && !desktop.matches);
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
    document.body.style.overflow = open && !desktop.matches ? "hidden" : "";
  }

  toggle.onclick = function () {
    setMenu(toggle.getAttribute("aria-expanded") !== "true");
  };

  // 鼠标移向下拉面板时可能经过相邻菜单项，短暂停留后再切换。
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
    if (!header.contains(event.target) || event.target.closest(".site-nav a")) setMenu(false);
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
    { content: "宇树 G1 的腿部关节让我停下来看了很久，和 Optimus 放在一起挺有意思。", example: true },
    { content: "原来量子比特单次测量只得到 0 或 1，难怪展板一直强调要重复测很多次。", example: true },
    { content: "把辅助驾驶视频停在 12 秒，对照前窗外的车辆和中控屏，一下就看明白了。", example: true },
    { content: "固态电池那条“画两条路线”的提示很直观，终于分清锂离子和电子各走哪里。", example: true }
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
      document.getElementById("g1-note").hidden = key !== "g1";
      document.getElementById("optimus-note").hidden = key !== "optimus";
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

// 8. 展览动态详情页：按网址 ?id= 渲染对应全文。
function initNewsDetail() {
  const articles = [
    {
      id: "new-exhibits",
      date: "2026-12-20",
      dateLabel: "2026 年 12 月 20 日",
      tag: "展馆消息",
      readTime: "阅读约 2 分钟",
      title: "五件展品上新，展品总数增至十二件",
      summary: "从一架悬停的无人机出发，看看飞行、能源与计算怎样走进日常生活。",
      img: "images/drone.jpg",
      alt: "悬停中的四旋翼无人机与机载云台相机",
      caption: "图片来源 · Unsplash · Kevin Chow",
      ctaText: "查看无人机详情 →",
      ctaHref: "exhibits.html?cat=航空航天#low-altitude-drone-detail",
      sections: [
        {
          heading: "先找找无人机的眼睛",
          paragraphs: [
            "想拍清一座桥上的裂缝，风却把无人机吹向一旁。怎样让裂缝一直留在画面中央？看一眼照片，先找机身四角的旋翼，再找挂在下方的相机。",
            "旋翼转速的变化帮助飞机调整姿态，云台则能单独调整镜头朝向。下次再看航拍片时，你可以留意飞机转弯的瞬间，看看地平线有没有跟着倾斜。"
          ]
        },
        {
          heading: "从充电口走到城市路口",
          paragraphs: [
            "新开放的前沿科技展区里，还有四件展品。先从固态电池看起，沿着电路追踪电子，再看看锂离子在电池内部走哪条路。随后到量子计算机前，想想同一次实验为什么要做上许多遍。",
            "最后两站都能在生活中找到对照。把你每天经过的路口放进数字孪生城市模型，猜猜多给十秒绿灯，哪条路会先堵起来。再弯一弯手腕，想想一块贴在皮肤上的传感器怎样跟着弯曲。"
          ]
        },
        {
          heading: "留一道跨展区的问题",
          paragraphs: [
            "无人机要在风里悬停，火箭助推器要在落地前减速。把两张照片放在一起看，试着指出各自用来调整飞行姿态的部件。"
          ]
        }
      ],
      takeaways: [
        "航空航天展区新增一架四旋翼无人机。",
        "前沿科技展区包括固态电池、量子计算、数字孪生城市和柔性电子。",
        "全馆共十二件展品，可以按展区浏览，也可以搜索展品名称。"
      ]
    },
    {
      id: "digital-twin",
      date: "2026-12-19",
      dateLabel: "2026 年 12 月 19 日",
      tag: "展品科普",
      readTime: "阅读约 2 分钟",
      title: "多给十秒绿灯，车就不堵了吗？",
      summary: "眼前的车队变短，下一处路口却可能排起长队。数字孪生城市把道路模型和观测数据连在一起，让规划者先在模型里试错。",
      img: "images/digital-city.jpg",
      alt: "上海夜景中的高架道路、车流与城市天际线",
      caption: "图片来源 · Unsplash · Yiran Ding",
      ctaText: "探索数字孪生城市 →",
      ctaHref: "exhibits.html?cat=前沿科技#digital-city-detail",
      sections: [
        {
          heading: "为什么不能只盯着一个路口？",
          paragraphs: [
            "早高峰时，一条主干道绿灯延长十秒，这个路口等待的车辆确实会更快放行。但如果下游路口没有同步调整，原本分散到达的车流会集中涌向下一处红灯，把拥堵“平移”到几百米之外。",
            "城市交通是一张相互关联的网，改动一个节点的放行时间，往往会在几分钟内影响相邻几条支路和匝道。"
          ]
        },
        {
          heading: "数字孪生怎样把现实“搬进”电脑？",
          paragraphs: [
            "数字孪生并不是只做一张好看的三维夜景图。工程师要先给每段道路、每个路口和监测点编好唯一标识，再把车流量（辆/小时）、平均车速（千米/小时）等观测数据按时间间隔持续更新到模型里。",
            "当虚拟模型与现实路况保持同步后，规划人员就可以在电脑里改变信号灯配时、模拟临时封路，提前对比不同方案下各个路口的排队长度。"
          ]
        },
        {
          heading: "验证才是关键一步",
          paragraphs: [
            "模型跑出结果后，并不会直接替代现场观察。工程师会把试运行后的真实车流数据再代回模型，检查预测误差来自哪里：是因为雨天车速变慢，还是忽略了路口掉头车辆的干扰？",
            "通过“观测—模拟—调整—再观测”的循环，数字孪生才能越来越贴近真实城市的运行节奏。"
          ]
        }
      ],
      takeaways: [
        "局部延长绿灯可能只是把排队转移到下游路口，需要整片路网协同评估。",
        "车流量、平均车速和数据更新间隔决定了交通模型能看到多细的变化。",
        "模型必须不断用真实观测结果校对，才能用于可靠的方案推演。"
      ]
    },
    {
      id: "booking-open",
      date: "2026-12-18",
      dateLabel: "2026 年 12 月 18 日",
      tag: "参观服务",
      readTime: "阅读约 2 分钟",
      title: "三个展区均已开放模拟预约",
      summary: "想用一上午看懂机器人的步态，还是留出一天逛遍三个展区？选好起点，就能安排自己的模拟行程。",
      img: "images/solid-battery.jpg",
      alt: "电动汽车侧面的充电口连接着充电枪",
      caption: "图片来源 · Unsplash · CHUTTERSNAP",
      ctaText: "选择参观时段 →",
      ctaHref: "visit.html",
      sections: [
        {
          heading: "从最想弄懂的问题出发",
          paragraphs: [
            "如果你想知道汽车怎样看清道路，可以把上午留给人工智能展区。先在驾驶短片里找到屏幕上的前车，再到芯片照片里看看处理图像的硬件。",
            "想比较火箭和无人机，就选航空航天。要是更好奇充电枪后面的电池，前沿科技展区会是合适的起点。三个方向都想看，可以选全馆通览。"
          ]
        },
        {
          heading: "半天还是一天？",
          paragraphs: [
            "上午场为 09:30–11:30，下午场为 14:00–16:30。每次可以选一个时段，想逛一整天就分别安排上午和下午。当天已经结束的场次不能再选。"
          ]
        },
        {
          heading: "行程变了怎么办？",
          paragraphs: [
            "打开预约参观页的“查看本机预约”，找到还没结束的那一笔，取消后再选新时段即可。记录只在预约时使用的浏览器中可见，换设备前可以先记下行程。",
            "这是一次模拟参观，不会生成线下门票。随时都可以在线浏览展品，无需先预约。"
          ]
        }
      ],
      takeaways: [
        "可以单选一个展区，也可以选择全馆通览。",
        "全天行程需要分别预约上午场和下午场。",
        "回到原来的浏览器，就能查看或取消未结束的预约。"
      ]
    },
    {
      id: "quiz-moved",
      date: "2026-12-15",
      dateLabel: "2026 年 12 月 15 日",
      tag: "参观服务",
      readTime: "阅读约 1 分钟",
      title: "先逛哪个展区？用五道题选一条路线",
      summary: "给你一节动手课，你想操控一架无人机，还是做一条能感知弯曲的腕带？从这些选择里，找出适合你的第一站。",
      img: "images/wearable.jpg",
      alt: "佩戴在手腕上的 Apple Watch 智能手表",
      caption: "图片来源 · Unsplash · Tyler Hendy",
      ctaText: "试试科技倾向测试 →",
      ctaHref: "visit.html#visit-quiz",
      sections: [
        {
          heading: "和同伴各选一次",
          paragraphs: [
            "在预约参观页打开科技倾向测试，先别商量，各自选出最想看的展品、最想读的报道和最想动手做的事。五道题都没有标准答案。",
            "同样对机器人感兴趣，有人会先看双腿怎样迈步，有人却想知道手腕上的传感器怎样贴合皮肤。你们的起点也许会因此落在两个不同的展区。"
          ]
        },
        {
          heading: "如果两个方向都喜欢",
          paragraphs: [
            "每次选择给相应的路线加一票。如果人工智能和航空航天各得两票，另一个方向得一票，就会推荐全馆综合路线。沿途可以比较机器人站稳和火箭落地各需要怎样的调整。"
          ]
        },
        {
          heading: "带着推荐路线出发",
          paragraphs: [
            "你可以直接进入推荐展区，也可以选择“去预约该展区”。推荐的方向会带回预约表单，全馆综合路线对应全馆通览。选好日期和时段，再提交模拟预约。"
          ]
        }
      ],
      takeaways: [
        "五道题，每题选一个最吸引你的选项。",
        "最高票并列时，推荐全馆综合路线。",
        "可以直接看展品，也可以把推荐展区带到预约页。"
      ]
    },
    {
      id: "quantum-measure",
      date: "2026-12-12",
      dateLabel: "2026 年 12 月 12 日",
      tag: "展品科普",
      readTime: "阅读约 2 分钟",
      title: "量子计算为什么要反复测量很多次？",
      summary: "和日常开关非 0 即 1 不同，单个量子比特在测量前可以处在叠加态；想看清结果分布，往往需要重复运行同一段电路。",
      img: "images/quantum.jpg",
      alt: "德国埃宁根机房内的 IBM Quantum System One 量子计算机",
      caption: "图片来源 · Wikimedia Commons · IBM Research · CC BY 2.0",
      ctaText: "查看量子计算详情 →",
      ctaHref: "exhibits.html?cat=前沿科技#quantum-computing-detail",
      sections: [
        {
          heading: "经典比特与量子比特有什么差别？",
          paragraphs: [
            "在普通电脑里，一个比特某一时刻要么是 0，要么是 1，读一次就能确定结果。量子比特同样只有 0 和 1 两个计算基测量结果，但在测量之前，它可以处在两个基态的叠加态中。",
            "可以把这个状态想象成还没停下来的旋转硬币：你无法只看一眼停下来之前的状态就宣布它是绝对的正面或反面。"
          ]
        },
        {
          heading: "为什么只测一次远远不够？",
          paragraphs: [
            "一旦按计算基对量子比特进行测量，你拿到的依然只是一个确定的 0 或 1，而不会直接读出背后完整的叠加概率。因此，研究者会把同一组量子门操作连续执行很多次（通常成百上千次），把每次测得的 0 和 1 计数汇总，再估计每种结果出现的概率分布。"
          ]
        },
        {
          heading: "为什么量子计算机需要安静极冷的环境？",
          paragraphs: [
            "真实的超导量子硬件非常怕周围的热噪声和电磁干扰，稍微受到扰动就可能丢失叠加与干涉特性，这也就是展品参数中常提到的“相干时间”和“操作误差”。",
            "图中的 IBM Quantum System One 外壳和多层制冷结构，正是为了把内部芯片隔离并冷却到极低温度。"
          ]
        }
      ],
      takeaways: [
        "按计算基测量单个量子比特，单次结果仍是 0 或 1。",
        "只有重复执行同一电路并统计频次，才能估计出结果的概率分布。",
        "评估量子硬件除了比特数量，还要同时看相干时间和门操作误差。"
      ]
    },
    {
      id: "robot-compare",
      date: "2026-12-08",
      dateLabel: "2026 年 12 月 8 日",
      tag: "展区导览",
      readTime: "阅读约 2 分钟",
      title: "对比两款人形机器人，先看这三个细节",
      summary: "把宇树 G1 和 Tesla Optimus 放在一起看。身高、体重和关节的活动方式，会怎样影响它们能完成的任务？",
      img: "images/tesla-optimus.jpg",
      alt: "Tesla Optimus 人形机器人",
      caption: "图片来源 · Tesla「We, Robot」",
      ctaText: "打开机器人对比 →",
      ctaHref: "zone-ai.html#robot-compare",
      sections: [
        {
          heading: "身高和体重影响哪些动作？",
          paragraphs: [
            "宇树 G1 参考身高约 127–132 cm、整机约 35 kg，体积相对紧凑，屈膝折叠后便于实验室搬运和收纳。Tesla Optimus（Gen 2）身高约 173 cm、重约 57 kg，更接近成年人尺寸，方便直接伸手够到工厂或家庭中的常规操作台。"
          ]
        },
        {
          heading: "观察关节和灵巧手",
          paragraphs: [
            "自由度越多，机器人能完成的转动方向就越灵活，但同时也会增加结构重量、控制难度和能耗。G1 系列不同配置拥有 23 至 43 个关节电机，重点验证双足步态与动态平衡；Optimus Gen 2 的官方演示则强调颈部 2 个自由度和单手 11 个自由度，结合触觉反馈去抓握鸡蛋或分拣零件。"
          ]
        },
        {
          heading: "它们各自适合什么任务？",
          paragraphs: [
            "想象两个任务。一个是把机器人带到不同教室，演示怎样保持平衡。另一个是让机器人站在工作台旁，把物品放上架子。你会优先考虑能不能折叠，还是手臂能伸到多高？"
          ]
        }
      ],
      takeaways: [
        "G1 紧凑轻便（约 35 kg），便于折叠收纳与双足步态算法实验。",
        "Optimus Gen 2 接近成人尺寸（173 cm / 57 kg），强调多指手部抓握与触觉反馈。",
        "比较关节自由度时，先确认数字对应的是全身还是局部。"
      ]
    },
    {
      id: "eeg-blink",
      date: "2026-12-03",
      dateLabel: "2026 年 12 月 3 日",
      tag: "展品科普",
      readTime: "阅读约 2 分钟",
      title: "脑电帽采集的信号，为什么最怕眨眼？",
      summary: "非侵入式头皮脑电（EEG）不用做手术，但穿过头骨的电位非常微弱；一次不经意的眨眼，就可能盖过真正想读的信号。",
      img: "images/brain-computer-interface.jpg",
      alt: "参与者佩戴脑电帽进行非侵入式脑机接口实验",
      caption: "图片来源 · Laurens R. Krol · CC BY 4.0",
      ctaText: "了解脑机接口实验 →",
      ctaHref: "exhibits.html?cat=人工智能#brain-interface-detail",
      sections: [
        {
          heading: "电极贴在头皮上，听到的其实是“远处的合唱”",
          paragraphs: [
            "非侵入式脑机接口常通过脑电帽在头皮表面记录电位变化。因为中间隔着头骨和皮肤，电极测到的信号往往非常微弱，需要多通道放大和采样才能看出波形起伏。",
            "展板中提到的“通道数”决定同时从头皮多少个位置记录信号，“采样率（赫兹）”则决定每秒钟截取多少个时间点。"
          ]
        },
        {
          heading: "眨眼和咬牙为什么会“抢话筒”？",
          paragraphs: [
            "人在眨眼、转动眼球或皱眉咀嚼时，眼部与面部肌肉会产生明显得多的电位变化。这些来自非大脑目标活动的干扰被称为伪影。",
            "如果不先辨别和剔除这些波形，后面的分类算法很容易把“你刚眨了一下眼”误当成“你想把光标向左移动”。"
          ]
        },
        {
          heading: "从波形到光标控制，还要经过哪几步？",
          paragraphs: [
            "一段可用的非侵入式脑机接口演示通常要走完四个环节：信号采集、滤波去噪（识别眨眼等干扰）、特征提取与模式识别，最后才把识别出的模式映射成光标移动或选项确认等指令。"
          ]
        }
      ],
      takeaways: [
        "头皮脑电（EEG）属于非侵入式采集，安全便携但信号微弱。",
        "眨眼和肌肉放电幅度远大于目标脑电波，分析前必须先识别并过滤伪影。",
        "通道数衡量空间覆盖路数，采样率决定时间分辨精细度。"
      ]
    },
    {
      id: "space-hotspots",
      date: "2026-11-28",
      dateLabel: "2026 年 11 月 28 日",
      tag: "展馆消息",
      readTime: "阅读约 2 分钟",
      title: "从火箭着陆到轨道观测，换个高度看地球",
      summary: "两枚助推器看起来几乎同时落地。哪一枚离地面更近？从照片里的细节找答案，再从轨道上回望地球。",
      img: "images/space.jpg",
      alt: "NASA 拍摄的地球云层与航天器局部",
      caption: "图片来源 · Unsplash · NASA。图示轨道观测视角，非中国空间站照片。",
      ctaText: "进入航空航天展区 →",
      ctaHref: "zone-space.html",
      sections: [
        {
          heading: "先看喷焰，再看着陆腿",
          paragraphs: [
            "把视线从火箭顶端移到底部。左侧助推器的喷焰已经照亮地面，右侧那枚还留着一段空隙。两枚助推器虽然并排下降，离地高度却不完全相同。",
            "着陆前，发动机再次点火，让下降速度慢下来。向外张开的着陆腿扩大了支撑范围。试着在航空航天展区的照片上找齐这两处细节。"
          ]
        },
        {
          heading: "从舷窗里能认出什么？",
          paragraphs: [
            "来到轨道观测这一站，先沿着地球边缘看一圈，再看明亮的云层和近处的航天器。照片中哪些东西离镜头最近？哪些细节在地面上很难一眼看全？",
            "这里介绍的中国空间站由天和核心舱、问天实验舱和梦天实验舱组成。上方的 NASA 照片用来呈现从轨道看地球的视角，图中航天器并非中国空间站。"
          ]
        }
      ],
      takeaways: [
        "对比两枚侧助推器底部与地面的距离。",
        "发动机反推帮助减速，着陆腿在触地后提供支撑。",
        "从轨道看地球，可以观察大范围的云层和地球轮廓。"
      ]
    },
    {
      id: "gpu-parallel",
      date: "2026-11-22",
      dateLabel: "2026 年 11 月 22 日",
      tag: "展品科普",
      readTime: "阅读约 2 分钟",
      title: "一张图有几百万像素，芯片怎么同时算完？",
      summary: "近距离观察 GeForce RTX 3090 芯片实拍图，认识图形处理器如何靠大量并行核心、基板与外围电容协作完成渲染。",
      img: "images/nvidia-rtx-3090-chip.jpg",
      alt: "NVIDIA GeForce RTX 3090 GPU 芯片实拍",
      caption: "图片来源 · Wikimedia Commons · Fritzchens Fritz · CC0",
      ctaText: "查看芯片部位图 →",
      ctaHref: "zone-ai.html#ai-chip-hotspot",
      sections: [
        {
          heading: "一张图片可以怎样分工？",
          paragraphs: [
            "一块高清屏幕动辄包含数百万个像素，如果在每一帧画面里都让极少数核心排队一个一个算，画面就会明显卡顿。图形处理器（GPU）的思路正好相反：把彼此独立、适合同时计算的像素与顶点任务分给大量计算核心并行处理，大幅缩短等待时间。"
          ]
        },
        {
          heading: "热点图里的三个部件各管什么？",
          paragraphs: [
            "在人工智能展区的芯片热点图中，最中央印有 GA102-300-A1 标识的区域是核心计算芯片；外圈青绿色的方形区域是多层封装基板，负责把芯片内部极细的连线引出到更大的电路板上；环绕核心排成一圈的小方块则是微型贴片电容，负责在高速运行时稳压滤波。"
          ]
        },
        {
          heading: "为什么显存容量也很重要？",
          paragraphs: [
            "算得快只是第一步，核心还需要随时拿到纹理贴图、三维模型和计算中间结果。RTX 3090 配备 10,496 个 CUDA 核心和 24 GB GDDR6X 显存，正是为了在建筑光影预览、视频特效合成等复杂场景中减少反复读写带来的瓶颈。"
          ]
        }
      ],
      takeaways: [
        "GPU 擅长把大量互不依赖的像素/矩阵计算拆分到许多核心同时运行。",
        "热点图可辨识 GA102 核心、绿色多层封装基板与外围贴片电容阵列。",
        "核心数量与显存容量相互配合，共同影响复杂图形与模型的处理体验。"
      ]
    }
  ];

  const reqId = getQueryParam("id");
  let index = 0;
  for (let i = 0; i < articles.length; i++) {
    if (articles[i].id === reqId) {
      index = i;
      break;
    }
  }
  const item = articles[index];

  document.title = item.title + " · OpenWorld";
  document.querySelector('meta[name="description"]').content = item.summary;
  const dateEl = document.getElementById("article-date");
  dateEl.setAttribute("datetime", item.date);
  dateEl.textContent = item.dateLabel;
  document.getElementById("article-tag").textContent = item.tag;
  document.getElementById("article-read").textContent = item.readTime;
  document.getElementById("article-title").textContent = item.title;
  document.getElementById("article-summary").textContent = item.summary;

  const imgEl = document.getElementById("article-img");
  imgEl.src = item.img;
  imgEl.alt = item.alt;
  document.getElementById("article-caption").textContent = item.caption;

  const bodyEl = document.getElementById("article-body");
  bodyEl.innerHTML = "";
  for (let s = 0; s < item.sections.length; s++) {
    const sec = item.sections[s];
    bodyEl.appendChild(makeElement("h2", sec.heading));
    for (let p = 0; p < sec.paragraphs.length; p++) {
      bodyEl.appendChild(makeElement("p", sec.paragraphs[p]));
    }
  }
  if (item.takeaways && item.takeaways.length > 0) {
    const aside = makeElement("aside", "", "article-callout");
    aside.appendChild(makeElement("h3", "核心看点"));
    const ul = document.createElement("ul");
    for (let k = 0; k < item.takeaways.length; k++) {
      ul.appendChild(makeElement("li", item.takeaways[k]));
    }
    aside.appendChild(ul);
    bodyEl.appendChild(aside);
  }

  const primaryLink = document.getElementById("article-primary-link");
  primaryLink.textContent = item.ctaText;
  primaryLink.href = item.ctaHref;

  const prevLink = document.getElementById("article-prev");
  const nextLink = document.getElementById("article-next");
  if (index > 0) {
    const prev = articles[index - 1];
    prevLink.href = "news-detail.html?id=" + prev.id;
    prevLink.innerHTML = "";
    prevLink.appendChild(makeElement("span", "← 上一篇", "pager-label"));
    prevLink.appendChild(makeElement("strong", prev.title));
    prevLink.hidden = false;
  } else {
    prevLink.hidden = true;
  }
  if (index < articles.length - 1) {
    const next = articles[index + 1];
    nextLink.href = "news-detail.html?id=" + next.id;
    nextLink.innerHTML = "";
    nextLink.appendChild(makeElement("span", "下一篇 →", "pager-label"));
    nextLink.appendChild(makeElement("strong", next.title));
    nextLink.hidden = false;
  } else {
    nextLink.hidden = true;
  }

  const relatedBox = document.getElementById("article-related");
  relatedBox.innerHTML = "";
  // 从下一篇开始，读到末尾后回到第一篇，跳过当前文章。
  const sameTag = [];
  const otherTags = [];
  for (let i = 1; i < articles.length; i++) {
    const article = articles[(index + i) % articles.length];
    if (article.tag === item.tag) sameTag.push(article);
    else otherTags.push(article);
  }
  const related = sameTag.concat(otherTags);
  for (let i = 0; i < 3 && i < related.length; i++) {
    const rel = related[i];
    const card = makeElement("a", "", i === 2 ? "article-rel-card article-rel-card-last" : "article-rel-card");
    card.href = "news-detail.html?id=" + rel.id;
    card.appendChild(makeElement("span", rel.tag + " · " + rel.date, "article-rel-meta"));
    card.appendChild(makeElement("strong", rel.title));
    relatedBox.appendChild(card);
  }
}

// 页面加载入口
function initPage() {
  initNavigation();
  initBackTop();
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
  } else if (pageName === "news-detail") {
    initNewsDetail();
  }
}

// 所有页面都通过 defer 加载脚本，导航无需等待图片和视频下载完成。
initPage();
