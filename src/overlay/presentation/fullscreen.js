export function toggleFullscreen() {
  const root = document.documentElement;
  const request = document.fullscreenElement || document.webkitFullscreenElement
    ? (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document)
    : (root.requestFullscreen ?? root.webkitRequestFullscreen)?.call(root);
  Promise.resolve(request).catch(() => {});
}

export function onDoubleTap(element, action) {
  let lastTap = 0;
  element.addEventListener('pointerup', (event) => {
    if (event.timeStamp - lastTap < 400) {
      action();
      lastTap = 0;
    } else {
      lastTap = event.timeStamp;
    }
  });
}
