const copy = document.querySelector('#copy-install');
const commands = document.querySelector('#install-commands');
const status = document.querySelector('#copy-status');

if (navigator.clipboard?.writeText && copy && commands && status) {
  copy.hidden = false;
  let reset;
  copy.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(commands.textContent.trim());
      copy.textContent = 'Copied';
      status.textContent = 'Install commands copied.';
    } catch {
      copy.textContent = 'Select to copy';
      const range = document.createRange();
      range.selectNodeContents(commands);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = 'Commands selected. Use your keyboard to copy.';
    }
    reset = setTimeout(() => {
      copy.textContent = 'Copy commands';
      status.textContent = '';
    }, 2500);
  });
}
