// Toast notification system using daisyUI components
let toastContainer: HTMLDivElement | null = null;

function getToastContainer(): HTMLDivElement {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast toast-bottom toast-end';
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

export function showToast(message: string, type: 'error' | 'success' | 'info' = 'info', duration = 3000) {
  const container = getToastContainer();
  
  const toast = document.createElement('div');
  toast.setAttribute('role', 'alert');
  
  // Map type to daisyUI alert color classes
  const alertClass = type === 'error' ? 'alert-error' : 
                     type === 'success' ? 'alert-success' : 
                     'alert-info';
  
  toast.className = `alert ${alertClass} toast-notification shadow-lg`;
  toast.innerHTML = `<span>${message}</span>`;
  
  container.appendChild(toast);
  
  // Trigger animation
  requestAnimationFrame(() => {
    toast.classList.add('toast-show');
  });
  
  // Remove after duration
  setTimeout(() => {
    toast.classList.remove('toast-show');
    setTimeout(() => {
      if (container.contains(toast)) {
        container.removeChild(toast);
      }
    }, 300);
  }, duration);
}
