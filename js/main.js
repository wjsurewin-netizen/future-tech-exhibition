// 未来科技展览交互脚本（教材基础写法：var / function / for 循环）

// 通用：获取今天日期 YYYY-MM-DD
function pad2(n) {
  if (n < 10) return "0" + n;
  return String(n);
}

function today() {
  var now = new Date();
  return now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
}

// 通用：增删 className（保留原有按钮样式类）
function addClass(el, cls) {
  var current = el.className ? el.className.split(" ") : [];
  for (var i = 0; i < current.length; i++) {
    if (current[i] === cls) return;
  }
  current.push(cls);
  el.className = current.join(" ");
}

function removeClass(el, cls) {
  var current = el.className ? el.className.split(" ") : [];
  var kept = [];
  for (var i = 0; i < current.length; i++) {
    if (current[i] !== "" && current[i] !== cls) {
      kept.push(current[i]);
    }
  }
  el.className = kept.join(" ");
}

// 通用：创建并设置文本元素
function makeElement(tag, text, className) {
  var el = document.createElement(tag);
  el.textContent = text;
  if (className) el.className = className;
  return el;
}

// 通用：检查数组是否包含目标值
function hasValue(list, target) {
  for (var i = 0; i < list.length; i++) {
    if (list[i] === target) return true;
  }
  return false;
}

// 通用：读取 URL 查询参数（不使用 URLSearchParams）
function getQueryParam(key) {
  var search = window.location.search;
  if (!search || search.length < 2) return "";
  var pairs = search.substring(1).split("&");
  for (var i = 0; i < pairs.length; i++) {
    var kv = pairs[i].split("=");
    if (kv[0] === key && kv.length > 1) {
      return decodeURIComponent(kv[1]);
    }
  }
  return "";
}

// 1. 展品页逻辑：分类筛选 + 关键词搜索 + 详情展开 + 交替排列
function initExhibits() {
  var filterBtns = document.querySelectorAll(".filters button");
  var rows = document.querySelectorAll(".exhibit-row");
  var searchInput = document.getElementById("search-input");
  var emptyTip = document.getElementById("no-results");
  var activeCategory = "全部";

  function applyExhibitFilter() {
    var keyword = "";
    if (searchInput && searchInput.value) {
      keyword = searchInput.value.replace(/^\s+|\s+$/g, "").toLowerCase();
    }

    var visibleCount = 0;
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var cat = row.getAttribute("data-category");
      var text = (row.textContent || "").toLowerCase();
      var matchCat = activeCategory === "全部" || cat === activeCategory;
      var matchText = keyword === "" || text.indexOf(keyword) !== -1;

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
    for (var i = 0; i < filterBtns.length; i++) {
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

  for (var i = 0; i < filterBtns.length; i++) {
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

  for (var j = 0; j < rows.length; j++) {
    var btn = rows[j].querySelector(".detail-btn");
    var detailBox = rows[j].querySelector(".exhibit-detail");
    if (btn && detailBox) {
      bindDetailButton(btn, detailBox);
    }
  }

  // 支持从首页 ?cat=xxx 直接定位到对应展区
  var queryCat = getQueryParam("cat");
  if (queryCat) {
    for (var k = 0; k < filterBtns.length; k++) {
      if (filterBtns[k].getAttribute("data-filter") === queryCat) {
        setActiveFilter(filterBtns[k]);
        return;
      }
    }
  }
}

// 2. 预约参观页逻辑（localStorage 仅在本页读写，含 2 条预置记录）
function initVisit() {
  var storageKey = "future.exhibit.visits.v2";
  var form = document.getElementById("visit-form");
  var visitorInput = form.elements["visitor"];
  var zoneSelect = form.elements["zone"];
  var dayInput = form.elements["day"];
  var slotSelect = form.elements["slot"];
  var message = document.getElementById("visit-message");
  var listBox = document.getElementById("visit-records");

  var allowedZones = ["全馆通览", "人工智能", "航空航天"];
  var allowedSlots = ["上午 09:30-11:30", "下午 14:00-16:30"];
  var statusLabel = {
    booked: "已预约",
    cancelled: "已取消"
  };

  dayInput.min = today();
  dayInput.value = today();

  // 使用 Date 时间戳拼接编号，保证 file:// 下可直接运行
  function makeRecordId() {
    return "V" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000);
  }

  function saveRecords(records) {
    localStorage.setItem(storageKey, JSON.stringify(records));
  }

  function loadRecords() {
    var saved = null;
    try {
      saved = localStorage.getItem(storageKey);
    } catch (e) {
      return [];
    }
    if (saved === null) {
      var defaults = [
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
    var records = loadRecords();
    var target = null;
    for (var i = 0; i < records.length; i++) {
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
    var records = loadRecords();
    if (records.length === 0) {
      listBox.appendChild(makeElement("p", "还没有参观预约记录，可以在上方提交一条。", "record-empty"));
      return;
    }

    for (var i = 0; i < records.length; i++) {
      var item = records[i];
      var row = makeElement("article", "", "record-item");

      var info = makeElement("div", "", "record-info");
      var title = item.zone;
      if (isExampleRecord(item.id)) title += "（示例记录）";
      info.appendChild(makeElement("h3", title));
      info.appendChild(makeElement("p", item.visitor + " · " + item.day + " · " + item.slot));
      row.appendChild(info);

      var side = makeElement("div", "", "record-side");
      side.appendChild(makeElement("span", statusLabel[item.status] || item.status, "record-status"));
      if (item.status === "booked") {
        var btn = makeElement("button", "取消预约", "btn btn-light btn-sm");
        btn.type = "button";
        bindCancelButton(btn, item.id);
        side.appendChild(btn);
      }
      row.appendChild(side);
      listBox.appendChild(row);
    }
  }

  form.onsubmit = function () {
    var name = visitorInput.value.replace(/^\s+|\s+$/g, "");
    var zone = zoneSelect.value;
    var day = dayInput.value;
    var slot = slotSelect.value;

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

    var records = loadRecords();
    for (var i = 0; i < records.length; i++) {
      var item = records[i];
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
    renderRecords();
    return false;
  };

  renderRecords();
}

// 3. 趣味科技倾向测试页逻辑
function initQuiz() {
  var form = document.getElementById("quiz-form");
  var resetBtn = document.getElementById("quiz-reset");
  var resultBox = document.getElementById("quiz-result");

  var types = ["ai", "space", "robot", "all"];
  var titles = [
    "推荐先逛：人工智能（芯片与脑机接口）",
    "推荐先逛：航空航天",
    "推荐先逛：人工智能（机器人方向）",
    "推荐先逛：全馆综合路线"
  ];
  var descs = [
    "你更关心计算硬件与脑电信号，人工智能展区的芯片和脑机接口图片值得看看。",
    "你对 SpaceX 可回收火箭和神舟二十四号任务更感兴趣，可以先看航空航天展品。",
    "你喜欢看机械结构与步态控制，点进人工智能展区就能看到宇树 G1 和 Tesla Optimus。",
    "你习惯把技术放在完整生活场景里对比，从头到尾按展品清单走一遍最舒服。"
  ];
  var linkTexts = [
    "查看展品",
    "查看展品",
    "查看展品",
    "查看展品"
  ];
  var linkHrefs = [
    "exhibits.html?cat=人工智能",
    "exhibits.html?cat=航空航天",
    "exhibits.html?cat=人工智能",
    "exhibits.html"
  ];

  form.onsubmit = function () {
    var scores = [0, 0, 0, 0];
    for (var i = 0; i < 5; i++) {
      var options = document.getElementsByName("q" + i);
      var selected = "";
      for (var j = 0; j < options.length; j++) {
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
      for (var k = 0; k < types.length; k++) {
        if (selected === types[k]) {
          scores[k]++;
        }
      }
    }

    var best = 0;
    for (var n = 1; n < scores.length; n++) {
      if (scores[n] > scores[best]) {
        best = n;
      }
    }

    resultBox.innerHTML = "";
    resultBox.appendChild(makeElement("h3", titles[best]));
    resultBox.appendChild(makeElement("p", descs[best]));

    var link = makeElement("a", linkTexts[best], "btn btn-dark btn-sm");
    link.href = linkHrefs[best];
    resultBox.appendChild(link);
    resultBox.style.display = "block";
    resultBox.scrollIntoView();
    return false;
  };

  resetBtn.onclick = function () {
    resultBox.innerHTML = "";
    resultBox.style.display = "none";
  };
}

// 0. 首页顶部三屏轮播：第 1 屏视频，停留后自动切到第 2、3 屏图片并循环
function initHomeCarousel() {
  var header = document.querySelector(".site-header");
  var slides = document.querySelectorAll(".hero-slide");
  var dots = document.querySelectorAll(".carousel-dot");
  var prevBtn = document.getElementById("hero-prev");
  var nextBtn = document.getElementById("hero-next");
  var video = document.getElementById("hero-video");
  if (!slides || slides.length === 0) return;

  var current = 0;
  var timer = null;

  function scheduleNext() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    // 视频屏用 9 秒展示升空和回落，后两张图片各停留 5 秒。
    var delay = current === 0 ? 9000 : 5000;
    timer = setTimeout(function () {
      showSlide(current + 1);
    }, delay);
  }

  function showSlide(index) {
    var next = index;
    if (next >= slides.length) next = 0;
    if (next < 0) next = slides.length - 1;
    current = next;

    if (slides[current].getAttribute("data-nav") === "dark") {
      addClass(header, "light-hero");
    } else {
      removeClass(header, "light-hero");
    }

    for (var i = 0; i < slides.length; i++) {
      if (i === current) {
        addClass(slides[i], "active");
      } else {
        removeClass(slides[i], "active");
      }
    }

    for (var j = 0; j < dots.length; j++) {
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

  for (var k = 0; k < dots.length; k++) {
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
  var header = document.querySelector(".site-header");
  var carousel = document.querySelector(".hero-carousel");
  var cards = document.querySelectorAll(".home-card");

  function updateOnScroll() {
    if (carousel.getBoundingClientRect().bottom > header.offsetHeight) {
      addClass(header, "over-hero");
    } else {
      removeClass(header, "over-hero");
    }

    for (var i = 0; i < cards.length; i++) {
      if (cards[i].getBoundingClientRect().top < window.innerHeight * 0.8) {
        removeClass(cards[i], "card-pending");
      }
    }
  }

  for (var i = 0; i < cards.length; i++) {
    if (cards[i].getBoundingClientRect().top >= window.innerHeight * 0.8) {
      addClass(cards[i], "card-pending");
    }
  }

  window.onscroll = updateOnScroll;
  window.onresize = updateOnScroll;
  updateOnScroll();
}

// 4. 移动端顶部折叠菜单（点击展开/收起）
function initMobileNav() {
  var toggleBtn = document.getElementById("menu-toggle");
  var nav = document.getElementById("site-nav");
  if (!toggleBtn || !nav) return;

  toggleBtn.onclick = function () {
    if (toggleBtn.getAttribute("aria-expanded") === "true") {
      removeClass(nav, "open");
      toggleBtn.textContent = "菜单";
      toggleBtn.setAttribute("aria-expanded", "false");
    } else {
      addClass(nav, "open");
      toggleBtn.textContent = "收起";
      toggleBtn.setAttribute("aria-expanded", "true");
    }
  };
}

// 5. 观众留言页逻辑（仅当前页面数组显示，不用 localStorage，刷新清空）
function initFeedback() {
  var form = document.getElementById("feedback-form");
  var authorInput = form.elements["author"];
  var contentInput = form.elements["content"];
  var message = document.getElementById("feedback-message");
  var listBox = document.getElementById("feedback-list");

  var records = [
    { author: "张同学", day: today(), content: "宇树 G1 和 Tesla Optimus 的外观放在一起看，区别挺明显。" },
    { author: "李同学", day: today(), content: "首页先看到火箭升空，接着就能看到助推器是怎么落回地面的。" }
  ];

  function renderFeedback() {
    listBox.innerHTML = "";
    for (var i = 0; i < records.length; i++) {
      var item = records[i];
      var box = makeElement("article", "", "feedback-item");
      var title = makeElement("h3", item.author);
      title.appendChild(makeElement("span", item.day));
      box.appendChild(title);
      box.appendChild(makeElement("p", item.content));
      listBox.appendChild(box);
    }
  }

  form.onsubmit = function () {
    var author = authorInput.value.replace(/^\s+|\s+$/g, "");
    var content = contentInput.value.replace(/^\s+|\s+$/g, "");
    if (author === "") {
      message.textContent = "请填写你的姓名或昵称。";
      return false;
    }
    if (content === "") {
      message.textContent = "请填写留言内容。";
      return false;
    }

    records.unshift({
      author: author,
      day: today(),
      content: content
    });
    message.textContent = "留言已发布到下方列表（仅当前页临时显示，刷新清空）。";
    authorInput.value = "";
    contentInput.value = "";
    renderFeedback();
    return false;
  };

  renderFeedback();
}

// 页面加载入口
window.onload = function () {
  initMobileNav();
  var pageName = document.body.getAttribute("data-page");
  if (pageName === "index") {
    initHomeCarousel();
    initHomeScroll();
  } else if (pageName === "exhibits") {
    initExhibits();
  } else if (pageName === "visit") {
    initVisit();
  } else if (pageName === "quiz") {
    initQuiz();
  } else if (pageName === "feedback") {
    initFeedback();
  }
};
