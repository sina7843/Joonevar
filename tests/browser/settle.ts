/**
 * Preloaded by tools/browser-tests.mjs into every browser suite.
 *
 * List pages stream a skeleton first, and React reveals the content a moment
 * after the `load` event. A person waits for that without thinking; a test that
 * reads the page once, right after `goto` or `waitForURL`, reads the skeleton.
 * So both wait until no skeleton is left. A page that never settles is not
 * hidden: the wait gives up and the test's own assertion then fails.
 */
import { chromium, type Page } from 'playwright';

const settled = (page: Page) =>
  page
    .waitForFunction(() => !document.querySelector('[role="status"][aria-busy="true"], template[id^="B:"]'), undefined, { timeout: 5_000 })
    .catch(() => undefined);

const launch = chromium.launch.bind(chromium);
let patched = false;
chromium.launch = async (options) => {
  const browser = await launch(options);
  if (!patched) {
    patched = true;
    const page = await browser.newPage();
    const proto = Object.getPrototypeOf(page) as Page;
    await page.close();
    const { goto, waitForURL } = proto;
    proto.goto = async function (this: Page, ...args) {
      const response = await goto.apply(this, args);
      // Read now: a streamed redirect may leave this response while we wait, and its body with it.
      await response?.body().catch(() => undefined);
      await settled(this);
      return response;
    };
    proto.waitForURL = async function (this: Page, ...args) {
      await waitForURL.apply(this, args);
      await settled(this);
    };
  }
  return browser;
};
