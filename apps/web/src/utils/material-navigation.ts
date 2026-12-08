const readyEvent = 'career-atlas:learning-content-ready';

export function announceLearningContentReady(path: string) {
  window.dispatchEvent(new CustomEvent(readyEvent, { detail: path }));
}

/** 等正文布局完成后再定位，避免后退时滚动到尚未装载的空页面。 */
export function waitForLearningContentReady(path: string): Promise<void> {
  const readyElements = document.querySelectorAll('[data-reader-ready], [data-detail-ready]');
  if (Array.from(readyElements).some(element =>
    (element.getAttribute('data-material-path') ?? element.getAttribute('data-detail-ready')) === path,
  )) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      window.removeEventListener(readyEvent, onReady);
      resolve();
    };
    const onReady = (event: Event) => {
      if ((event as CustomEvent<string>).detail === path) finish();
    };
    const timer = setTimeout(finish, 5000);
    window.addEventListener(readyEvent, onReady);
  });
}
