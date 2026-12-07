(function () {
  const MONTH_NAMES = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const MONTH_DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  const PROFESSIONS = {
    baron: {
      id: "baron",
      title: "Cattle baron",
      money: 1600,
      multiplier: 1,
      blurb: "You are traveling on family money and a firm belief that hardship is for other people. The trail has not read your letter of introduction."
    },
    wright: {
      id: "wright",
      title: "Wagonwright",
      money: 800,
      multiplier: 2,
      blurb: "You can talk a wheel back into round and a tongue back into line. Eight hundred dollars, and the only spare part you cannot buy is luck."
    },
    homesteader: {
      id: "homesteader",
      title: "Homesteader",
      money: 400,
      multiplier: 3,
      blurb: "A land grant, four relatives, and four hundred dollars that looked bigger before you met the price of an ox. If you arrive, you will have earned the bragging."
    }
  };

  const MONTHS = {
    3: { name: "March", heat: 0.15, cold: 0.55, blurb: "Northers still have opinions. Rivers run lower. If you reach the desert, it will be merely unfriendly." },
    4: { name: "April", heat: 0.35, cold: 0.22, blurb: "The sensible month. Grass is up, rivers are up, and you will feel briefly clever about both." },
    5: { name: "May", heat: 0.55, cold: 0.1, blurb: "Wildflowers, high water, and the first real heat. A very popular way to get into trouble." },
    6: { name: "June", heat: 0.78, cold: 0.04, blurb: "Hot. Storms in the east, a furnace in the west. Pack water, then pack humility, which weighs nothing and helps." },
    7: { name: "July", heat: 1, cold: 0.02, blurb: "The sun is a creditor with a long memory. Only the well-supplied or the extremely stubborn should find this romantic." }
  };

  const GOODS = [
    { id: "oxen", name: "Oxen", unit: "head", price: 40, step: 1, max: 8, help: "Two will move the wagon. Four is sensible. Six is a luxury the desert will drink." },
    { id: "food", name: "Provisions", unit: "lb", price: 0.2, step: 20, max: 2400, help: "Bacon, flour, beans, and coffee. Five people on meager rations eat ten pounds a day." },
    { id: "barrels", name: "Water barrels", unit: "barrel", price: 12, step: 1, max: 8, help: "Each holds 30 gallons. Between sweet water, this is the whole plot." },
    { id: "bullets", name: "Ammunition", unit: "rounds", price: 0.1, step: 20, max: 400, help: "Deer and javelina pay better than rabbits. You can haul only 100 pounds back from a hunt." },
    { id: "clothing", name: "Clothing", unit: "set", price: 10, step: 1, max: 8, help: "A coat and a hat. A blue norther does not care what month you wrote on the plan." },
    { id: "wheels", name: "Spare wheels", unit: "wheel", price: 10, step: 1, max: 4, help: "The wheel is always fine. The person under it is the variable." },
    { id: "axles", name: "Spare axles", unit: "axle", price: 10, step: 1, max: 4, help: "When an axle goes, the road becomes a place you live." },
    { id: "tongues", name: "Spare tongues", unit: "tongue", price: 10, step: 1, max: 4, help: "The tongue is the pole the oxen pull by. Wasps have been known to rent one." },
    { id: "medicine", name: "Medicine kits", unit: "kit", price: 18, step: 1, max: 6, help: "Quinine, bitters, and a voice that sounds like it has seen this before." },
    { id: "herd", name: "Longhorn yearlings", unit: "head", price: 16, step: 1, max: 10, help: "Worth money in El Paso. They drink, they spook, and they take remarks personally." }
  ];

  const PACES = {
    easy: { id: "easy", label: "Easy", miles: 14, health: 0.8, ox: 1.1, water: 0, food: 0, blurb: "The oxen approve. The calendar is less impressed." },
    steady: { id: "steady", label: "Steady", miles: 20, health: 0, ox: 0, water: 0.06, food: 0, blurb: "A working pace. You cover ground and keep your name." },
    grueling: { id: "grueling", label: "Grueling", miles: 27, health: -2.5, ox: -3.4, water: 0.26, food: 0.2, blurb: "You can hurry Texas. Texas keeps the receipt." }
  };

  const RATIONS = {
    filling: { id: "filling", label: "Filling", pounds: 3, health: 1.4, blurb: "Three pounds a person. Spirits up, sacks down." },
    meager: { id: "meager", label: "Meager", pounds: 2, health: 0, blurb: "Two pounds. Nobody writes home about it." },
    bare: { id: "bare", label: "Bare bones", pounds: 1, health: -2.7, blurb: "One pound, and a full set of opinions." }
  };

  const DEATHS = {
    dysentery: { title: "Dysentery", shout: "A Texas creek that was mostly cow", line: "died of dysentery after trusting a creek that was mostly cow and a little ambition." },
    heatstroke: { title: "Heatstroke", shout: "Announcing they were just a little warm", line: "died of heatstroke after announcing they were just a little warm. It was Texas. Texas heard them." },
    thirst: { title: "Thirst", shout: "Thirst, in a state with a river and a gulf", line: "died of thirst in a state famous for a river, a gulf, and not sharing either of them in time." },
    starvation: { title: "An empty sack", shout: "An empty flour sack beside other people’s cows", line: "died of an empty flour sack and a firm opinion about cows that were not theirs." },
    rattler: { title: "Rattlesnake", shout: "A rattlesnake who was here first and said so", line: "died of a rattlesnake who was here first, said so from the grass, and collected." },
    showoff: { title: "Watch this", shout: "The words “watch this,” spoken at a rattler", line: "died of saying “watch this” within earshot of a rattler who took it as an invitation." },
    scorpion: { title: "Scorpion", shout: "The scorpion who had already leased the boot", line: "died of the scorpion in their boot. The boot was leased. The ankle was the late fee." },
    centipede: { title: "Centipede", shout: "A centipede with a prior claim on the bedroll", line: "died of a centipede who wanted the bedroll more and won on the number of legs." },
    anthill: { title: "An ant bed", shout: "A harvester-ant bed that called a quorum", line: "died of a harvester-ant bed. They called it “just some ants” right up until the vote." },
    chiggers: { title: "Chiggers", shout: "Chiggers, who also handled the funeral", line: "died of chiggers. The service was well attended, mostly from the waist down." },
    bullnettle: { title: "Bull nettle", shout: "A bull nettle grabbed with the whole personality", line: "died of grabbing a bull nettle with confidence, which is the grip a bull nettle prefers." },
    pricklypear: { title: "Prickly pear", shout: "A prickly pear, eaten like a Hill Country apple", line: "died of a prickly pear they tried to eat the way a person eats an apple. The pear had notes." },
    mesquite: { title: "Mesquite", shout: "Mesquite, one thorn and then the rest of the tree", line: "died of mesquite, one thorn at a time, which is the only speed mesquite has ever owned." },
    norther: { title: "Blue norther", shout: "A blue norther that found them in shirtsleeves", line: "died of a blue norther that arrived in shirtsleeves weather and left with the eulogy." },
    flashflood: { title: "Flash flood", shout: "A dry creek they had called a ditch", line: "died of a dry creek they had called a ditch twenty minutes before it became a river." },
    brazos: { title: "The Brazos bottom", shout: "The Brazos bottom, which keeps what it likes", line: "died of the Brazos bottom, which keeps what it likes, and liked them more than the wagon." },
    pecos: { title: "The Pecos", shout: "The Pecos, a rumor that bites", line: "died of the Pecos, a river made of alkali, old skulls, and poor sportsmanship." },
    trinity: { title: "The Trinity", shout: "The Trinity, tea-colored and full of opinions", line: "died of the Trinity bottom, which is tea, mosquitoes, and a bad idea you can drown in." },
    concho: { title: "The Concho", shout: "The Concho, which looked polite from the bank", line: "died of the Concho, a river that looked polite from the bank and was not, once introduced." },
    rio: { title: "The Rio Grande", shout: "The Rio Grande, brown as coffee you would send back", line: "died of the Rio Grande, which is wide, silty, and uninterested in your plan to stay dry." },
    stampede: { title: "Stampede", shout: "Yelling encouragement at a longhorn", line: "died of a stampede they personally started by yelling encouragement at a longhorn." },
    longhorn: { title: "A longhorn", shout: "A longhorn’s personal space, which includes the next county", line: "died of standing in a longhorn’s personal space, which starts at the horns and ends in the next county." },
    mule: { title: "A mule", shout: "A mule who had already reviewed Texas and found it long", line: "died of a mule who had heard enough about the heat and delivered the review to the chest." },
    javelina: { title: "A javelina", shout: "Explaining “our bacon” to a javelina", line: "died of explaining “our bacon” to a javelina. The javelina understood bacon and declined the rest." },
    armadillo: { title: "An armadillo hole", shout: "An armadillo hole, ridiculous and extremely Texas", line: "died of an armadillo hole. The armadillo was elsewhere, not taking questions." },
    tornado: { title: "Tornado", shout: "A tornado that had already leased the section", line: "died of a tornado that already had the section under lease and did not want a roommate." },
    lightning: { title: "Lightning", shout: "Being the tallest idea on a flat piece of Texas", line: "died of being the tallest idea on a flat piece of Texas. The sky preferred a shorter meeting." },
    ague: { title: "The ague", shout: "The ague, East Texas’s oldest hospitality", line: "died of the ague, which the pines have been offering since before the town had a name." },
    cholera: { title: "Bad water", shout: "Saying “I’ve drunk worse” at the Pecos", line: "died of bad water and the sentence “I’ve drunk worse,” which the Pecos took as a challenge." },
    dust: { title: "Dust", shout: "Dust, the official condiment of West Texas", line: "died of dust. It was in the beans, the coffee, the hymn, and finally the lungs." },
    yellowjacket: { title: "Yellowjackets", shout: "Yellowjackets who had furnished that mesquite", line: "died of yellowjackets who were using a mesquite as a parlor and did not appreciate company." },
    brisket: { title: "Brisket", shout: "Brisket, which is how a Texan hopes to go", line: "died of brisket at a post that did not believe in a modest plate or a second opinion." },
    chili: { title: "Chili", shout: "A bowl of chili measured by destiny, not spoons", line: "died of a chili cook who measured by destiny, pride, and whatever was in the jar." },
    sun: { title: "The sun", shout: "The sun over a county that had run out of shade", line: "died of the sun, which does not take meetings, does not do credit, and owns the afternoon." },
    pride: { title: "Directions", shout: "Refusing to ask which way was west of the Pecos", line: "died of refusing to ask for directions in a desert that was happy to wait them out." },
    wheel: { title: "A wagon wheel", shout: "A wagon wheel, which is fine", line: "died under a wagon wheel on a Texas road that did not need the help. The wheel is fine." },
    feralhog: { title: "A feral hog", shout: "A feral hog who rejected the whole idea of a campsite", line: "died of a feral hog who believed the campsite was a suggestion and the bacon was policy." },
    cactus: { title: "A thorn, later", shout: "A prickly-pear thorn saved for after lunch", line: "died of a prickly-pear thorn they were going to deal with after lunch. Lunch did not get a vote." },
    wasp: { title: "Wasps", shout: "Red wasps running a going concern in the wagon tongue", line: "died of red wasps who had incorporated inside the wagon tongue and declined eviction." },
    mirage: { title: "A mirage", shout: "A mercantile that was only heat and a cruel porch", line: "died chasing a mercantile that turned out to be heat, distance, and West Texas architecture." },
    stocktank: { title: "A stock tank", shout: "A stock tank promoted to “spring” without a vote", line: "died of a stock tank they promoted to a spring. The cattle had already voted no." },
    branding: { title: "A branding iron", shout: "A branding iron held like a theory", line: "died of a branding iron held the way a person holds a theory. The iron was more sure of itself." },
    pecans: { title: "A pecan limb", shout: "A pecan limb shaken from directly underneath", line: "died of a pecan limb they shook from directly underneath, an East Texas tradition and a mistake." },
    mosquito: { title: "Mosquitoes", shout: "Mosquitoes with a prior claim on the Trinity", line: "died of mosquitoes who filed on the Trinity bottom and then, generously, on them." },
    exhaustion: { title: "A grueling pace", shout: "A grueling pace, and the belief Texas could be hurried", line: "died of a grueling pace and the belief that Texas could be hurried. Texas kept the receipt." },
    winter: { title: "A norther", shout: "A blue norther that did not check the calendar", line: "died of a blue norther that showed up unscheduled, and of meeting it on purpose in the wrong clothes." },
    oxless: { title: "On foot", shout: "Being on foot in Texas", line: "died of being on foot in Texas, with a wagon that had become furniture and a very large horizon." },
    river: { title: "The crossing", shout: "“How hard can a Texas river be,” spoken at the river", line: "died of the phrase “how hard can a river be,” spoken where the river could hear it." },
    coffee: { title: "Cowboy coffee", shout: "Cowboy coffee that could have branded a calf", line: "died of cowboy coffee boiled until it could have re-shoed an ox and branded the calf." }
  };

  const AILMENTS = {
    stomach: { name: "a dissenting stomach", death: "dysentery", daily: 7, restNeed: 4 },
    ague: { name: "the ague", death: "ague", daily: 6, restNeed: 5 },
    heat: { name: "too much sun", death: "heatstroke", daily: 9, restNeed: 3 },
    bite: { name: "a bite going colorful", death: "rattler", daily: 11, restNeed: 4 },
    chill: { name: "a norther in the lungs", death: "norther", daily: 7, restNeed: 4 },
    thorn: { name: "a thorn saved for later", death: "cactus", daily: 5, restNeed: 3 },
    chili: { name: "a chili-related emergency", death: "chili", daily: 8, restNeed: 2 },
    anthill: { name: "opinions from an ant bed", death: "anthill", daily: 6, restNeed: 3 }
  };

  const LANDMARKS = [
    { id: "jefferson", name: "Jefferson", mile: 0, lat: 32.76, lon: -94.35, kind: "town", place: "piney", road: "piney", water: "sweet", store: true,
      text: "Jefferson smells like cotton, coffee, and a bayou that still thinks it is the main road. Mrs. Pell has your money. West of here the country gets quieter and much worse at sharing water." },
    { id: "nacogdoches", name: "Nacogdoches", mile: 95, lat: 31.6, lon: -94.66, kind: "town", place: "piney", road: "piney", water: "sweet", store: true,
      text: "An old Caddo place, then a Spanish town, now a store that prices flour according to how far you still have to go. The pines are doing their best. They do not follow you to the plains." },
    { id: "crockett", name: "Crockett", mile: 170, lat: 31.32, lon: -95.46, kind: "town", place: "piney", road: "piney", water: "sweet", store: true,
      text: "A courthouse town in the pines. Someone offers peaches that will not survive the week. You eat them in the correct order, which is now." },
    { id: "trinity", name: "The Trinity", mile: 220, lat: 31.35, lon: -95.9, kind: "river", place: "piney", road: "prairie", water: "sweet",
      text: "The Trinity is the color of tea and full of mosquitoes with a work ethic. Cross it, and the pines begin to give up.",
      river: { name: "The Trinity", death: "trinity", ferry: true, ferryCost: 5, depth: { 3: 0.38, 4: 0.52, 5: 0.78, 6: 0.6, 7: 0.42 },
        blurb: "Reddish, wide, and popular with insects. A ferry will take the argument out of it." } },
    { id: "waco", name: "Waco Bridge", mile: 330, lat: 31.55, lon: -97.15, kind: "bridge", place: "prairie", road: "prairie", water: "sweet", store: true,
      text: "The suspension bridge has been up since January of 1870. It sways, it charges a toll, and it is still smarter than the Brazos. The town will sell you beans at a price that includes the view.",
      river: { name: "The Brazos", death: "brazos", bridge: true, toll: 6, depth: { 3: 0.48, 4: 0.66, 5: 0.95, 6: 0.72, 7: 0.5 },
        blurb: "The bridge is the civilized answer. Fording is a conversation with the bottom." } },
    { id: "comanche", name: "Comanche", mile: 430, lat: 31.9, lon: -98.6, kind: "town", place: "prairie", road: "plains", water: "sweet", store: true,
      text: "The cross timbers are breaking into grass and opinion. This is a good place to buy whatever you forgot while you were still charming." },
    { id: "buffalogap", name: "Buffalo Gap", mile: 520, lat: 32.28, lon: -99.7, kind: "pass", place: "plains", road: "plains", water: "limited",
      text: "A notch in the Callahan Divide where the wind practices. Buffalo came through when there were buffalo enough to name a gap. The wind stayed on." },
    { id: "concho", name: "Fort Concho", mile: 600, lat: 31.45, lon: -100.44, kind: "fort", place: "plains", road: "plains", water: "sweet", store: true,
      text: "The Concho runs clear enough to count your bad decisions in. The fort sells beans at a price that knows you are about to need them.",
      river: { name: "The Concho", death: "concho", ferry: true, ferryCost: 4, depth: { 3: 0.3, 4: 0.38, 5: 0.55, 6: 0.4, 7: 0.32 },
        blurb: "A gentler river than the ones with reputations. Gentler is not the same as harmless." } },
    { id: "centralia", name: "Centralia Draw", mile: 675, lat: 31.28, lon: -101.5, kind: "spring", place: "plains", road: "desert", water: "sweet",
      text: "Fill every barrel. Past this draw the road is a dry joke told slowly. The next famous water is the Pecos, and the Pecos is a trap that learned to be a river." },
    { id: "horsehead", name: "Horsehead Crossing", mile: 755, lat: 31.24, lon: -102.48, kind: "river", place: "desert", road: "desert", water: "bad",
      text: "Skulls in the mesquite, left as a review of this ford. The banks are a kind of glue. Animals that drink here often do not continue the conversation. You can cross. You should not fill the barrels and call it a plan.",
      river: { name: "The Pecos", death: "pecos", nasty: true, depth: { 3: 0.5, 4: 0.48, 5: 0.46, 6: 0.42, 7: 0.4 },
        blurb: "Shallow, filthy, and full of places that eat wheels. There is no ferry. There never was." } },
    { id: "springs", name: "Comanche Springs", mile: 825, lat: 30.89, lon: -102.88, kind: "spring", place: "desert", road: "desert", water: "sweet", store: true,
      text: "Water this sure was known long before the fort, the road, or your plan. Fort Stockton is here because the spring is here. Drink, fill the barrels, and skip the part where you waste any showing off." },
    { id: "davis", name: "Fort Davis", mile: 910, lat: 30.59, lon: -103.89, kind: "fort", place: "mountains", road: "mountains", water: "sweet", store: true,
      text: "The Davis Mountains cool your head and raise your hopes, which is how mountains get you. Limpia Creek is a gift. The desert past the foothills has not resigned." },
    { id: "barrel", name: "Barrel Springs", mile: 975, lat: 30.98, lon: -104.55, kind: "spring", place: "desert", road: "desert", water: "limited",
      text: "The spring fills a barrel and then considers its work done. So should you. El Paso is still a story you have not finished paying for." },
    { id: "quitman", name: "Fort Quitman", mile: 1060, lat: 31.05, lon: -105.6, kind: "ruin", place: "rio", road: "rio", water: "silty",
      text: "What is left of the fort watches the Rio Grande go by, brown as coffee you would send back. Follow the river. Do not romanticize it. It is water, and today that is enough.",
      river: { name: "The Rio Grande", death: "rio", ferry: true, ferryCost: 7, depth: { 3: 0.5, 4: 0.55, 5: 0.62, 6: 0.52, 7: 0.48 },
        blurb: "Wide, slow, and silty. A ferry is dull. Dull is a virtue in a river." } },
    { id: "elpaso", name: "El Paso", mile: 1160, lat: 31.76, lon: -106.49, kind: "end", place: "rio", road: "rio", water: "sweet",
      text: "El Paso. The river is the color of coffee you are not going to send back, the town is awake, and you are, against the available evidence, here." }
  ];

  const SEED_GRAVES = [
    { name: "Cal Fowler", deathId: "norther", mile: 62, date: "March 18, 1869" },
    { name: "Nell Sharp", deathId: "mule", mile: 148, date: "March 30, 1868" },
    { name: "Inez Crowe", deathId: "anthill", mile: 188, date: "June 3, 1866" },
    { name: "Cora Diaz", deathId: "flashflood", mile: 268, date: "May 16, 1869" },
    { name: "Nessie Bramble", deathId: "brazos", mile: 352, date: "May 2, 1870" },
    { name: "Sam Tully", deathId: "armadillo", mile: 448, date: "April 2, 1868" },
    { name: "Ada Voss", deathId: "showoff", mile: 528, date: "April 9, 1867" },
    { name: "Booker Lane", deathId: "brisket", mile: 610, date: "April 19, 1870" },
    { name: "the Beedle cousins", deathId: "thirst", mile: 790, date: "July 20, 1870" },
    { name: "Pilar Soto", deathId: "javelina", mile: 710, date: "April 14, 1869" },
    { name: "Juniper Holt", deathId: "pecos", mile: 768, date: "May 28, 1869" },
    { name: "Tom Patt", deathId: "scorpion", mile: 860, date: "June 11, 1868" },
    { name: "Augustine Fry", deathId: "dust", mile: 940, date: "June 2, 1868" },
    { name: "Whit Calder", deathId: "heatstroke", mile: 1004, date: "July 8, 1870" },
    { name: "Ruth Pell", deathId: "mirage", mile: 1090, date: "June 22, 1867" },
    { name: "Obed Marsh", deathId: "coffee", mile: 1124, date: "August 1, 1869" }
  ];

  const ANIMALS = [
    { id: "rabbit", name: "jackrabbit", meat: 3, speed: 210, w: 46, h: 28, biomes: ["piney", "prairie", "plains", "desert", "mountains", "rio"], weight: 5 },
    { id: "turkey", name: "wild turkey", meat: 8, speed: 120, w: 52, h: 40, biomes: ["piney", "prairie", "mountains"], weight: 3 },
    { id: "deer", name: "white-tailed deer", meat: 52, speed: 150, w: 96, h: 72, biomes: ["piney", "prairie", "mountains", "plains"], weight: 3 },
    { id: "prong", name: "pronghorn", meat: 42, speed: 250, w: 88, h: 64, biomes: ["prairie", "plains", "desert"], weight: 2 },
    { id: "javelina", name: "javelina", meat: 30, speed: 130, w: 78, h: 44, biomes: ["plains", "desert", "rio"], weight: 3 },
    { id: "hog", name: "feral hog", meat: 36, speed: 100, w: 86, h: 50, biomes: ["piney", "prairie"], weight: 2 },
    { id: "bison", name: "bison", meat: 100, speed: 70, w: 140, h: 86, biomes: ["prairie", "plains"], weight: 1 }
  ];

  function emptyCart() {
    const cart = {};
    GOODS.forEach((item) => { cart[item.id] = 0; });
    return cart;
  }

  function cartCost(cart, mult) {
    const m = mult || 1;
    return GOODS.reduce((sum, item) => sum + (cart[item.id] || 0) * item.price * m, 0);
  }

  function pellRemark(cart) {
    const oxen = cart.oxen || 0;
    const barrels = cart.barrels || 0;
    const food = cart.food || 0;
    if (oxen < 2) return "Two oxen is the minimum the wagon will even discuss.";
    if (oxen === 2) return "Two oxen. A hopeful number. Hope is not a spare axle, but it is what you have.";
    if (barrels < 2) return "Buy more barrels. West of the Concho the plot is water, and you are underdressed for it.";
    if (barrels < 4) return "Four barrels is the number people quote after they have seen the Pecos. You are allowed to learn it here, cheaper.";
    if (food < 400) return "That sack is a suggestion. Hunt often, or put more bacon on the counter.";
    if (food >= 800 && barrels >= 4 && oxen >= 4) return "You are as ready as Jefferson can make a person. The rest is the country.";
    return "A respectable outfit. The trail will still offer notes.";
  }

  const EVENTS = [
    { id: "mockingbird", w: 4, places: ["piney", "prairie", "plains", "mountains"], halt: false,
      resolve(g) { return { halt: false, text: `A mockingbird has learned ${g.party[0].name}'s name and is using it incorrectly.` }; } },
    { id: "escort", w: 3, places: ["prairie", "plains"], halt: false,
      resolve() { return { halt: false, text: "A longhorn follows the wagon for an hour, decides you are not interesting, and leaves. This is the best possible review." }; } },
    { id: "roadrunner", w: 3, places: ["desert", "plains"], halt: false,
      resolve() { return { halt: false, text: "A roadrunner crosses in front of the oxen, looks briefly in charge of the whole operation, and vanishes into the brush." }; } },
    { id: "bluebonnets", w: 2, places: ["prairie"], when: (g) => g.month <= 4, halt: false,
      resolve(g, fx) { fx.healAll(3); return { halt: false, text: "Bluebonnets are out, thick as a rumor. Even the oxen look briefly like they chose this." }; } },
    { id: "oldroad", w: 2, halt: false,
      resolve() { return { halt: false, text: "You cross country people have been walking since long before this road. The road is the new part. The travel is not." }; } },
    { id: "pecans", w: 2, places: ["piney", "prairie"], halt: false,
      resolve(g, fx) {
        if (fx.chance(0.12)) {
          const grave = fx.kill("pecans");
          return { halt: true, grave, title: "A pecan limb", text: grave ? `${grave.name} shook a pecan limb from directly underneath. The limb had asked them not to.` : "A limb declines." };
        }
        fx.gain("food", 20);
        return { halt: false, text: "A pecan tree offers a small, greasy mercy. You take twenty pounds of it and do not stand under the limb." };
      } },
    { id: "ants", w: 3, places: ["piney", "prairie", "plains"], halt: true,
      resolve(g, fx) {
        const lost = fx.loseFood(fx.irange(25, 70));
        if (fx.chance(0.18)) fx.infect("anthill");
        if (fx.chance(0.05)) {
          const grave = fx.kill("anthill");
          return { halt: true, grave, title: "An ant bed", text: `${grave.name} sat down in the wrong circle of dirt. The quorum was already in session.` };
        }
        return { halt: true, title: "An ant bed", text: `Harvester ants found the flour and adjourned with ${lost} pounds. They were extremely organized.` };
      } },
    { id: "wheel", w: 3, halt: true,
      resolve(g, fx) {
        const had = g.wheels;
        const line = fx.breakPart("wheels", "wheel");
        if (had <= 0 && g.profession !== "wright" && fx.chance(0.1)) {
          const grave = fx.kill("wheel");
          return { halt: true, grave, title: "The wheel", text: `${line} ${grave.name} was under it at the wrong moment. The wheel is fine.` };
        }
        return { halt: true, title: "The wheel", text: line };
      } },
    { id: "axle", w: 2, halt: true,
      resolve(g, fx) { return { halt: true, title: "The axle", text: fx.breakPart("axles", "axle") }; } },
    { id: "tongue", w: 2, halt: true,
      resolve(g, fx) { return { halt: true, title: "The tongue", text: fx.breakPart("tongues", "tongue") }; } },
    { id: "wasps", w: 2, places: ["piney", "prairie", "plains"], halt: true,
      resolve(g, fx) {
        fx.hurtAll(4);
        if (fx.chance(0.08)) {
          const grave = fx.kill("wasp");
          return { halt: true, grave, title: "A going concern", text: `Wasps had leased the wagon tongue. ${grave.name} served notice in person, which the wasps declined.` };
        }
        fx.hold(1, "Smoking wasps out of the tongue.");
        return { halt: true, title: "A going concern", text: "A wasp nest has been running a small business inside the wagon tongue. You lose a day and a little dignity evicting them." };
      } },
    { id: "thief", w: 2, halt: true,
      resolve(g, fx) {
        const lost = fx.loseFood(fx.irange(30, 80));
        return { halt: true, title: "Night business", text: `Someone with quiet boots and a flexible conscience leaves with ${lost} pounds of food. They did not leave a receipt.` };
      } },
    { id: "lost", w: 2, places: ["piney", "plains", "desert"], halt: true,
      resolve(g, fx) {
        const back = fx.irange(8, 22);
        fx.loseMiles(back);
        if (fx.biome() === "desert" && fx.chance(0.08)) {
          const grave = fx.kill("pride");
          return { halt: true, grave, title: "A disagreement about west", text: `${grave.name} refused to ask which way was west. The desert, which knew, did not interrupt.` };
        }
        return { halt: true, title: "Brush", text: `The road disappears into brush and certainty. You lose ${back} miles finding the version of west you had before.` };
      } },
    { id: "gully", w: 3, places: ["piney", "prairie"], halt: true,
      resolve(g, fx) {
        fx.hold(1, "Waiting out a gullywasher.");
        fx.fill("sweet");
        if (fx.chance(0.06)) {
          const grave = fx.kill("flashflood");
          return { halt: true, grave, title: "A ditch", text: `${grave.name} called a creek a ditch. Twenty minutes later the ditch had an opinion and a current.` };
        }
        return { halt: true, title: "A gullywasher", text: "A gullywasher fills every barrel and also your boots. You lose a day and gain a respect for low places." };
      } },
    { id: "duststorm", w: 3, places: ["desert", "plains", "rio"], halt: true,
      resolve(g, fx) {
        fx.hold(1, "Sitting out a dust storm.");
        fx.loseWater(fx.irange(6, 16));
        fx.hurtAll(3);
        if (fx.chance(0.05)) {
          const grave = fx.kill("dust");
          return { halt: true, grave, title: "Dust", text: `${grave.name} breathed in a county. The eulogy, when you attempt it, also contains dust.` };
        }
        return { halt: true, title: "Dust", text: "The air becomes a solid with ambitions. You wait it out and then eat a meal that crunches, which the beans were not supposed to do." };
      } },
    { id: "norther", w: 3, when: (g) => g.month <= 4 || g.month >= 11 || g.weather === "cool" || g.weather === "a blue norther", halt: true,
      resolve(g, fx) {
        g.weather = "a blue norther";
        const unprotected = Math.max(0, fx.livingCount() - g.clothing);
        if (unprotected > 0) {
          fx.hurtAll(3);
          fx.infect("chill");
        }
        fx.hold(1, "Hunkered down in a blue norther.");
        return { halt: true, title: "A blue norther", text: unprotected > 0
          ? "A blue norther drops the sky on you. Coats run out before people do. Someone is going to mention this with their lungs."
          : "A blue norther arrives with opinions. The coats hold. You lose a day and keep your fingers." };
      } },
    { id: "mud", w: 2, places: ["piney", "prairie"], when: (g) => g.month <= 5, halt: true,
      resolve(g) {
        return { halt: true, title: "Mud to the axles", text: "The road has become a pudding. The wagon is in it, and the pudding seems pleased.",
          choices: [
            { id: "pay", label: "Pay $12 for a pull", enabled: g.money >= 12, apply(game, fx) { game.money = Math.round((game.money - 12) * 100) / 100; return { text: "A team with better judgment hauls you out. Twelve dollars leaves with them." }; } },
            { id: "dig", label: "Dig for two days", enabled: true, apply(game, fx) { fx.hold(2, "Digging the wagon out of a pudding."); fx.hurtAll(3); return { text: "You dig. The mud keeps a little of your optimism and two days." }; } }
          ] };
      } },
    { id: "stray", w: 1, halt: true,
      resolve(g, fx) {
        if (g.oxen >= 8 || fx.chance(0.35)) return { halt: false, text: "You think you see a stray ox. It is a bush with confidence." };
        fx.gain("oxen", 1);
        g.oxHealth = Math.max(g.oxHealth, 70);
        return { halt: true, title: "An extra ox", text: "An ox of uncertain paperwork joins the team. You do not ask where it was going. Neither does the ox." };
      } },
    { id: "tank", w: 2, places: ["plains", "desert"], halt: true,
      resolve() {
        return { halt: true, title: "A stock tank", text: "A stock tank sits in the brush, green at the edges. Someone in the party has already called it a spring.",
          choices: [
            { id: "pass", label: "Leave it to the cattle who invented it", enabled: true, apply() { return { text: "You leave the tank alone. The cattle, wherever they are, may thank you later." }; } },
            { id: "drink", label: "Fill the barrels anyway", enabled: true, apply(game, fx) {
              fx.fill("sweet");
              if (fx.chance(0.45)) fx.infect("stomach");
              if (fx.chance(0.07)) {
                const grave = fx.kill("stocktank");
                return { grave, text: `${grave.name} promoted a stock tank to a spring without a vote. The minutes of that meeting are final.` };
              }
              return { text: "You fill every barrel. The water tastes like a penny and a decision." };
            } }
          ] };
      } },
    { id: "scorpion", w: 2, places: ["desert", "plains", "rio"], halt: true,
      resolve(g, fx) {
        const who = fx.hurtOne(8, "scorpion");
        if (fx.chance(0.22)) fx.infect("bite");
        if (who && fx.chance(0.07)) {
          const grave = fx.kill("scorpion");
          return { halt: true, grave, title: "The boot", text: `${grave.name} put on a boot that was already occupied. The tenant objected in writing, on the ankle.` };
        }
        return { halt: true, title: "The boot", text: `${who ? who.name : "Someone"} shakes a scorpion out of a boot. Everyone becomes a person who checks boots. This is growth.` };
      } },
    { id: "centipede", w: 1, places: ["piney", "prairie", "plains", "desert"], halt: true,
      resolve(g, fx) {
        const who = fx.hurtOne(7, "centipede");
        if (who && fx.chance(0.06)) {
          const grave = fx.kill("centipede");
          return { halt: true, grave, title: "The bedroll", text: `${grave.name} shared a bedroll with a centipede who wanted it more. The negotiation was loud and brief.` };
        }
        return { halt: true, title: "The bedroll", text: `${who ? who.name : "Someone"} and a centipede attempt to use the same bedroll. The centipede leaves, which is the best available outcome.` };
      } },
    { id: "chiggers", w: 2, places: ["piney", "prairie"], halt: true,
      resolve(g, fx) {
        fx.hurtAll(3);
        if (fx.chance(0.04)) {
          const grave = fx.kill("chiggers");
          return { halt: true, grave, title: "Chiggers", text: `${grave.name} has been voted on by chiggers. The vote was unanimous and extremely local.` };
        }
        return { halt: true, title: "Chiggers", text: "You camp in the wrong grass. By morning the party is speaking in scratches. The chiggers are not sorry." };
      } },
    { id: "nettle", w: 1, places: ["prairie", "plains", "piney"], halt: true,
      resolve(g, fx) {
        const who = fx.hurtOne(6, "bullnettle");
        if (fx.chance(0.35)) fx.infect("thorn");
        if (who && fx.chance(0.05)) {
          const grave = fx.kill("bullnettle");
          return { halt: true, grave, title: "Confidence", text: `${grave.name} grabbed a bull nettle with their whole personality. The nettle was ready for that.` };
        }
        return { halt: true, title: "Confidence", text: `${who ? who.name : "Someone"} grabs a bull nettle the way a person grabs a fact they like. The correction is immediate.` };
      } },
    { id: "mesquite", w: 2, places: ["plains", "desert", "prairie"], halt: false,
      resolve(g, fx) {
        fx.hurtOne(4, "mesquite");
        if (fx.chance(0.04)) {
          const grave = fx.kill("mesquite");
          return { halt: true, grave, title: "Mesquite", text: `${grave.name} lost a long argument with mesquite. Mesquite does not get tired.` };
        }
        return { halt: false, text: "Mesquite collects a small tax in blood and cloth. You pay it, because the mesquite is not in a hurry and you are." };
      } },
    { id: "stampede", w: 2, when: (g) => g.herd > 0, halt: true,
      resolve(g, fx) {
        const lost = Math.min(g.herd, fx.irange(1, 2));
        g.herd -= lost;
        if (fx.chance(0.1)) {
          const grave = fx.kill("stampede");
          return { halt: true, grave, title: "Encouragement", text: `${grave.name} yelled something encouraging at a longhorn. The herd took it as instructions. ${lost} yearling${lost > 1 ? "s are" : " is"} gone, and so is ${grave.name}.` };
        }
        return { halt: true, title: "A misunderstanding", text: `Something spooks the yearlings. ${lost} of them choose a different future. The rest stay, looking innocent, which is a lie.` };
      } },
    { id: "yeehaw", w: 1, when: (g) => g.herd > 1, halt: true,
      resolve(g, fx) {
        if (fx.chance(0.5)) {
          g.herd = Math.max(0, g.herd - 1);
          return { halt: true, title: "A word", text: "Someone says “yeehaw” without irony. A yearling leaves to be with people who have indoor voices." };
        }
        const grave = fx.kill("longhorn");
        return { halt: true, grave, title: "Personal space", text: `${grave.name} stood in a longhorn’s personal space, which extends to the horizon and also six inches behind ${grave.name}.` };
      } },
    { id: "branding", w: 1, when: (g) => g.herd > 0, halt: true,
      resolve(g, fx) {
        if (fx.chance(0.12)) {
          const grave = fx.kill("branding");
          return { halt: true, grave, title: "A theory", text: `${grave.name} held a branding iron the way a person holds a theory. The iron was more sure of itself.` };
        }
        fx.hurtOne(5);
        return { halt: true, title: "A theory", text: "Someone practices a brand on a piece of leather and then, briefly, on the air too near their own leg. Lesson delivered." };
      } },
    { id: "cache", w: 2, halt: true,
      resolve(g, fx) {
        const gain = fx.irange(30, 80);
        fx.gain("food", gain);
        return { halt: true, title: "A cache", text: `You find a cache some earlier traveler hid and then, apparently, stopped needing. ${gain} pounds. You say a short thanks to nobody in particular and eat.` };
      } },
    { id: "leak", w: 3, when: (g) => g.water > 10 && g.barrels > 0, halt: true,
      resolve(g, fx) {
        const lost = fx.loseWater(fx.irange(10, 28));
        return { halt: true, title: "A personal leak", text: `A barrel has developed a private exit. ${lost} gallons are now on the road, where they will do the most good for nobody.` };
      } },
    { id: "lame", w: 3, when: (g) => g.oxen > 0, halt: true,
      resolve(g, fx) {
        g.oxHealth = Math.max(0, g.oxHealth - 28);
        if (g.oxHealth <= 0 && g.oxen > 0) {
          g.oxen -= 1;
          g.oxHealth = 60;
          return { halt: true, title: "A resignation", text: "An ox lies down, considers the job, and resigns permanently. The others look at you like this was in the contract." };
        }
        return { halt: true, title: "A limp", text: "An ox comes up lame. You rest the team in the only way oxen respect, which is by not moving." , choices: [
          { id: "pay", label: "Lose a day and let the ox decide", enabled: true, apply(game, fx2) { fx2.hold(1, "Letting an ox reconsider."); game.oxHealth = Math.min(100, game.oxHealth + 18); return { text: "You lose a day. The ox accepts the apology, provisionally." }; } }
        ] };
      } },
    { id: "supper", w: 2, when: (g) => g.atLandmark && g.hereIndex >= 0 && LANDMARKS[g.hereIndex].store && g.money >= 8, halt: true,
      resolve() {
        return { halt: true, title: "Supper at the post", text: "The post is serving beef in a quantity that feels like a dare. Plates are a form of combat. It costs eight dollars and possibly your future.",
          choices: [
            { id: "skip", label: "Eat your own beans", enabled: true, apply() { return { text: "You eat your own beans. They are humble and, importantly, measured." }; } },
            { id: "supper", label: "Stay for supper ($8)", enabled: true, apply(game, fx) {
              game.money = Math.round((game.money - 8) * 100) / 100;
              fx.healAll(8);
              if (fx.chance(0.18)) fx.infect("chili");
              if (fx.chance(0.06)) {
                const grave = fx.kill("brisket");
                return { grave, text: `${grave.name} asked for seconds, then thirds, then a word with the cook’s ancestors. The plate won.` };
              }
              return { text: "You eat like people who have seen the sack get light. Nobody dies. This is the best possible barbecue." };
            } }
          ] };
      } },
    { id: "rattler", w: 3, places: ["prairie", "plains", "desert", "rio"], halt: true,
      resolve(g, fx) {
        if (fx.chance(0.1)) {
          const grave = fx.kill("showoff");
          return { halt: true, grave, title: "Watch this", text: `${grave.name} said “watch this” near a rattlesnake. The snake watched. That was sufficient.` };
        }
        if (fx.chance(0.45)) {
          const who = fx.infect("bite");
          return { halt: true, title: "A rattler", text: `${who ? who.name : "Someone"} has a bite and a brand-new policy about where hands go. A medicine kit would be a kindness.` };
        }
        return { halt: true, title: "A rattler", text: "A rattlesnake files a complaint from under the wagon and then leaves. Everyone lives. The coffee does not. It has been kicked over, which improved it." };
      } },
    { id: "javelina", w: 2, places: ["plains", "desert", "rio"], halt: true,
      resolve(g, fx) {
        const lost = fx.loseFood(fx.irange(10, 40));
        if (fx.chance(0.07)) {
          const grave = fx.kill("javelina");
          return { halt: true, grave, title: "A tone problem", text: `${grave.name} tried to explain the concept of “our bacon” to a javelina. The javelina understood “bacon” and declined the rest.` };
        }
        return { halt: true, title: "A visitor", text: `A javelina tours the campsite, collects ${lost} pounds, and leaves a smell you will be able to describe for years.` };
      } },
    { id: "hog", w: 2, places: ["piney", "prairie"], halt: true,
      resolve(g, fx) {
        if (fx.chance(0.07)) {
          const grave = fx.kill("feralhog");
          return { halt: true, grave, title: "A suggestion", text: `${grave.name} informed a feral hog that this was a campsite. The hog’s counteroffer was accepted by physics.` };
        }
        const lost = fx.loseFood(fx.irange(15, 45));
        return { halt: true, title: "A suggestion", text: `A feral hog treats the campsite as a suggestion and the bacon as policy. You are short ${lost} pounds and several illusions.` };
      } },
    { id: "mule", w: 1, halt: true,
      resolve(g, fx) {
        const who = fx.hurtOne(10, "mule");
        if (who && fx.chance(0.08)) {
          const grave = fx.kill("mule");
          return { halt: true, grave, title: "A review", text: `${grave.name} received a final review from a mule. It was delivered to the chest, and it was thorough.` };
        }
        return { halt: true, title: "A review", text: `${who ? who.name : "Someone"} is reviewed, harshly, by a mule. The mule does not offer a second draft.` };
      } },
    { id: "lightning", w: 2, when: (g) => g.weather === "stormy" || g.weather === "a gullywasher", halt: true,
      resolve(g, fx) {
        g.oxHealth = Math.max(0, g.oxHealth - 12);
        if (fx.chance(0.1)) {
          const grave = fx.kill("lightning");
          return { halt: true, grave, title: "The tallest idea", text: `${grave.name} was the tallest idea on a flat piece of Texas. The sky had a shorter meeting in mind.` };
        }
        return { halt: true, title: "A close meeting", text: "Lightning picks a nearby tree, or the idea of a tree, and the oxen file a complaint. You are all still here, which feels accidental." };
      } },
    { id: "tornado", w: 1, places: ["prairie", "plains"], when: (g) => g.month >= 4 && g.month <= 6, halt: true,
      resolve(g, fx) {
        fx.hold(2, "Putting the wagon back in wagon shape.");
        fx.loseFood(fx.irange(20, 60));
        if (fx.chance(0.08)) {
          const grave = fx.kill("tornado");
          return { halt: true, grave, title: "A prior claim", text: `A tornado already had a lease on the section. ${grave.name} was not on it.` };
        }
        return { halt: true, title: "A prior claim", text: "A funnel drops out of a green sky, misses the wagon by a distance you will exaggerate, and still manages to steal two days." };
      } },
    { id: "armadillo", w: 2, places: ["prairie", "plains", "piney"], halt: true,
      resolve(g, fx) {
        const who = fx.hurtOne(5, "armadillo");
        if (who && who.health < 30 && fx.chance(0.2)) {
          const grave = fx.kill("armadillo");
          return { halt: true, grave, title: "A hole", text: `${grave.name} found an armadillo hole with their ankle. It is a ridiculous sentence and, unfortunately, a complete one.` };
        }
        return { halt: true, title: "A hole", text: `${who ? who.name : "Someone"} steps in an armadillo hole and invents three new words. The armadillo is elsewhere, not taking questions.` };
      } },
    { id: "mirage", w: 2, places: ["desert"], halt: true,
      resolve(g, fx) {
        return { halt: true, title: "A town", text: "There is a town on the horizon. It has a mercantile, a shade porch, and the architectural style of heat.",
          choices: [
            { id: "pass", label: "Keep to the road", enabled: true, apply() { return { text: "You keep to the road. The town, offended, becomes a crease in the air and then nothing." }; } },
            { id: "drink", label: "Go toward it", enabled: true, apply(game, fx2) {
              fx2.loseMiles(fx2.irange(6, 14));
              fx2.loseWater(10);
              fx2.hurtAll(4);
              if (fx2.chance(0.1)) {
                const grave = fx2.kill("mirage");
                return { grave, text: `${grave.name} chased a mercantile that was heat, distance, and a cruel sense of architecture.` };
              }
              return { text: "You chase it. It becomes nothing, which is what it was. You are thirstier and no richer." };
            } }
          ] };
      } },
    { id: "pear", w: 2, places: ["plains", "desert", "prairie"], halt: true,
      resolve() {
        return { halt: true, title: "Prickly pear", text: "The tunas are ripe, red, and full of tiny ambitions. Eaten properly they are food. Eaten like an apple they are a lesson.",
          choices: [
            { id: "careful", label: "Burn off the spines and eat", enabled: true, apply(game, fx) { fx.gain("food", 25); return { text: "You burn off the glochids, eat the fruit, and gain twenty-five pounds of something that is not bacon but will do." }; } },
            { id: "bold", label: "Eat it like an apple", enabled: true, apply(game, fx) {
              fx.gain("food", 15);
              fx.infect("thorn");
              if (fx.chance(0.12)) {
                const grave = fx.kill("pricklypear");
                return { grave, text: `${grave.name} ate a prickly pear the way a person eats an apple. The pear disagreed in thousands of small voices.` };
              }
              return { text: "You eat it like an apple. The apple fights back. Someone is going to be thinking about this for days." };
            } }
          ] };
      } },
    { id: "mosquito", w: 2, places: ["piney"], halt: true,
      resolve(g, fx) {
        if (fx.chance(0.4)) fx.infect("ague");
        if (fx.chance(0.04)) {
          const grave = fx.kill("mosquito");
          return { halt: true, grave, title: "A claim", text: `${grave.name} was claimed by mosquitoes who had already filed on the Trinity. The paperwork was bites.` };
        }
        return { halt: true, title: "A claim", text: "The mosquitoes along this stretch have a work ethic and a preference for ears. Someone wakes up looking philosophical and damp." };
      } },
    { id: "yellowjacket", w: 2, places: ["piney", "prairie", "plains"], halt: true,
      resolve(g, fx) {
        fx.hurtAll(3);
        if (fx.chance(0.06)) {
          const grave = fx.kill("yellowjacket");
          return { halt: true, grave, title: "A parlor", text: `${grave.name} bumped a mesquite that was being used as a parlor. The tenants saw them out, permanently.` };
        }
        return { halt: true, title: "A parlor", text: "Yellowjackets have been using a mesquite as a parlor. You walk through the parlor. The conversation that follows is one-sided and pointed." };
      } },
    { id: "bullets", w: 1, halt: true,
      resolve(g, fx) {
        fx.gain("bullets", 20);
        return { halt: true, title: "A box", text: "You find a half-dry box of cartridges under a bush, left by someone who either arrived or didn’t. Twenty rounds. You take them and do not editorialize." };
      } },
    { id: "union", w: 1, halt: true,
      resolve(g, fx) {
        fx.hold(1, "Hearing the oxen out.");
        g.oxHealth = Math.min(100, g.oxHealth + 12);
        return { halt: true, title: "A meeting", text: "The oxen have unionized. Their demand is one day of not walking, plus water. You recognize a strong negotiating position when it weighs two thousand pounds." };
      } },
    { id: "coffee", w: 2, halt: false,
      resolve(g, fx) {
        if (fx.chance(0.03)) {
          const grave = fx.kill("coffee");
          return { halt: true, grave, title: "The pot", text: `${grave.name} drank the coffee, which could have re-shoed an ox. The ox, had it been asked, would have declined.` };
        }
        return { halt: false, text: "The coffee has reached a thickness at which it could be used for repairs. You drink it anyway. Nobody is proud." };
      } },
    { id: "guide", w: 2, places: ["desert", "plains", "mountains"], halt: true,
      resolve(g, fx) {
        fx.healAll(2);
        return { halt: true, title: "A rider", text: "A rider who knows this country points at your barrels, then at the horizon. The gesture is the whole sermon. You nod like people who intend to remember it." };
      } },
    { id: "hail", w: 1, places: ["prairie", "plains", "piney"], halt: true,
      resolve(g, fx) {
        fx.hurtAll(4);
        fx.hold(1, "Waiting out hail.");
        return { halt: true, title: "Hail", text: "Hail marches across the wagon cover like it paid for the privilege. You lose a day and a little enamel." };
      } }
  ];

  const api = {
    MONTH_NAMES, MONTH_DAYS, PROFESSIONS, MONTHS, GOODS, PACES, RATIONS,
    DEATHS, AILMENTS, LANDMARKS, SEED_GRAVES, ANIMALS, EVENTS,
    emptyCart, cartCost, pellRemark
  };

  if (typeof module !== "undefined" && module.exports && typeof window === "undefined") module.exports = api;
  if (typeof window !== "undefined") window.TT = Object.assign(window.TT || {}, api);
})();
