// Show the searched city's local time, updated every second.
// The server sends the city's UTC offset (in seconds) in data-offset.
const clock = document.getElementById('clock');
const offsetMs = Number(clock.dataset.offset) * 1000;

function tick() {
  // Shift "now" by the city's offset and format it as UTC so the browser's own timezone is ignored
  const cityTime = new Date(Date.now() + offsetMs);
  clock.textContent = cityTime.toLocaleTimeString('en-US', { timeZone: 'UTC' });
}

tick();
setInterval(tick, 1000);