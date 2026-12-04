/* eslint import/no-unresolved: "off", import/extensions: "off" */
import easelJsUrl from 'easeljs/lib/easeljs.min.js?url';
import tweenJsUrl from 'tweenjs/lib/tweenjs.min.js?url';
import soundJsUrl from 'soundjs/lib/soundjs.min.js?url';
import preloadJsUrl from 'preloadjs/lib/preloadjs.min.js?url';

const loadScript = (src) =>
  new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Unable to load ${src}`));
    document.head.appendChild(script);
  });

const start = async () => {
  if (new URLSearchParams(window.location.search).get('engine') === 'phaser') {
    await import('./phaser/main.js');
    return;
  }

  await loadScript(easelJsUrl);
  await loadScript(tweenJsUrl);
  await loadScript(soundJsUrl);
  await loadScript(preloadJsUrl);

  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  await loadScript(`${base}areadice.js`);
  await loadScript(`${base}mc.js`);
  await import('./main.js');
};

start().catch((error) => {
  console.error('Unable to start Dice Reverse.', error);
});
