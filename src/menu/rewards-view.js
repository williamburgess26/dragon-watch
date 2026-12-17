// Sign-in rewards: a 7-day calendar. Claim once a day; missing a day starts again at day 1.

import { META } from '../game/config.js';
import { claimSignIn, signInRewardDue } from '../game/rewards.js';
import { button, describeReward, element, rewardPicture } from './dom.js';

const PICTURE_SIZE = 40;

export function buildRewardsPanel({ meta, today, ui, feedback, refresh }) {
  const dueIndex = signInRewardDue(meta, today);
  // Already claimed today: the cards up to today's are done.
  const claimedCount = dueIndex ?? ((meta.signIn.streak - 1) % META.signInRewards.length) + 1;

  const cards = META.signInRewards.map((reward, i) => {
    const state = i === dueIndex ? 'today' : i < claimedCount ? 'claimed' : 'later';
    return element('li', { className: `day-card ${state}` }, [
      element('span', { className: 'day-name', text: `Day ${i + 1}` }),
      rewardPicture(reward, PICTURE_SIZE),
      element('span', { className: 'day-reward', text: describeReward(reward) }),
    ]);
  });

  const action =
    dueIndex === null
      ? element('p', { className: 'note', text: 'Come back tomorrow to keep your streak going.' })
      : button(`Claim day ${dueIndex + 1}`, {
          className: 'go',
          onClick: () => {
            const index = claimSignIn(meta, today);
            feedback.play('reward');
            ui.showDialog({
              title: `Day ${index + 1} reward`,
              message: describeReward(META.signInRewards[index]),
              buttons: [{ label: 'Thanks', style: 'go', onClick: refresh }],
            });
          },
        });

  return element('section', { className: 'panel' }, [
    element('h2', { text: 'Sign-in rewards' }),
    element('p', { text: 'Open the game each day for a bigger reward. Miss a day and it starts again.' }),
    element('ol', { className: 'days' }, cards),
    action,
  ]);
}
