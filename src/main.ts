import './style.css'

const app = document.querySelector<HTMLDivElement>('#app')
if (app) {
  app.innerHTML = `
    <main class="shell">
      <h1>SignalTide</h1>
      <p>Steer the signal through the static. Reach the receiver.</p>
    </main>`
}
