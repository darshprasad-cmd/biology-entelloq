'use strict';
const assert = require('node:assert/strict');

// At mobile widths, Menu owns these actions. Exercise the underlying panels
// through the keyboard, including tab order and focus after closing each one.
async function checkMobileMenu(page, shell) {
  const menu = shell.locator('#exploreBtn');
  await menu.waitFor({state: 'visible'});
  const box = await menu.boundingBox();
  assert(box.width >= 44 && box.height >= 44, 'Menu keeps a full touch target');
  const dialog = shell.locator('#bq-explore');
  for (const [name, launch, panel, close] of [
    ['Ask Entelloq AI', '#bioq-ai-launch', '#bioq-ai-panel', '#bioq-ai-close'],
    ['Switch app', '#eqx-fab', '#eqx-panel', '#eqx-close'],
  ]) {
    const trigger = shell.locator(launch);
    assert.equal(await trigger.count(), 1);
    assert.equal(await trigger.isVisible(), false, 'The original launcher cannot cover the workspace');
    await menu.focus();
    await page.keyboard.press('Enter');
    await dialog.waitFor({state: 'visible'});
    const action = dialog.locator('.mobile-actions').getByRole('button', {name, exact: true});
    await action.waitFor({state: 'visible'});
    const bounds = await action.boundingBox();
    assert(bounds.width >= 44 && bounds.height >= 44, name + ' has a full touch target');
    const focused = () => action.evaluate(button => button === document.activeElement);
    for (let n = 0; n < 8 && !await focused(); n++) await page.keyboard.press('Tab');
    assert(await focused(), name + ' must be reachable by Tab from Menu');
    await page.keyboard.press('Enter');
    await dialog.waitFor({state: 'hidden'});
    await shell.locator(panel).waitFor({state: 'visible'});
    assert.equal(await trigger.getAttribute('aria-expanded'), 'true', name + ' opens the original panel');
    await shell.locator(close).press('Enter');
    await shell.locator(panel).waitFor({state: 'hidden'});
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
    await shell.locator('#exploreBtn:focus').waitFor({state: 'visible'});
  }
  return box;
}

async function changeMobileTheme(shell) {
  await shell.locator('#exploreBtn').click();
  await shell.locator('#bq-explore .mobile-actions').getByRole('button', {name:'Appearance', exact:true}).click();
  await shell.locator('#exploreClose').click();
}

module.exports = {checkMobileMenu, changeMobileTheme};
