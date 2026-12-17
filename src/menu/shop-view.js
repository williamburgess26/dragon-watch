// The shop: booster bundles for coins, each showing how many you already have.
// Real-money items are stubs that never charge.

import { BOOSTER_NAMES } from '../game/boosters.js';
import { META } from '../game/config.js';
import { buyShopItem } from '../game/meta.js';
import { boosterPicture, button, coinPicture, describeReward, element } from './dom.js';

const PICTURE_SIZE = 44;
const STOCK_PICTURE_SIZE = 36;

const RESULT_MESSAGES = {
  'not-enough-coins': 'Not enough coins yet',
  'purchase-unavailable': 'Purchases are not set up yet. Nothing was charged.',
};

export function buildShopPanel({ meta, ui, feedback, refresh }) {
  const stock = Object.entries(meta.boosterStock).map(([kind, count]) =>
    element('li', { className: 'stock-item', attributes: { 'aria-label': `${BOOSTER_NAMES[kind]}: ${count}` } }, [
      boosterPicture(kind, STOCK_PICTURE_SIZE),
      element('span', { text: `×${count}` }),
    ]),
  );

  const items = META.shop.map((item) =>
    element('li', { className: 'shop-item' }, [
      itemPicture(item),
      element('span', { className: 'shop-name' }, [
        itemName(item),
        ...(item.booster ? [element('small', { className: 'shop-owned', text: `You have ${meta.boosterStock[item.booster]}` })] : []),
      ]),
      button(item.isPurchase ? item.price : `${item.coins} coins`, {
        className: item.isPurchase ? 'buy stub' : 'buy',
        onClick: () => {
          const result = buyShopItem(meta, item.id);
          feedback.play(result === 'bought' ? 'coins' : 'denied');
          if (result === 'bought') {
            ui.showToast(`Bought ${itemName(item)}`);
            refresh();
          } else ui.showToast(RESULT_MESSAGES[result]);
        },
      }),
    ]),
  );

  return element('section', { className: 'panel' }, [
    element('h2', { text: 'Shop' }),
    element('p', { text: 'Your boosters are used before any coins when you tap a booster in a level.' }),
    element('ul', { className: 'stock' }, stock),
    element('ul', { className: 'shop' }, items),
  ]);
}

function itemPicture(item) {
  if (item.booster) return boosterPicture(item.booster, PICTURE_SIZE);
  if (item.reward?.coins) return coinPicture(PICTURE_SIZE);
  return element('span', { className: 'picture no-ads', text: 'AD', attributes: { 'aria-hidden': 'true' } });
}

/** A bundle's `coins` is its price, so only its booster and count describe what you get. */
function itemName(item) {
  if (item.booster) return describeReward({ booster: item.booster, count: item.count });
  if (item.reward) return describeReward(item.reward);
  return 'No ads';
}
