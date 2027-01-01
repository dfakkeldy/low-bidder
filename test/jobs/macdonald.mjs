// How the tests play the Macdonald Bridge. See test/drive.mjs for what each part is for.
/** Does the next piece fit in what's left of the weekend? A careful player goes by how long the last one took. */
const fits = s => s.fromCut + (s.box ? 0 : 90) < s.spare;
export const careful = { yard: 'full', parts: 'wait', rod: 'slack', pins: 'home', when: 'weekend', cut: s => s.piece > 2 && fits(s) ? 'cut' : 'home', call: 'now', promise: 'plan', pump: 'rent', plate: 'ream', more: 'no', loose: 'back', skin: 'dry', certificate: 'tell' };
export const rushed = { yard: 'none', parts: 'cut', rod: 'pull', pins: 'pull', when: 'night', cut: 'cut', call: 'wait', promise: 'letter', pump: 'send', plate: 'lug', more: 'yes', loose: 'leave', skin: 'wet', certificate: 'sign' };
export const bid = { shut: 5, yard: 'full', box: 'box', spare: 1, margin: 5 };

export function hand(s, hands) {
  const k = s.task, still = { side: 0, hold: false, at: null }; if (!hands) return still;
  if (k.kind === 'splice') {
    if (hands < 0) s.tap({ u: (Math.floor(k.t * 2.5) * 4 % 9 + .5) / 9, v: .5 });                            // All over the place.
    else if ((hands < 1 || s.spare < 15) && k.closed) s.tap(undefined, 'open'); else s.tap();            // Out of time: the road opens, and somebody goes back tomorrow.
    return still;
  }
  if (k.kind === 'unload') return { ...still, hold: hands < 0 || k.reads + k.v * .3 > .5 };
  if (hands < 0) return { ...still, hold: k.standing && Math.abs(k.lean) > 14 ? false : true, side: k.standing && Math.abs(k.lean) > 14 ? -Math.sign(k.lean) : 0 };
  if (k.click > 0) return still;
  // It stops to level when the next joint would make it worse, and rolls straight on when the next one puts it right.
  const b = k.bumps[k.next], lean = k.lean + k.owed;
  if (Math.abs(lean) > (k.gusty ? 8 : b && Math.sign(b.lift) === Math.sign(lean) ? 8 : 18) || k.jack && Math.abs(k.lean) > .5) return k.standing ? { ...still, side: -Math.sign(k.lean) } : still;
  return { ...still, hold: !b || b.at - k.x > .9 || k.v < .65 };
}
export function press(k, keys) {
  if (k.kind === 'splice') { const near = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => k.at[i] === (k.closed ? 1 : 0)).sort((a, b) => Math.abs(a - k.seat) - Math.abs(b - k.seat)); return !near.length || k.want.length ? {} : { tap: [(near[0] + .5) / 9] }; }
  if (k.kind === 'unload') return { hold: k.reads + k.v * .3 > .5 ? 'hold' : '' };
  // On the bridge it's all done on the picture: a finger on the road ahead, over the top of the frame, and then on whichever leg is low. In the yard it's the buttons.
  const onit = k.where === 'bridge' && !keys, roll = onit ? { at: [.3, .8] } : { hold: 'hold' };
  if (onit && k.t < 1.2) return { hold: '' };                                                                 // Until the camera is there.
  if (k.x >= k.long) return roll;                                                                             // Still leaning on it when it's over.
  if (k.click > 0) return { hold: '' };
  if (Math.abs(k.lean + k.owed) > 8 || k.jack && Math.abs(k.lean) > .5) return !k.standing ? { hold: '' } : onit ? { at: [k.lean > 0 ? .17 : .83, .2] } : { hold: k.lean > 0 ? 'left' : 'right', far: Math.abs(k.lean) > 14 };
  const b = k.bumps[k.next]; return !b || b.at - k.x > 1.1 || k.v < .45 ? roll : { hold: '' };
}
export const tasks = ['creep-yard', 'unload', 'creep-bridge', 'splice-3', 'splice-5'];
export const look = { tab: 'sheet', find: /No time given/ };
export const hints = { before: s => !s.answered || s.choice === 'cut' && s.piece === 2, board: /weekend|too long|go(ing)? home|once you|(won.t|not) fit|no (road|turning) back/i, never: /somebody else|tenth piece|a blank|gave D-1|wrote about weekends|ever moved|learn|rehears|practi|nobody has|first time|too long|won.t fit|not enough|another (crew|bridge)|slower|twice|no time given|longer than/i };
export const names = [
  '4dc024088cc3fb4c53c23acad94b2b0f30569e535277fab1fdcb6efbaf66e54c', 'be405b48736082441c0b6fe24f3d2c3630186641175a6f01661501f0f5e3fa04',
  '5a36b0948fb336a71b15b545c6d868426ab0807d03deddc432d34dd55aa45ec4', '1f98a2699eaee73cdec26662fd32f3cd6ae239ac2a627cc41cad96afc0c8e542',
  '9f54ca12e9c98e90c1b3b02c6bfee8a376683ee6bd9659c51a18c8d8865ce00f', '769251b8393559a7f49d2b9e9f83ebc43a233745f40d3281502a9b4a5bbd8924',
  '843e2bce38ed6c0de426d0391427e2b9f765381305a965561ce06c4c9a188e91', '4a5e0aef4257b7b597ec1fed52e695b03a9aa2b7a85ac9a1fc9b846d6616320a',
  'e13a8c1b6eb84d512ac4c427f04a50c1b22232bda6bd6f16a6d19862797195a8', '907f4e40ef71761b3d3cb58353b0c2c18affff286e98db5dd9a1ae85fb1fd23c',
  '8c3bc97b36d17f130bd5dfef659955c2ac02148e5ac4bbea87cddaa8f76405ee', '594d6fdd6a4de05c1f4bc3ec2abdea0a6a3a1cb0f7a491dd1afdd6eac65c6192',
  '41479c67f8ecc0454462291a7392b3c4776f6f2d40fafcc673b3ad332ed1bce6', 'd40d87c6ee6df5824c73a2e27edf988af404e886c33f2279c2a1b7b15acf632a',
  '6e3ecc7ba264b045c0d2007d7dde03ba20bf8fed03bafd8447489d9ce29f6353', '7e16990b37f6b388640e5be252450002c744d2d364948c57083b3b1d0c47876f',
  'd960a6104c2f79fa8a384c95ea9f83cc018ae3b0476ca28fe6ad3f17c7dd6320', '70760e8649b25c1fb694f3a73967470cc6dd38d69666c19e4225ca14fb895743',
  '37e87537910cab4a0208786a6b55381652b40f9d9305c78a0ce721bba9f3df1d', '8569a1bbd6c4306846ca1cdcd73c4c973c5ccdfa3fb4e29cb5d855f452db29f9',
  'b7136e67a6c531ab132a412926b17c58971458dfd8b0dad62ca2ab981becb1f1', '884f3ac477179970a8ff0547ea4c59d09f44224c49699fbdf97a1b617b840033',
  '3bdf2bcce8edd4045c6d9b9f74d476140b128c92516ef699667f452404eb0d8b', 'a6a482cbb5e41dc20c54c2926ae3c9c3ea284a3926439a5d99435c359a0cc728',
  '65244d3d4d24fde35722e0352647b1afb1a7fd45207a49ee04b1ac93bf670326', 'a1ebb2b497eebe1e835ebc53ea83477aa97fa44d72e436858f1e5b73c39c9d7b'];
// Whole names made of everyday words: how many words, and the sha256 of all of them in lower case with one space between.
export const phrases = [
  [2, 'a0a8e06fd86de182ecc1c84a489bae1c453aa8c870c62a1849d4c14d3c59268b'], [2, '095125daf3ccb48e4737dba23ddb62d01aa2007f5cfbac854fc95354489be4a8'],
  [4, 'c5188973f2127006c68c273d904e2272160d05e3b4fd30602d3747f7cc955710'], [3, '058803e7623ddb60b0bec74d71749f8d08044418c64f5866dc07d2d357046b3c'],
  [2, 'a13ac9125ac5a7bb78e509e5ae6c9121ec6d3257d3e7ee42822809fbf3cebe46'], [2, '65949d0380c6e6c8abb14a63cfbe692360437d1d55a38d98d769ee0005e2de62'],
  [2, '38e69a2d7b30a1f543e12725acc7737a3472807c933d09705464db53714a792e'], [2, '0a38c2580c604daaa239d179e9a831efd927added808a4479233174c76bcb14e'],
  [2, '92dbb18731b5031b8a5349b38ca1066d1b87a53dc6dab8133778bb0721e2f6be'], [2, '1df9384c631d7d21ef35f2750b78e9c9a8edcd57faeecb16d7f93bbcc3e00e54'],
  [2, '8030258d697a5b39635f05b14153eb851433bb0e7485ab1eec9fd2729fa17b33'], [2, '8300377c2255a2ee4bf9671ce8a5a10caa141a744ec51aa160adc7cd7d93e96a'],
  [2, 'db09ded46e91f03c6a85ecdda4b54293fe1fad2634fd5979b2ae80a576405b8f'], [3, 'af202eb8df4a4815aae97bacf7770a40c1ba533bc094a9f3baa38751285bf91b'],
  [2, 'b5a03653f251b3c53e1d7e2fa89d382cf507777932b3d53468a1232ec6a8d6c7'], [2, '9536bc5a46ac1bac79e2b7136bc0bb5fbd3a2c703f3be4ce308df764ff0d9082'],
  [2, '8f54aed0409de69a478038b96997fa6fbf3d68273bcadd4db612b3c462ed52c0'], [2, '83ad5cca497f4d620bb3653b6a8cd2e121cea732f8434723df9b3723f23d037f'],
  [2, 'd314f757c2bf9f4c526f4c9b20af01e5db706a0d93b67a45844af8ea324a50f5'], [3, 'c35e7cf8ca11c21cbdeabc66cbb593b71e747b6fd00a60e9bc27c8883c280f7e'],
  [3, '8b0bd278433ab283c6788baf5ce7782822b1ee24646a0cfba2acf76ed168c87f'], [2, '34eab73502ca7a0c813ff75b5afcd22ac883fe16180a89709a51c68cce085ed3'],
  [2, '929fcf8f5ff64869b2706d350babbd0d00d1eada405a316f20951c6046e8e9fa'], [2, 'f1a2230782f80e02ed619c0a402bb024317d7c7bda40495f9b207a5a78ded0fc'],
  [2, '1b1b78fed52e8d81aa4677d660ced972f0a470467db713143dd5f07f9ca8dab5'], [2, 'f80802a714e529f3a9252d5d330abdd84216efa144c6a1d8e54747f097625a58'],
  [3, 'b6ce4643e44aef07f3d92ed010980a01f22d4a79b55feef497aebb3530ab9e84'], [2, '56e88d3a2bd4c50aedcd6ee127b2ae2da332b77d440bd406fe12093c50abb457'],
  [2, 'bfca3ec969a8c6620c398f1a259c172f28c02532f69e8d83bc2620be0147d5e0'], [2, 'd45e63ab02159b4c69864cb5aad7fd7510af81872eea6fc246ce4b5431c9df99'],
  [2, '20dea1b1b3f378fcf9d5a8db4193936eb4b0b5f24e4e8f858780851a0378aebd'], [2, '61ae1fdf79507a95e12f4c2c440354055b57fe9b7965cc2b939101906cfc8f09']];
