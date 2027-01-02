<template>
  <div class="page about-page">
    <header class="page-heading">
      <span class="eyebrow"><span></span> ABOUT THE PROJECT</span>
      <h1>关于辩论计时器</h1>
      <p>为清晰表达而设计的本地辩论计时工作台。</p>
    </header>

    <section class="about-card">
      <img class="about-mark" src="/favicon.ico" alt="辩论计时器图标" />
      <div class="about-copy">
        <span class="card-kicker">DEBATE TIMER</span>
        <h2>把时间还给观点</h2>
        <p>
          辩论计时器是一款纯前端、离线可用的辩论赛计时工具。支持多环节流程编排、单方与双方数码管计时、
          全局快捷键控制与多级时间提醒，所有比赛数据仅保存在当前浏览器中， 并可随时导出为 JSON
          或二进制文件进行备份与迁移。
        </p>
        <p>
          离线版下载：<a href="https://github.com/JackNiCN/DebateTimer/releases/latest">点击这里</a>
        </p>
      </div>
      <div class="about-version">
        <span>版本</span>
        <strong>{{ APP_VERSION }}</strong>
      </div>
    </section>

    <section class="principles">
      <div class="section-heading">
        <span class="eyebrow">OUR PRINCIPLES</span>
        <h2>设计原则</h2>
      </div>
      <div class="principle-grid">
        <article class="principle-card">
          <span class="principle-number">01</span>
          <h3>清晰</h3>
          <p>重要信息一目了然，不让界面成为表达的负担。</p>
        </article>
        <article class="principle-card">
          <span class="principle-number">02</span>
          <h3>专注</h3>
          <p>克制装饰与干扰，把注意力留给辩论内容。</p>
        </article>
        <article class="principle-card">
          <span class="principle-number">03</span>
          <h3>有序</h3>
          <p>以清楚的环节结构，呈现一场辩论的节奏。</p>
        </article>
      </div>
    </section>

    <div class="about-footer">
      <span aria-hidden="true">✦</span>
      为每一个值得被听见的观点，留出恰好的时间。
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * @file AboutView.vue
 * @brief 关于页面
 * @details 展示项目介绍、设计原则与版本信息；版本号取自应用元信息常量。
 */
import { APP_VERSION } from '@/utils/appInfo'
</script>

<style scoped>
.page {
  display: grid;
  gap: 30px;
}

.page-heading {
  display: grid;
  justify-items: start;
  gap: 10px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--primary-strong);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.14em;
}

.eyebrow > span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}

h1,
h2,
h3,
p {
  margin: 0;
}

.page-heading h1 {
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  font-size: clamp(30px, 4vw, 40px);
  font-weight: 500;
  letter-spacing: -0.04em;
}

.page-heading p {
  color: var(--text-muted);
  font-size: 13px;
}

.about-card {
  position: relative;
  display: flex;
  min-height: 218px;
  align-items: center;
  gap: 28px;
  padding: 30px 34px;
  border: 1px solid var(--border);
  border-radius: 17px;
  background:
    radial-gradient(ellipse at 12% 50%, var(--surface-accent), transparent 42%), var(--surface);
  box-shadow: var(--shadow-sm);
}

.about-mark {
  display: block;
  width: 76px;
  height: 76px;
  flex: 0 0 auto;
  padding: 8px;
  box-sizing: border-box;
  border: 1px solid var(--border);
  border-radius: 20px;
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  object-fit: contain;
}

.about-copy {
  max-width: 560px;
}

.card-kicker {
  color: var(--primary-strong);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.15em;
}

.about-copy h2 {
  margin: 8px 0 10px;
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  font-size: 26px;
  font-weight: 500;
}

.about-copy p {
  color: var(--text-muted);
  font-size: 12px;
  line-height: 1.9;
}

.about-version {
  display: grid;
  gap: 5px;
  margin-left: auto;
  padding: 10px 13px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface);
  text-align: right;
}

.about-version span {
  color: var(--text-subtle);
  font-size: 9px;
}

.about-version strong {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.principles {
  display: grid;
  gap: 15px;
}

.section-heading h2 {
  margin-top: 7px;
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  font-size: 21px;
  font-weight: 500;
}

.principle-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.principle-card {
  min-height: 138px;
  padding: 17px;
  border: 1px solid var(--border);
  border-radius: 13px;
  background: var(--surface);
}

.principle-number {
  color: var(--primary-strong);
  font-family: Georgia, serif;
  font-size: 11px;
}

.principle-card h3 {
  margin-top: 13px;
  font-size: 13px;
}

.principle-card p {
  margin-top: 6px;
  color: var(--text-subtle);
  font-size: 10px;
  line-height: 1.7;
}

.about-footer {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-subtle);
  font-size: 11px;
}

.about-footer span {
  color: var(--accent);
}

@media (max-width: 640px) {
  .about-card {
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 19px;
    padding: 23px;
  }

  .about-mark {
    width: 60px;
    height: 60px;
    padding: 6px;
    border-radius: 16px;
  }

  .about-copy {
    flex: 1;
    min-width: 190px;
  }

  .about-version {
    width: 100%;
    margin-left: 0;
    text-align: left;
    grid-auto-flow: column;
    align-items: baseline;
    justify-content: space-between;
  }

  .principle-grid {
    grid-template-columns: 1fr;
  }

  .principle-card {
    min-height: 110px;
  }
}
</style>
