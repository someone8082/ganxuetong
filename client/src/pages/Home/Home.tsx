import { useEffect, useMemo, useState } from "react";
import { getInsights, getStudyState, saveStudyState, type InsightRange, type InsightSummary } from "@/api";

type View = "today" | "cards" | "practice" | "wrong" | "calendar" | "insights" | "settings";

const nav: { id: View; icon: string; label: string }[] = [
  { id: "today", icon: "今", label: "今日" },
  { id: "cards", icon: "知", label: "讲义" },
  { id: "practice", icon: "练", label: "练习" },
  { id: "wrong", icon: "错", label: "错题" },
  { id: "calendar", icon: "复", label: "复习" },
  { id: "insights", icon: "析", label: "学情" },
];

const chapters = [
  { no: 1, title: "集合及其运算", block: "集合与逻辑", pages: "16–21", cards: 10, progress: 72, points: ["集合的含义与表示", "集合元素的三个特性", "交集、并集与补集", "集合关系与韦恩图"] },
  { no: 2, title: "复数的概念和性质", block: "复数", pages: "22–28", cards: 13, progress: 45, points: ["复数的分类", "复数相等", "复平面与复数的模", "复数的四则运算"] },
  { no: 3, title: "逻辑用语", block: "集合与逻辑", pages: "29–34", cards: 8, progress: 20, points: ["充分条件与必要条件", "全称量词与存在量词", "命题的否定"] },
  { no: 4, title: "函数的概念与性质", block: "函数与导数", pages: "35–44", cards: 15, progress: 0, points: ["函数定义域", "函数单调性", "函数奇偶性", "函数周期性"] },
  { no: 5, title: "基本初等函数", block: "函数与导数", pages: "45–53", cards: 12, progress: 0, points: ["指数函数", "对数函数", "幂函数", "函数图像变换"] },
  { no: 16, title: "导数的概念与运算", block: "函数与导数", pages: "101–105", cards: 7, progress: 58, points: ["导数的几何意义", "基本初等函数的导数", "导数运算法则"] },
  { no: 17, title: "导数的应用", block: "函数与导数", pages: "106–111", cards: 6, progress: 34, points: ["用导数研究单调性", "函数的极值与最值", "恒成立与存在性问题"] },
  { no: 18, title: "任意角与弧度制", block: "三角函数", pages: "112–116", cards: 6, progress: 0, points: ["任意角", "弧度制", "三角函数定义"] },
  { no: 24, title: "平面向量", block: "平面向量", pages: "151–160", cards: 11, progress: 0, points: ["向量线性运算", "平面向量基本定理", "数量积与夹角"] },
  { no: 29, title: "数列", block: "数列", pages: "187–198", cards: 14, progress: 0, points: ["等差数列", "等比数列", "数列求和", "递推数列"] },
  { no: 36, title: "立体几何", block: "立体几何", pages: "235–248", cards: 16, progress: 0, points: ["空间点线面关系", "平行与垂直的判定", "空间角", "空间距离"] },
  { no: 43, title: "解析几何", block: "解析几何", pages: "286–301", cards: 18, progress: 0, points: ["直线与圆", "椭圆", "双曲线", "抛物线"] },
  { no: 52, title: "概率与统计", block: "概率统计", pages: "349–365", cards: 15, progress: 0, points: ["古典概型", "条件概率", "随机变量", "统计案例"] },
];

const tasks = [
  { type: "新学", title: "集合的互异性", detail: "第 1 讲 · 约 8 分钟", done: true },
  { type: "练习", title: "基础巩固 6 题", detail: "集合与复数 · 约 18 分钟", done: false },
  { type: "错题", title: "今日到期 3 题", detail: "第 2 / 4 轮复习 · 约 12 分钟", done: false },
];

const mastery: [string, number][] = [
  ["集合与逻辑", 78],
  ["复数", 65],
  ["函数与导数", 46],
  ["三角函数", 38],
  ["平面向量", 58],
  ["数列", 52],
];

const BASE_PATH = (process.env.CLIENT_BASE_PATH || "").replace(/\/$/, "");

function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">∑</span>
      <div>
        <b>赣数通</b>
        <small>高三数学复习助手</small>
      </div>
    </div>
  );
}

function Ring({ value, label }: { value: number; label: string }) {
  return (
    <div
      className="ring"
      style={{ "--value": `${value * 3.6}deg` } as React.CSSProperties}
    >
      <div>
        <strong>{value}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

export default function Home() {
  const [view, setView] = useState<View>("today");
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [taskState, setTaskState] = useState(tasks);
  const [chapterFilter, setChapterFilter] = useState<"all" | "learning">("all");
  const [selectedChapter, setSelectedChapter] = useState<(typeof chapters)[number] | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(2026, 7, 1));
  const [selectedDate, setSelectedDate] = useState("2026-08-12");
  const [reviewDates, setReviewDates] = useState<Record<string, number>>({ "2026-08-12": 3 });
  const [insightRange, setInsightRange] = useState<InsightRange>("week");
  const [insight, setInsight] = useState<InsightSummary | null>(null);
  const filtered = useMemo(
    () => chapters.filter((c) => `${c.title}${c.block}${c.points.join("")}`.includes(query) && (chapterFilter === "all" || c.progress > 0)),
    [query, chapterFilter]
  );

  useEffect(() => {
    getStudyState().then((state) => setReviewDates((current) => ({ ...current, ...state.reviewDates }))).catch(() => {});
  }, []);

  useEffect(() => {
    if (view !== "insights") return;
    getInsights(insightRange).then(setInsight).catch(() => {
      const fallback = { week: [86, 72, 23, 252], month: [81, 74, 31, 856], all: [78, 76, 68, 2318] }[insightRange];
      setInsight({ range: insightRange, completionRate: fallback[0], accuracy: fallback[1], pendingWrong: fallback[2], minutes: fallback[3], attempted: 0, correct: 0 });
    });
  }, [view, insightRange]);

  const startPractice = () => {
    setView("practice");
    setSubmitted(false);
    setAnswer("");
  };
  const toggleTask = (i: number) =>
    setTaskState((s) =>
      s.map((t, n) => (n === i ? { ...t, done: !t.done } : t))
    );

  const calendarCells = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(year, month, index - firstOffset + 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      return { date, key, current: date.getMonth() === month };
    });
  }, [calendarMonth]);

  const toggleReviewDate = (key: string) => {
    setSelectedDate(key);
    setReviewDates((current) => {
      const next = { ...current, [key]: current[key] ? 0 : 1 };
      saveStudyState({ reviewDates: next }).catch(() => {});
      return next;
    });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <nav>
          {nav.map((n) => (
            <button
              key={n.id}
              className={view === n.id ? "active" : ""}
              onClick={() => setView(n.id)}
            >
              <i>{n.icon}</i>
              <span>{n.label}</span>
            </button>
          ))}
        </nav>
        <button className="profile" onClick={() => setView("settings")}>
          <span>赣</span>
          <div>
            <b>高三同学</b>
            <small>目标 110 分</small>
          </div>
          <em>›</em>
        </button>
      </aside>

      <header className="mobile-head">
        <Brand />
        <button onClick={() => setView("settings")}>设置</button>
      </header>

      <main className="content">
        {view === "today" && (
          <>
            <section className="page-head">
              <div>
                <p>八月十二日 · 星期三</p>
                <h1>早上好，今天从基础分开始。</h1>
                <span>稳稳拿下会做的题，比追赶进度更重要。</span>
              </div>
              <div className="streak">
                <b>12</b>
                <span>连续学习 / 天</span>
              </div>
            </section>
            <section className="hero-paper">
              <div className="hero-copy">
                <span className="eyebrow">TODAY · 45 MIN</span>
                <h2>今日复习路径</h2>
                <p>1 张新卡片 · 6 道分层练习 · 3 道到期错题</p>
                <button className="primary" onClick={startPractice}>
                  开始今日练习 <span>→</span>
                </button>
              </div>
              <Ring value={34} label="已完成" />
            </section>
            <div className="section-title">
              <div>
                <span>01</span>
                <h2>今日任务</h2>
              </div>
              <small>
                {taskState.filter((t) => t.done).length} / {taskState.length}{" "}
                已完成
              </small>
            </div>
            <section className="task-list">
              {taskState.map((t, i) => (
                <article key={t.title} className={t.done ? "done" : ""}>
                  <button
                    className="check"
                    aria-label="切换完成状态"
                    onClick={() => toggleTask(i)}
                  >
                    {t.done ? "✓" : ""}
                  </button>
                  <span className="tag">{t.type}</span>
                  <div>
                    <b>{t.title}</b>
                    <small>{t.detail}</small>
                  </div>
                  <button
                    className="text-btn"
                    onClick={
                      t.type === "新学" ? () => setView("cards") : startPractice
                    }
                  >
                    {t.done ? "再看" : "开始"} →
                  </button>
                </article>
              ))}
            </section>
            <div className="grid-two">
              <section className="paper-card">
                <div className="section-title compact">
                  <div>
                    <span>02</span>
                    <h2>近期薄弱点</h2>
                  </div>
                  <button onClick={() => setView("insights")}>
                    完整学情 →
                  </button>
                </div>
                <div className="weak-list">
                  {(
                    [
                      ["导数的应用", 42],
                      ["三角函数图像", 48],
                      ["数列求和", 55],
                    ] as [string, number][]
                  ).map(([n, v], i) => (
                    <div key={n}>
                      <i>0{i + 1}</i>
                      <b>{n}</b>
                      <span>
                        <em style={{ width: `${v}%` }} />
                      </span>
                      <small>{v}</small>
                    </div>
                  ))}
                </div>
              </section>
              <section className="quote-card">
                <span>今日一句</span>
                <blockquote>
                  "不要害怕走得慢，真正需要警惕的是停在原地。"
                </blockquote>
                <small>一轮复习 · 第 12 天</small>
              </section>
            </div>
          </>
        )}

        {view === "cards" && (
          <>
            <section className="page-head simple">
              <div>
                <p>TEXTBOOK · 416 PAGES</p>
                <h1>讲义卡片库</h1>
                <span>
                  《2027 高考一轮复习通关讲义》已接入 · 58 讲 / 599 个目录锚点
                </span>
              </div>
              <a
                className="outline"
                href={`${BASE_PATH}/2027-gaokao-math-handout.pdf`}
                target="_blank"
                rel="noopener noreferrer"
              >
                打开原讲义 ↗
              </a>
            </section>
            <div className="filter-bar">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索讲次、知识点或板块…"
              />
              <button className={chapterFilter === "all" ? "selected" : ""} onClick={() => setChapterFilter("all")}>全部模块</button>
              <button className={chapterFilter === "learning" ? "selected" : ""} onClick={() => setChapterFilter("learning")}>学习中</button>
            </div>
            <section className="chapter-grid">
              {filtered.map((c) => (
                <article key={c.no}>
                  <div className="chapter-no">
                    <span>第</span>
                    <b>{String(c.no).padStart(2, "0")}</b>
                    <span>讲</span>
                  </div>
                  <div className="chapter-main">
                    <small>
                      {c.block} · P.{c.pages}
                    </small>
                    <h3>{c.title}</h3>
                    <p>{c.cards} 张知识卡片</p>
                    <div className="progress">
                      <i style={{ width: `${c.progress}%` }} />
                    </div>
                    <span>
                      {c.progress ? `已学习 ${c.progress}%` : "尚未开始"}
                    </span>
                  </div>
                  <button aria-label={`查看${c.title}知识点`} onClick={() => setSelectedChapter(c)}>›</button>
                </article>
              ))}
            </section>
            {selectedChapter && (
              <div className="knowledge-overlay" role="dialog" aria-modal="true" aria-label={`${selectedChapter.title}知识点`}>
                <section className="knowledge-panel">
                  <button className="close-panel" onClick={() => setSelectedChapter(null)}>×</button>
                  <small>{selectedChapter.block} · 第 {selectedChapter.no} 讲 · P.{selectedChapter.pages}</small>
                  <h2>{selectedChapter.title}</h2>
                  <p>先学习知识点，再进入对应练习。点击知识点可标记当前学习位置。</p>
                  <div className="knowledge-list">
                    {selectedChapter.points.map((point, index) => (
                      <button key={point} onClick={() => saveStudyState({ chapterProgress: { [selectedChapter.no]: Math.round(((index + 1) / selectedChapter.points.length) * 100) } }).catch(() => {})}>
                        <i>{String(index + 1).padStart(2, "0")}</i><span>{point}</span><em>学习 →</em>
                      </button>
                    ))}
                  </div>
                  <div className="panel-actions">
                    <a href={`${BASE_PATH}/2027-gaokao-math-handout.pdf#page=${selectedChapter.pages.split("–")[0]}`} target="_blank" rel="noreferrer">查看讲义原页</a>
                    <button onClick={() => { setSelectedChapter(null); startPractice(); }}>完成知识点后练习</button>
                  </div>
                </section>
              </div>
            )}
          </>
        )}

        {view === "practice" && (
          <>
            <section className="practice-head">
              <button onClick={() => setView("today")}>← 退出练习</button>
              <span>基础巩固 · 第 2 / 6 题</span>
              <time>08:42</time>
            </section>
            <section className="question-paper">
              <div className="question-meta">
                <span>单选题</span>
                <em>基础</em>
                <small>关联：集合的互异性</small>
              </div>
              <h1>
                已知集合 <i>A = &#123;1, a, a²&#125;</i>，若 <i>A</i>{" "}
                中有且仅有两个元素，则实数 <i>a</i> 的值为（ ）
              </h1>
              <div className="options">
                {["A. 0", "B. 1", "C. 0 或 1", "D. −1 或 0 或 1"].map(
                  (o, i) => (
                    <button
                      key={o}
                      className={answer === String(i) ? "chosen" : ""}
                      onClick={() => {
                        setAnswer(String(i));
                        setSubmitted(false);
                      }}
                    >
                      <i>{String.fromCharCode(65 + i)}</i>
                      <span>{o.slice(3)}</span>
                    </button>
                  )
                )}
              </div>
              {!submitted ? (
                <button
                  className="primary submit text-[#ecf0f2] bg-[#121112]"
                  disabled={!answer}
                  onClick={() => setSubmitted(true)}
                >
                  提交答案
                </button>
              ) : (
                <div
                  className={`result ${answer === "2" ? "correct" : "incorrect"}`}
                >
                  <strong>
                    {answer === "2"
                      ? "回答正确"
                      : "这次选错了，正确答案是 C"}
                  </strong>
                  <p>
                    集合元素具有互异性。当 a = 0 时，a = a²；当 a = 1 时，1 = a
                    = a²。两种情况都使集合恰有两个元素。
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setAnswer("");
                    }}
                  >
                    继续练习 →
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        {view === "wrong" && (
          <>
            <section className="page-head simple">
              <div>
                <p>REVIEW BOOK</p>
                <h1>错题本</h1>
                <span>每一次错误，都是下一次得分的线索。</span>
              </div>
              <div className="stat-inline">
                <b>23</b>
                <span>待复习</span>
                <b>68%</b>
                <span>30 天清错率</span>
              </div>
            </section>
            <section className="wrong-list">
              {(
                [
                  ["函数的单调性", "概念不清", "今天 · 第 2 轮"],
                  ["复数的模", "计算失误", "明天 · 第 1 轮"],
                  ["集合的子集个数", "审题错误", "8 月 15 日 · 第 4 轮"],
                ] as [string, string, string][]
              ).map((x, i) => (
                <article key={x[0]}>
                  <span className="wrong-index">0{i + 1}</span>
                  <div>
                    <small>{x[1]}</small>
                    <h3>{x[0]}</h3>
                    <p>{x[2]}</p>
                  </div>
                  <button onClick={startPractice}>复习该题 →</button>
                </article>
              ))}
            </section>
          </>
        )}

        {view === "calendar" && (
          <>
            <section className="page-head simple">
              <div>
                <p>EBBINGHAUS REVIEW</p>
                <h1>复习日历</h1>
                <span>按 1 / 2 / 4 / 7 / 15 / 30 天完成六轮复习。</span>
              </div>
            </section>
            <section className="calendar-card">
              <div className="calendar-title">
                <button aria-label="上个月" onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}>‹</button>
                <h2>{calendarMonth.getFullYear()} 年 {calendarMonth.getMonth() + 1} 月</h2>
                <button aria-label="下个月" onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}>›</button>
              </div>
              <div className="calendar-grid">
                {["一", "二", "三", "四", "五", "六", "日"].map((d) => (
                  <b key={d}>{d}</b>
                ))}
                {calendarCells.map(({ date, key, current }) => (
                  <button
                    key={key}
                    className={`${key === selectedDate ? "today" : reviewDates[key] ? "has" : ""} ${current ? "" : "outside"}`}
                    onClick={() => toggleReviewDate(key)}
                  >
                    <span>{date.getDate()}</span>
                    {Boolean(reviewDates[key]) && <i>{reviewDates[key]}</i>}
                  </button>
                ))}
              </div>
              <div className="calendar-detail">
                <div><small>当前日期</small><b>{selectedDate}</b></div>
                <p>{reviewDates[selectedDate] ? `已安排 ${reviewDates[selectedDate]} 项复习任务，点击日期可取消。` : "当天暂无任务，点击日历日期可安排一次复习。"}</p>
                <button onClick={() => startPractice()}>开始当日复习</button>
              </div>
            </section>
          </>
        )}

        {view === "insights" && (
          <>
            <section className="page-head simple">
              <div>
                <p>LEARNING INSIGHTS</p>
                <h1>学情看板</h1>
                <span>用结果调整路径，不用焦虑追赶排名。</span>
              </div>
              <div className="seg">
                <button className={insightRange === "week" ? "active" : ""} onClick={() => setInsightRange("week")}>本周</button>
                <button className={insightRange === "month" ? "active" : ""} onClick={() => setInsightRange("month")}>本月</button>
                <button className={insightRange === "all" ? "active" : ""} onClick={() => setInsightRange("all")}>累计</button>
              </div>
            </section>
            <section className="metric-grid">
              {[
                [insightRange === "week" ? "本周完成率" : insightRange === "month" ? "本月完成率" : "累计完成率", `${insight?.completionRate ?? "—"}%`, "按已完成任务统计"],
                ["平均正确率", `${insight?.accuracy ?? "—"}%`, "按已提交练习统计"],
                ["待复习错题", `${insight?.pendingWrong ?? "—"}`, "按复习计划统计"],
                ["学习时长", insight ? `${(insight.minutes / 60).toFixed(1)}h` : "—", "知识点与练习合计"],
              ].map((m) => (
                <article key={m[0]}>
                  <span>{m[0]}</span>
                  <b>{m[1]}</b>
                  <small>{m[2]}</small>
                </article>
              ))}
            </section>
            <section className="paper-card mastery">
              <div className="section-title compact">
                <div>
                  <span>01</span>
                  <h2>板块掌握度</h2>
                </div>
                <small>目标：基础板块 ≥ 90</small>
              </div>
              <div>
                {mastery.map(([n, v]) => (
                  <div className="mastery-row" key={n}>
                    <b>{n}</b>
                    <span>
                      <i style={{ width: `${v}%` }} />
                    </span>
                    <em className={v < 60 ? "weak" : ""}>{v}</em>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {view === "settings" && (
          <>
            <section className="page-head simple">
              <div>
                <p>PROFILE & PREFERENCES</p>
                <h1>设置与自评</h1>
                <span>这些信息会影响每日任务的难度和数量。</span>
              </div>
            </section>
            <section className="settings-card">
              <label>
                当前分数区间
                <select defaultValue="70">
                  <option value="60">60–69 分</option>
                  <option value="70">70–79 分</option>
                  <option value="80">80–90 分</option>
                </select>
              </label>
              <label>
                一轮目标分
                <input type="number" defaultValue="110" />
              </label>
              <label>
                每日目标时长
                <select defaultValue="45">
                  <option>30</option>
                  <option>45</option>
                  <option>60</option>
                </select>
              </label>
              <fieldset>
                <legend>自评薄弱板块</legend>
                {[
                  "函数与导数",
                  "三角函数",
                  "数列",
                  "立体几何",
                  "解析几何",
                  "概率统计",
                ].map((x) => (
                  <label key={x}>
                    <input
                      type="checkbox"
                      defaultChecked={["函数与导数", "解析几何"].includes(x)}
                    />
                    {x}
                  </label>
                ))}
              </fieldset>
              <button className="primary" onClick={() => setView("today")}>
                保存并返回今日任务
              </button>
            </section>
          </>
        )}
      </main>

      <nav className="mobile-nav">
        {nav.slice(0, 5).map((n) => (
          <button
            key={n.id}
            className={view === n.id ? "active" : ""}
            onClick={() => setView(n.id)}
          >
            <i>{n.icon}</i>
            <span>{n.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
