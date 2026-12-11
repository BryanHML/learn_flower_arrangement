/* Where the teaching comes from. Page links open the exact page that was read. */
(function () {
  'use strict';
  const OSU = 'https://files.eric.ed.gov/fulltext/ED330809.pdf', ARK = 'https://www.baxtercountymg.com/uploads/8/4/4/5/84459238/principles_of_floral_arrangement.pdf';
  const list = {
    osu: { name: 'Ohio State textbook', kind: 'College textbook', full: 'Floral Design and Marketing, Gary A. Anderson, The Ohio State University, 1988', url: OSU, page: p => `${OSU}#page=${p + (p < 34 ? 14 : 13)}` },
    ark: { name: 'Arkansas manual', kind: 'Adult course manual', full: 'Principles of Floral Arrangement, University of Arkansas Cooperative Extension (Master Gardeners)', url: ARK, page: p => `${ARK}#page=${p}` },
    iowa: { name: 'Iowa State', kind: 'University guide', full: 'How to Create a Floral Arrangement, Iowa State University Extension', url: 'https://yardandgarden.extension.iastate.edu/how-to/how-create-floral-arrangement' },
    neb: { name: 'Nebraska', kind: 'University guide', full: 'Creating Floral Arrangements of Your Own, Nebraska Extension Master Gardeners', url: 'https://preec.unl.edu/news/master-gardeners-creating-floral-arrangements-your-own/' },
    fdi: { name: 'Floral Design Institute', kind: 'Floristry school', full: 'Hand-tied Bouquet Tutorial, Leanne Kesler, Floral Design Institute', url: 'https://floraldesigninstitute.com/flower-school-hand-tied-bouquet-tutorial.html' },
    fdi2: { name: 'Floral Design Institute, spiral lesson', kind: 'Floristry school', full: 'Spiral Hand-tie slideshow, Marisa Perring, Floral Design Institute', url: 'https://www.floraldesigninstitute.com/blogs/flower-school-slideshows/valentines-spiral-hand-tie-slideshow' },
    rev: { name: "Florists' Review", kind: 'Trade magazine', full: "Hand-tied bouquet technique, Amy Balsters, Florists' Review", url: 'https://floristsreview.com/?p=877293' },
    sog: { name: 'Sogetsu teacher', kind: 'Certified ikebana teacher', full: 'Ikebana lesson with Antoinette Drouart, certified Sogetsu teacher, New Hampshire Home', url: 'https://www.nhhomemagazine.com/?p=277' },
    sun: { name: 'Sunset', kind: 'Magazine guide', full: 'Ikebana guide, Sunset', url: 'https://sunset.com/?p=134220' }
  };
  window.Sources = {
    list,
    courses: [
      ['Level 2 Floristry, Doncaster College', 'https://don.ac.uk/courses/dfc00179-level-2-city-and-guilds-diploma-in-floristry/'],
      ['Level 2 Floristry, Reaseheath College', 'https://www.reaseheath.ac.uk/further-education/courses/floristry/level-2-floristry/']
    ]
  };
})();

/* Guided styles. Each step has target spots on the stage; a step is done when
   enough of them hold a stem with the right role.
   ex: [flower, pastel colour, size, bright colour] used to build the finished example.
   from: [source, page or pages]. No "from" means it is a tip we could not trace. */
(function () {
  'use strict';
  const polar = (cx, cy, deg, len) => [Math.round(cx + Math.sin(deg * Math.PI / 180) * len), Math.round(cy - Math.cos(deg * Math.PI / 180) * len)];
  // Ikebana lengths: shin is 1.5 x (dish width + height), soe 3/4 of shin, hikae half of soe.
  // The pin holder sits to one side of the dish, never in the middle.
  const K = [450 + Vases.byId.tray.pin, 828], SHIN = 1.5 * (300 + 52), SOE = SHIN * .75, HIKAE = SOE * .5;

  window.Lessons = [
    {
      id: 'round', name: 'Round', level: 'Start here', vase: 'bowl',
      about: 'A soft dome that looks good from every side. Textbooks call it a mound, and it is a classic table centrepiece.',
      outline: 'M232 668C196 520 290 372 450 372C610 372 704 520 668 668',
      steps: [
        { title: 'Make a leafy frame', roles: ['green'], need: 4, targets: [[236, 610], [312, 468], [450, 402], [588, 468], [664, 610]], ex: [['eucalyptus', 0, .95, 2], ['fern', 1, .9, 2]],
          text: 'Add greenery in a fan around the rim. With real stems, strip every leaf that would sit under water first.', why: 'Greens go in first because they set the shape and size of everything after. They also hide whatever is holding the stems.', from: [['iowa'], ['ark', 1]] },
        { title: 'Place three focal flowers', roles: ['focal'], need: 3, targets: [[444, 506], [352, 590], [536, 598]], ex: [['peony', 0, .95, 0], ['rose', 3, 1.1, 4], ['peony', 2, .88, 1]],
          text: 'Set your biggest blooms in a triangle, low and near the middle, so they break the line of the rim.', why: 'Large, open flowers look heavy. Placed low, they make the whole thing look stable, and the eye goes there first.', from: [['ark', 12], ['ark', 14], ['osu', 39]] },
        { title: 'Fill in with supporting flowers', roles: ['support'], need: 4, targets: [[362, 486], [538, 492], [278, 606], [616, 606], [446, 612]], ex: [['ranunculus', 0, 1, 1], ['ranunculus', 1, 1, 1], ['carnation', 2, .85, 1]],
          text: 'Tuck medium flowers between the big ones. Sink some deeper and let others stand out.', why: 'This in-and-out placing creates depth. When every flower sits at the same level, the design looks flat.', from: [['osu', 39], ['osu', 46], ['iowa']] },
        { title: 'Add a light filler', roles: ['filler'], need: 3, targets: [[392, 418], [514, 418], [282, 520], [622, 524]], ex: [['gyp', 1, .85, 0], ['gyp', 0, .9, 0]],
          text: 'Put small sprays in the gaps and towards the edges.', why: 'Small things belong at the top and edges, large ones low down. Keep the filler inside the dome, because a mass design needs a clear, closed outline.', from: [['ark', 12], ['ark', 11], ['osu', 13]] }
      ]
    },
    {
      id: 'handtied', name: 'Hand-tied', level: 'Start here', vase: 'hand',
      about: 'A bouquet built in your hand. With real stems you lay each one at the same slant and turn the bunch as you go, so they form a spiral. Done well, it stands up by itself.',
      outline: 'M248 590C190 440 300 300 450 300C600 300 710 440 652 590',
      steps: [
        { title: 'Start from the centre', roles: ['focal'], need: 1, targets: [[450, 418]], ex: [['dahlia', 0, 1, 3]],
          text: 'One good bloom, held upright. In real life, strip the leaves from the lower half of every stem before you begin.', why: 'Bare stems slide into the spiral easily, and no leaves end up rotting in the water.', from: [['rev'], ['fdi']] },
        { title: 'Circle it with focal flowers', roles: ['focal', 'support'], need: 4, targets: [[348, 452], [552, 448], [396, 544], [520, 546]], ex: [['rose', 0, 1, 3], ['dahlia', 2, .9, 1], ['dahlia', 3, .85, 2], ['rose', 3, 1, 3]],
          text: 'Add blooms around the middle. If you are right-handed, hold the bunch in your left hand: heads point left, stems point right. Give it a quarter turn after each one.', why: 'Every stem must slant the same way. That is what makes the spiral. Left-handed? Mirror it.', from: [['fdi2'], ['fdi']] },
        { title: 'Weave in texture', roles: ['filler', 'support'], need: 4, targets: [[450, 318], [358, 356], [546, 352], [272, 484], [630, 480]], ex: [['hypericum', 0, .9, 1], ['chamomile', 0, .95, 0], ['hypericum', 3, .8, 3]],
          text: 'Add berries or tiny flowers between and just above the blooms.', why: 'Filler goes in after the main flowers. Flowers at different levels keep the eye moving.', from: [['iowa']] },
        { title: 'Finish with a leafy collar', roles: ['green'], need: 4, targets: [[256, 560], [248, 410], [348, 296], [552, 296], [652, 406], [646, 560]], ex: [['eucalyptus', 0, 1, 1], ['olive', 0, 1, 0]],
          text: 'Circle the outside with greenery, then bind it where your hand was holding it.', why: 'The collar goes on last and frames the flowers. Trim the stems level and tap them on the table: a good spiral stands alone.', from: [['fdi'], ['rev']] }
      ]
    },
    {
      id: 'asym', name: 'Asymmetrical', level: 'A bit harder', vase: 'compote',
      about: 'High on one side, long and low on the other. Its outline is a triangle with three different sides, yet it still feels steady.',
      outline: 'M330 250C300 400 250 500 190 606C300 690 600 720 790 640C640 560 450 470 330 250Z',
      steps: [
        { title: 'Draw three uneven lines', roles: ['green', 'line'], need: 3, targets: [[338, 286], [776, 640], [206, 594]], ex: [['ruscus', 0, 1.2, 0], ['olive', 0, 1.2, 0], ['ruscus', 1, .95, 1]],
          text: 'One tall, one long and low, one short.', why: 'These tips draw a scalene triangle, where every side has a different length. Spikes and leafy branches are the usual way to build it.', from: [['neb'], ['osu', 14]] },
        { title: 'Follow the tall line', roles: ['line', 'green'], need: 2, targets: [[392, 336], [300, 422], [646, 560]], ex: [['snapdragon', 0, 1, 3], ['snapdragon', 2, .9, 2], ['eucalyptus', 0, 1, 1]],
          text: 'Add spikes beside the high point and one towards the low side.', why: 'Repetition creates rhythm. The eye follows a line once something repeats along it.', from: [['ark', 15], ['osu', 44]] },
        { title: 'Weight it low and off-centre', roles: ['focal'], need: 3, targets: [[404, 622], [512, 646], [402, 510]], ex: [['dahlia', 0, 1.05, 0], ['rose', 3, 1.15, 4], ['rose', 1, 1, 2]],
          text: 'Group your focal flowers just above the rim, under the tall side.', why: 'Think of a see-saw. Heavy flowers sit close to the centre, and light ones further out balance them.', from: [['osu', 37], ['ark', 13], ['ark', 14]] },
        { title: 'Lead the eye outwards', roles: ['support'], need: 3, targets: [[594, 618], [670, 634], [314, 590], [364, 430]], ex: [['carnation', 0, 1, 0], ['carnation', 1, .85, 1], ['carnation', 3, 1, 2]],
          text: 'Let the flowers get smaller, and further apart, as they move away from the focal group.', why: 'A steady change in size and spacing gives a smooth path. Even spacing gives the eye nowhere to go.', from: [['osu', 45], ['ark', 16]] },
        { title: 'Soften the edges', roles: ['filler'], need: 2, targets: [[466, 474], [256, 528], [560, 528]], ex: [['gyp', 0, .95, 0], ['gyp', 1, .9, 0]],
          text: 'A few airy sprays, then stop.', why: 'Open spaces matter as much as the flowers. They give the blooms beside them more interest.', from: [['osu', 42], ['ark', 6]] }
      ]
    },
    {
      id: 'ikebana', name: 'Ikebana', level: 'A bit harder', vase: 'tray', ikebana: true,
      about: 'A basic upright moribana, as taught in the Sogetsu school. Three main lines and plenty of empty space, held by a pin holder called a kenzan that sits to one side of the dish. Other schools use different lengths.',
      outline: `M${K}L${polar(...K, -12, SHIN)}M${K}L${polar(...K, -45, SOE)}M${K}L${polar(...K, 75, HIKAE)}`,
      steps: [
        { title: 'Shin, the tallest line', roles: ['line', 'green'], need: 1, targets: [polar(...K, -12, SHIN)], ex: [['cherry', 0, 1.35, 1]],
          text: 'One branch, leaning 10 to 15 degrees to the left.', why: 'Its length is one and a half times the dish width plus its height.', from: [['sog']] },
        { title: 'Soe, the second line', roles: ['line', 'green'], need: 1, targets: [polar(...K, -45, SOE)], ex: [['cherry', 0, 1, 1]],
          text: 'A shorter branch at about 45 degrees, on the same side.', why: 'It is three quarters of shin. Some guides say two thirds, so do not worry about a centimetre or two.', from: [['sog'], ['sun']] },
        { title: 'Hikae, the counterpoint', roles: ['focal', 'support'], need: 1, targets: [polar(...K, 75, HIKAE)], ex: [['peony', 0, .85, 2]],
          text: 'A flower, low and to the right, at about 75 degrees.', why: 'In this style hikae is always a flower. It is half the length of soe.', from: [['sog'], ['sun']] },
        { title: 'Three helpers, then stop', roles: ['focal', 'support', 'green', 'filler'], need: 3, targets: [[K[0] + 28, 704], [K[0] - 84, 738], [K[0] + 100, 792]], ex: [['peony', 1, .72, 2], ['fern', 1, .55, 1], ['ranunculus', 1, .8, 1]],
          text: 'Add three short stems to hide the kenzan.', why: 'The empty space is part of the design, so use these sparingly and keep them short.', from: [['sog'], ['sun']] }
      ]
    }
  ];
})();
