// quests.js — the main errand plus side tasks, dialogue lines, rewards.

export function createQuestState() {
  return {
    stage: 'talk-elder', // talk-elder -> shards -> beacon -> lit
    shards: 0,
    herbs: 0,
    herbQuest: 'none', // none -> active -> done
    parcel: 'none', // none -> carrying -> done
    parcelTime: 0,
    discovered: new Set(['village']),
    toast: '',
    toastUntil: 0,
    dialogue: null,
  };
}

export function objectiveFor(q) {
  if (q.stage === 'talk-elder') return { text: 'Talk to Elder Maren in Emberwick Village', x: 920, y: 1505 };
  if (q.stage === 'shards') return { text: `Recover the lantern shards (${q.shards}/5) — ride the living wind, reroute on headwinds`, x: null, y: null };
  if (q.stage === 'beacon') return { text: 'Carry the five shards to the Great Beacon, east shore', x: 3180, y: 470 };
  return { text: 'The Beacon burns again — wander free', x: 3180, y: 470 };
}

export const DIALOGUE = {
  elder(q) {
    if (q.stage === 'talk-elder') return [
      'Elder Maren: "A storm shook the Great Beacon and its five lantern shards scattered across the vale."',
      '"Windmill, observatory, falls, ruins and firefly grove — one shard in each. And mind the living wind, child: it turns every half-minute."',
      '"Run with it and your cart and sailboat fly at double speed; fight it and you crawl. Watch the ribbons and the compass — choose your route by the wind."',
      '"Bring all five to Keeper Ivo at the Beacon. Press M for your map; the dotted line is your route."',
      '"And if your cart feels quick, race Wren through the three lantern rings — the arch in the market starts it. Shortcuts beat roads when the wind is yours."',
    ];
    if (q.stage === 'shards') return [`Elder Maren: "You carry ${q.shards} of 5 shards. The map (M) marks the rest."`];
    if (q.stage === 'beacon') return ['Elder Maren: "All five! East, along the coast road, to the Beacon. Hurry before dark."'];
    return ['Elder Maren: "Look at that light. You did the vale proud, lantern-bearer."'];
  },
  baker(q) {
    if (q.parcel === 'none') return ['Pip: "Hot ember-rolls for Keeper Ivo at the Beacon! Take the parcel — deliver it warm for 30 coins."'];
    if (q.parcel === 'carrying') return ['Pip: "East shore, the Great Beacon. Keep those rolls warm! The cart is fastest on roads."'];
    return ['Pip: "Ivo sent word — still warm. You are a marvel."'];
  },
  smith(q) {
    if (q.herbQuest === 'none') return ['Sella: "My quench oil needs glow-herbs from Firefly Grove, north-west of here. Bring me 6 and I will quench your blade."'];
    if (q.herbQuest === 'active') return [`Sella: "Glow-herbs gathered: ${q.herbs}/6. They sparkle in the grove."`];
    return ['Sella: "That blade of yours sings now. Mind the slimes."'];
  },
  miller: () => ['Old Tiller: "Shard? Aye, it lodged by my sails. Take it, and mind the drop — the view is worth it though."'],
  fisher: () => ['Wren: "Boat is yours to borrow — F at the dock. The river runs past the falls; the lake laps the Beacon shore."'],
  keeper(q) {
    if (q.stage === 'beacon') return ['Keeper Ivo: "Five shards, still warm! Step to the Beacon and press E — light her up!"'];
    if (q.stage === 'lit') return ['Keeper Ivo: "She burns brighter than ever. Ships will find the vale tonight."'];
    return [`Keeper Ivo: "The Beacon is dark, friend. ${5 - q.shards} shard(s) still out there in the vale."`];
  },
};
