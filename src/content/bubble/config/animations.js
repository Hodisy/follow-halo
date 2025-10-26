export const TRIGGERS_ON_ENTER = [
  { name: "smile", weight: 5 },
  { name: "jump", weight: 4 },
  { name: "look-at", weight: 4 },
  { name: "spin", weight: 3 },
  { name: "bright", weight: 3 },
  { name: "wink", weight: 2 },
  { name: "rotate", weight: 2 },
  { name: "consent", weight: 1 },
  { name: "blink", weight: 1 },
];

export const TRIGGERS_ON_LEAVE = [
  { name: "jump", weight: 5 },
  { name: "wink", weight: 4 },
  { name: "consent", weight: 4 },
  { name: "rotate", weight: 3 },
  { name: "bright", weight: 3 },
  { name: "blink", weight: 2 },
  { name: "look-at", weight: 2 },
  { name: "spin", weight: 1 },
  { name: "smile", weight: 1 },
];

export function getRandomWeightedTrigger(triggerList) {
  const totalWeight = triggerList.reduce((sum, t) => sum + t.weight, 0);
  let random = Math.random() * totalWeight;

  for (const trigger of triggerList) {
    random -= trigger.weight;
    if (random <= 0) {
      return trigger.name;
    }
  }

  return triggerList[0].name;
}
