<template>
  <div class="page home-page">
    <header class="page-heading">
      <span class="eyebrow"><span></span> HOME</span>
      <h1>让每一场表达，<br class="mobile-break" />准时而有力。</h1>
      <p>清晰掌握每个环节的时间，把注意力留给观点本身。</p>
    </header>

    <RouterLink class="card-link" to="/workspace">
      <section
        id="workspace-link-card"
        class="welcome-card"
        :class="{ 'animate__animated animate__fadeInLeft': card1Visible }"
      >
        <div class="welcome-copy">
          <span class="card-kicker">从容开始</span>
          <h2>为你的下一场辩论做好准备</h2>
          <p>一个安静、专注的空间，让论点与节奏都恰到好处。</p>

          开始创作 <span aria-hidden="true">→</span>
        </div>
        <div class="welcome-art" aria-hidden="true">
          <div class="art-orbit orbit-outer"></div>
          <div class="art-orbit orbit-inner"></div>
          <span class="art-star star-one">✦</span>
          <span class="art-star star-two">✧</span>
        </div>
      </section>
    </RouterLink>

    <section
      id="introduce-card"
      class="welcome-card"
      :class="{ 'animate__animated animate__fadeInRight': card2Visible }"
    >
      <div class="welcome-copy">
        <span class="card-kicker">这是什么？</span>
        <h2>一个免费的辩论赛计时工具</h2>
        <p>
          所有功能永久免费，无需注册，甚至无需连网<sup>[1]</sup>。代码开源，欢迎提交 issue 或 PR 。
        </p>
        <span class="text-note">[1]: 本网站采用静态页面制作，无需依赖后端。可在 关于 页面下载</span>
      </div>
    </section>

    <div class="home-footnote">
      <span aria-hidden="true">✦</span>
      <p>好观点值得被充分表达，也值得被准时听见。</p>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * @file HomeView.vue
 * @brief 首页
 * @details 产品介绍与引导；卡片进入视口时用 IntersectionObserver 触发淡入动画。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import 'animate.css'

const card1Visible = ref(false)
const card2Visible = ref(false)
const observers: IntersectionObserver[] = []

/**
 * @brief 监听指定卡片进入视口，首次可见时触发淡入动画并停止监听
 * @param elementId 目标元素 id
 * @param onVisible 首次进入视口时的回调
 */
function observeOnce(elementId: string, onVisible: () => void) {
  const element = document.getElementById(elementId)
  if (!element) return
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          onVisible()
          observer.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.15 },
  )
  observer.observe(element)
  observers.push(observer)
}

onMounted(() => {
  observeOnce('workspace-link-card', () => {
    card1Visible.value = true
  })
  observeOnce('introduce-card', () => {
    card2Visible.value = true
  })
})

onBeforeUnmount(() => {
  for (const observer of observers) observer.disconnect()
  observers.length = 0
})
</script>

<style scoped>
.page {
  display: grid;
  gap: 34px;
}

.page-heading {
  display: grid;
  justify-items: start;
  gap: 12px;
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
  color: var(--text);
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  font-size: clamp(32px, 4vw, 46px);
  font-weight: 500;
  letter-spacing: -0.045em;
  line-height: 1.28;
}

.mobile-break {
  display: none;
}

.page-heading p,
.welcome-copy p {
  color: var(--text-muted);
  font-size: 13px;
  line-height: 1.8;
}

.welcome-card {
  position: relative;
  display: flex;
  min-height: 220px;
  align-items: center;
  justify-content: space-between;
  overflow: hidden;
  padding: 32px 38px;
  border: 1px solid var(--border);
  border-radius: 18px;
  background:
    radial-gradient(ellipse at 82% 50%, var(--surface-accent), transparent 38%), var(--surface);
  box-shadow: var(--shadow-sm);

  opacity: 0;
}

.welcome-copy {
  position: relative;
  z-index: 1;
  max-width: 470px;
}

.card-kicker {
  color: var(--primary-strong);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.welcome-copy h2 {
  margin: 11px 0 8px;
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  font-size: clamp(21px, 2.5vw, 27px);
  font-weight: 500;
  letter-spacing: -0.03em;
}

.welcome-copy p {
  max-width: 390px;
  font-size: 12px;
}

.card-link {
  display: block;
  text-decoration: none;
}

.card-link:hover {
  transform: translateY(-1px);
}

.card-link span {
  font-size: 17px;
  transition: transform 160ms ease;
}

.card-link:hover span {
  transform: translateX(3px);
}

.welcome-art {
  position: absolute;
  top: 50%;
  right: 12%;
  width: 176px;
  height: 176px;
  transform: translateY(-50%);
}

.art-orbit,
.art-core {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
}

.orbit-outer {
  border: 1px solid var(--border-strong);
  transform: rotate(-24deg) scaleX(0.65);
}

.orbit-inner {
  inset: 20px;
  border: 1px solid var(--primary);
  opacity: 0.55;
  transform: rotate(38deg) scaleX(0.7);
}

.art-core {
  inset: 50px;
  background: var(--primary);
  box-shadow: 0 12px 28px rgb(22 136 117 / 22%);
  color: var(--on-primary);
  font-family: Georgia, serif;
  font-size: 18px;
  font-weight: 700;
}

.art-star {
  position: absolute;
  color: var(--accent);
}

.star-one {
  top: 16px;
  right: 34px;
  font-size: 19px;
}

.star-two {
  bottom: 20px;
  left: 18px;
  font-size: 23px;
}

.rounds-section {
  display: grid;
  gap: 16px;
}

.section-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
}

.section-heading h2 {
  margin-top: 7px;
  font-family: Georgia, 'Songti SC', 'SimSun', serif;
  font-size: 21px;
  font-weight: 500;
  letter-spacing: -0.02em;
}

.section-note {
  padding-bottom: 3px;
  color: var(--text-subtle);
  font-size: 10px;
}

.round-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.round-card {
  display: grid;
  min-height: 130px;
  grid-template-columns: auto 1fr auto;
  align-content: space-between;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--surface);
  transition:
    border-color 160ms ease,
    transform 160ms ease;
}

.round-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-strong);
}

.round-number {
  color: var(--primary-strong);
  font-family: Georgia, serif;
  font-size: 13px;
}

.round-copy {
  grid-column: 1 / -1;
}

.round-copy h3 {
  font-size: 13px;
  font-weight: 650;
}

.round-copy p {
  margin-top: 5px;
  color: var(--text-subtle);
  font-size: 10px;
}

.round-duration {
  color: var(--text-muted);
  font-size: 10px;
  font-weight: 600;
}

.round-arrow {
  color: var(--text-subtle);
  font-size: 13px;
}

.home-footnote {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-subtle);
  font-size: 11px;
}

.home-footnote span {
  color: var(--accent);
}

.text-note {
  color: var(--text-subtle);
  font-size: 8px;
}

@media (max-width: 760px) {
  .page {
    gap: 28px;
  }

  .welcome-art {
    right: 5%;
    opacity: 0.65;
  }
}

@media (max-width: 540px) {
  .page-heading h1 {
    font-size: 34px;
  }

  .mobile-break {
    display: initial;
  }

  .welcome-card {
    min-height: 215px;
    padding: 25px 22px;
  }

  .welcome-art {
    top: auto;
    right: -54px;
    bottom: -34px;
    width: 140px;
    height: 140px;
    opacity: 0.3;
    transform: none;
  }

  .round-list {
    grid-template-columns: 1fr;
  }

  .round-card {
    min-height: auto;
    grid-template-columns: auto 1fr auto auto;
    align-items: center;
  }

  .round-copy {
    grid-column: auto;
  }

  .round-copy p {
    display: none;
  }
}
</style>
