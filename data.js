/*
 * Cocktail data.
 *
 * INGREDIENTS — one entry per thing you can own.
 *   id      unique key used by recipes
 *   en / zh display names
 *   cat     picker group: spirit | liqueur | beer | bitters | syrup | fresh | mixer | pantry | garnish
 *   parent  "is a kind of": owning `bourbon` satisfies a recipe asking for `whiskey`
 *   pick    optional name shown in the My Bar picker
 *   pickZh  shorter Chinese name for the My Bar picker (the full `zh` still shows in recipes)
 *   family  base-spirit family for the filter (Vodka, Gin, Whiskey, Tequila, Rum)
 *   from    can be made from: owning `sugar` satisfies `simple_syrup`
 *   aka     other ways the steps name it ("tonic"), so the method can highlight it
 *   akaZh   the same for the Chinese steps ("圣哲曼")
 *
 * RECIPES
 *   ingredients: { id | any:[ids], amt, unit, label?, note?, garnish? }
 *     unit: oz | ml | dash | whole | top | bottle
 *     amt:  number, or [min, max] for a range
 *     any:  alternatives — any one of them is enough
 *     garnish: true → optional, never blocks "can make"
 *   flavor: 0–5 for sweet / sour / bitter / strong / refreshing
 *           (bubbles are a tag, "Fizzy", not a taste)
 *   filled: steps or glass not in the original recipe were suggested
 *   badge:  "snow" → a blue snowflake on the card and the recipe, and a light snowfall when the recipe opens
 *           "bolt" → a pink lightning bolt on the card and the recipe, and a lightning strike (under 3 s) when it opens
 *   stepsZh / tipsZh / batchZh: Chinese for steps, tips and batch (the Method EN / 中文 switch)
 *   labelZh / noteZh on an ingredient line: Chinese shown under the English
 *
 * TAG GROUPS — each group is one filter row; `tags` gives each tag's Chinese name.
 *   onCards: the group's tags also show on the menu cards (taste and aroma only).
 *   folded:  the row is hidden in the filters until "More" is clicked (it shows anyway while one of its tags is selected).
 *   A recipe tag missing from every group still works: it joins the first row, in English only.
 */
window.BAR = {
  ingredients: [
    // Spirits
    { id: "vodka", en: "Vodka", zh: "伏特加", cat: "spirit", family: "Vodka" },
    { id: "gin", en: "Gin", zh: "金酒", cat: "spirit", family: "Gin" },
    { id: "whiskey", en: "Whiskey", zh: "威士忌", pick: "Other whiskey", cat: "spirit", family: "Whiskey" },
    { id: "bourbon", en: "Bourbon", zh: "波本威士忌", pickZh: "波本", cat: "spirit", parent: "whiskey", family: "Whiskey" },
    { id: "rye", en: "Rye whiskey", zh: "黑麦威士忌", pickZh: "黑麦", cat: "spirit", parent: "whiskey", family: "Whiskey" },
    { id: "fireball", en: "Fireball", zh: "火球肉桂威士忌", pickZh: "火球威士忌", cat: "spirit", family: "Whiskey" },
    { id: "japanese_whisky", en: "Japanese whisky", zh: "日本威士忌", cat: "spirit", parent: "whiskey", family: "Whiskey" },
    { id: "tequila", en: "Silver tequila", zh: "银标龙舌兰", pickZh: "龙舌兰", cat: "spirit", family: "Tequila", aka: ["tequila"] },
    { id: "mezcal", en: "Mezcal", zh: "梅斯卡尔", cat: "spirit", family: "Mezcal" },
    { id: "malibu", en: "Malibu coconut rum", zh: "马利宝椰子朗姆酒", pickZh: "马利宝", cat: "spirit", family: "Rum", aka: ["Malibu"] },

    // Liqueurs & amari
    { id: "triple_sec", en: "Triple sec", zh: "橙皮利口酒", pickZh: "橙皮酒", cat: "liqueur" },
    { id: "st_germain", en: "St-Germain", zh: "圣哲曼接骨木花利口酒", pickZh: "接骨木花利口酒", cat: "liqueur", akaZh: ["圣哲曼"] },
    { id: "aperol", en: "Aperol", zh: "阿佩罗", cat: "liqueur" },
    { id: "amaro", en: "Amaro", zh: "意式苦酒", pick: "Other amaro", cat: "liqueur" },
    { id: "amaro_nonino", en: "Amaro Nonino", zh: "诺尼诺苦酒", pickZh: "诺尼诺", cat: "liqueur", parent: "amaro" },
    { id: "sambuca", en: "Sambuca", zh: "森布卡茴香酒", pickZh: "茴香酒", cat: "liqueur", akaZh: ["森布卡"] },
    { id: "melon_liqueur", en: "Melon liqueur", zh: "蜜瓜利口酒", pickZh: "蜜瓜酒", cat: "liqueur" },

    // Beer (a "Beer" base in the filter)
    { id: "stella", en: "Stella Artois", zh: "时代啤酒", cat: "beer", family: "Beer", aka: ["beer"], akaZh: ["啤酒"] },
    { id: "japanese_beer", en: "Japanese beer", zh: "日本啤酒", cat: "beer", family: "Beer", aka: ["beer"], akaZh: ["啤酒"] },

    // Bitters
    { id: "angostura", en: "Angostura bitters", zh: "安高天娜苦精", pickZh: "安高天娜", cat: "bitters" },
    { id: "orange_bitters", en: "Orange bitters", zh: "橙味苦精", cat: "bitters" },
    { id: "cocoa_bitters", en: "Cocoa bitters", zh: "可可苦精", cat: "bitters" },

    // Syrups
    { id: "simple_syrup", en: "Simple syrup", zh: "简单糖浆", cat: "syrup", from: ["sugar"] },
    { id: "lychee_syrup", en: "Lychee syrup", zh: "荔枝糖浆", cat: "syrup" },
    { id: "yuzu_syrup", en: "Yuzu syrup", zh: "柚子糖浆", cat: "syrup" },
    { id: "lemongrass_syrup", en: "Lemongrass syrup", zh: "香茅糖浆", cat: "syrup" },
    { id: "pandan_syrup", en: "Pandan syrup", zh: "斑斓糖浆", cat: "syrup" },
    { id: "maple_syrup", en: "Maple syrup", zh: "枫糖浆", cat: "syrup" },
    { id: "agave", en: "Agave syrup", zh: "龙舌兰糖浆", cat: "syrup", aka: ["agave"] },
    { id: "ginger_syrup", en: "Ginger syrup", zh: "姜糖浆", cat: "syrup" },

    // Fresh & juice
    { id: "lime", en: "Lime juice", zh: "青柠汁", cat: "fresh" },
    { id: "lemon", en: "Lemon juice", zh: "柠檬汁", cat: "fresh" },
    { id: "grapefruit", en: "Pink grapefruit juice", zh: "粉红西柚汁", pickZh: "西柚汁", cat: "fresh" },
    { id: "pineapple_juice", en: "Pineapple juice", zh: "菠萝汁", cat: "fresh" },
    { id: "raspberries", en: "Raspberries", zh: "覆盆子", cat: "fresh" },
    { id: "egg", en: "Egg white", zh: "蛋清", cat: "fresh" },

    // Mixers
    { id: "tonic", en: "Tonic water", zh: "汤力水", cat: "mixer", aka: ["tonic"] },
    { id: "club_soda", en: "Club soda", zh: "苏打水", cat: "mixer" },
    { id: "lemon_lime_soda", en: "Sprite / 7UP", zh: "雪碧 / 七喜", cat: "mixer", aka: ["Sprite", "7UP"], akaZh: ["雪碧", "七喜"] },

    // Pantry
    { id: "sugar", en: "Sugar", zh: "白糖", cat: "pantry" },

    // Garnish
    { id: "lychee", en: "Fresh lychee", zh: "新鲜荔枝", pickZh: "荔枝", cat: "garnish" },
    { id: "cherry", en: "Amarena / Brandied cherry", zh: "酒渍樱桃", cat: "garnish", aka: ["Amarena cherry", "brandied cherry"], akaZh: ["Amarena 樱桃"] },
    { id: "mint", en: "Mint", zh: "薄荷", cat: "garnish", aka: ["mint sprig"] },
    { id: "lemon_wheel", en: "Lemon wheel", zh: "柠檬片", cat: "garnish", akaZh: ["柠檬"] },
    { id: "lime_wedge", en: "Lime wedge", zh: "青柠角", cat: "garnish", aka: ["lime peel"], akaZh: ["青柠皮", "青柠"] }
  ],

  tagGroups: [
    { label: "Style", onCards: true, tags: {   // how it tastes or smells
      "Fruity": "果味", "Citrusy": "柑橘", "Tropical": "热带", "Herbal": "草本", "Floral": "花香",
      "Spiced": "香料", "Smoky": "烟熏", "Bittersweet": "苦甜", "Spirit-forward": "酒感重", "Fizzy": "气泡" } },
    { label: "Other", folded: true, tags: {    // how it's served, made or used; hidden until "More"
      "Neat": "不加冰", "Rocks": "加冰", "Highball": "高球", "Easy to make": "易做", "Batchable": "可批量",
      "Sour": "酸酒", "Equal parts": "等比", "Muddled": "捣压", "Egg white": "蛋白" } }
  ],

  recipes: [
    {
      id: "lychee-martini",
      name: "Lychee Martini", zh: "荔枝马天尼", badge: "snow",
      method: "Shake", glass: "Coupe",
      ingredients: [
        { id: "vodka", amt: 3, unit: "oz" },
        { id: "lychee_syrup", amt: 1, unit: "oz" },
        { id: "lime", amt: 0.5, unit: "oz" },
        { any: ["lychee", "raspberries"], label: "Fresh lychee or raspberries, on a pick", labelZh: "新鲜荔枝或覆盆子，用酒签串起", garnish: true }
      ],
      steps: ["Shake with ice, strain into a coupe.", "Serve with fresh lychee or raspberries on a pick."],
      stepsZh: ["加冰摇匀，滤入碟形杯。", "用酒签串上新鲜荔枝或覆盆子装饰后上桌。"],
      tags: ["Fruity", "Spirit-forward", "Neat"],
      flavor: { sweet: 3, sour: 1, bitter: 0, strong: 5, refreshing: 2 }
    },
    {
      id: "yuzu-cosmo",
      name: "Yuzu Cosmo", zh: "柚子大都会", badge: "snow",
      method: "Shake", glass: "Coupe",
      ingredients: [
        { id: "vodka", amt: 1, unit: "oz" },
        { id: "triple_sec", amt: 1, unit: "oz" },
        { id: "yuzu_syrup", amt: 1, unit: "oz" },
        { id: "grapefruit", amt: 1, unit: "oz" }
      ],
      steps: ["Shake with ice, strain into a coupe."],
      stepsZh: ["加冰摇匀，滤入碟形杯。"],
      tags: ["Citrusy", "Fruity", "Neat", "Equal parts"],
      flavor: { sweet: 3, sour: 3, bitter: 1, strong: 3, refreshing: 3 }
    },
    {
      id: "raspberry-gimlet",
      name: "Raspberry Gimlet", zh: "覆盆子螺丝起子", badge: "snow",
      method: "Muddle & shake", glass: "Coupe",
      ingredients: [
        { id: "gin", amt: 1.75, unit: "oz" },
        { id: "simple_syrup", amt: 0.5, unit: "oz" },
        { id: "lime", amt: 0.75, unit: "oz" },
        { id: "raspberries", amt: 4, unit: "whole" },
        { id: "raspberries", label: "Raspberries on a pick", labelZh: "覆盆子，用酒签串起", garnish: true }
      ],
      steps: [
        "Muddle the raspberries and simple syrup in the bottom of a shaker.",
        "Pour in the gin and lime juice, then fill the shaker with ice.",
        "Shake well, then strain into a chilled glass.",
        "Serve with raspberries on a pick."
      ],
      stepsZh: [
        "在摇酒壶底部把覆盆子和简单糖浆捣碎。",
        "倒入金酒和青柠汁，再把摇酒壶装满冰。",
        "用力摇匀，滤入冰过的杯子。",
        "用酒签串上覆盆子装饰后上桌。"
      ],
      tags: ["Fruity", "Sour", "Muddled", "Neat"],
      flavor: { sweet: 2, sour: 3, bitter: 0, strong: 3, refreshing: 3 }
    },
    {
      id: "maple-cinnamon-sour",
      name: "Maple Cinnamon Sour", zh: "枫糖肉桂酸酒", badge: "snow",
      method: "Shake", glass: "Coupe or rocks",
      ingredients: [
        { id: "fireball", amt: 2, unit: "oz" },
        { id: "lime", amt: 1, unit: "oz" },
        { id: "maple_syrup", amt: 1, unit: "oz" },
        { id: "egg", amt: 1, unit: "whole", label: "Egg white" }
      ],
      steps: ["Shake with ice, strain into a glass."],
      tips: ["For a thicker foam, dry-shake everything without ice first, then shake again with ice."],
      stepsZh: ["加冰摇匀，滤入杯中。"],
      tipsZh: ["想要更厚的泡沫：先不加冰把所有材料干摇一遍，再加冰摇一次。"],
      tags: ["Sour", "Spiced", "Egg white"],
      flavor: { sweet: 4, sour: 3, bitter: 0, strong: 3, refreshing: 1 }
    },
    {
      id: "paper-plane",
      name: "Paper Plane", zh: "纸飞机",
      method: "Shake", glass: "Coupe",
      ingredients: [
        { id: "bourbon", amt: 1, unit: "oz" },
        { id: "amaro_nonino", amt: 1, unit: "oz" },
        { id: "aperol", amt: 1, unit: "oz" },
        { id: "lemon", amt: 1, unit: "oz" }
      ],
      steps: ["Shake with ice.", "Strain into a coupe."],
      stepsZh: ["加冰摇匀。", "滤入碟形杯。"],
      tags: ["Sour", "Bittersweet", "Equal parts", "Neat"],
      flavor: { sweet: 2, sour: 3, bitter: 3, strong: 3, refreshing: 2 }
    },
    {
      id: "black-manhattan",
      name: "Black Manhattan", zh: "黑曼哈顿",
      method: "Stir", glass: "Coupe",
      ingredients: [
        { any: ["bourbon", "rye"], amt: 2, unit: "oz", label: "Bourbon or rye" },
        { id: "amaro", amt: 1, unit: "oz", label: "Amaro Nonino (or other amaro)", labelZh: "诺尼诺苦酒（或其他意式苦酒）" },
        { any: ["orange_bitters", "angostura"], amt: [2, 4], unit: "dash", label: "Bitters", labelZh: "苦精", note: "2 orange + 2 Angostura", noteZh: "橙味 2 抖 + 安高天娜 2 抖" },
        { id: "cherry", label: "Amarena or brandied cherry", labelZh: "Amarena 樱桃或酒渍樱桃", garnish: true }
      ],
      steps: [
        "Stir in a mixing glass filled with ice.",
        "Strain into a coupe.",
        "Garnish with an Amarena cherry (or a brandied cherry)."
      ],
      stepsZh: [
        "在装满冰的调酒杯里搅拌。",
        "滤入碟形杯。",
        "放一颗 Amarena 樱桃（或酒渍樱桃）装饰。"
      ],
      tags: ["Spirit-forward", "Bittersweet", "Neat"],
      flavor: { sweet: 2, sour: 0, bitter: 4, strong: 5, refreshing: 0 }
    },
    {
      id: "lemongrass-gimlet",
      name: "Lemongrass Gimlet", zh: "香茅螺丝起子", badge: "snow",
      method: "Shake & top", glass: "Coupe or rocks",
      ingredients: [
        { id: "gin", amt: 1.5, unit: "oz" },
        { id: "st_germain", amt: 0.5, unit: "oz" },
        { id: "lemongrass_syrup", amt: 0.5, unit: "oz" },
        { id: "lime", amt: 0.5, unit: "oz" },
        { id: "tonic", unit: "top" }
      ],
      steps: [
        "Shake gin, St-Germain, lemongrass syrup and lime juice with ice.",
        "Strain into a coupe, or into a rocks glass over ice.",
        "Top with tonic."
      ],
      stepsZh: [
        "把金酒、圣哲曼、香茅糖浆和青柠汁加冰摇匀。",
        "滤入碟形杯，或滤入加了冰的古典杯。",
        "加满汤力水。"
      ],
      tags: ["Herbal", "Floral", "Neat", "Rocks", "Fizzy"],
      flavor: { sweet: 2, sour: 2, bitter: 1, strong: 2, refreshing: 5 }
    },
    {
      id: "sambuca-summer",
      name: "Sambuca Summer", zh: "森布卡之夏", badge: "snow",
      method: "Pour", glass: "Highball",
      ingredients: [
        { id: "tequila", amt: 2, unit: "oz" },
        { id: "sambuca", amt: 0.75, unit: "oz" },
        { id: "lime", amt: 1, unit: "oz" },
        { id: "agave", amt: 0.25, unit: "oz" },
        { id: "club_soda", amt: 0.5, unit: "oz", label: "Club soda, to top", labelZh: "苏打水，最后补上" }
      ],
      steps: ["Fill a tall glass with ice.", "Add tequila, sambuca, lime juice and agave.", "Top with 0.5 oz club soda."],
      stepsZh: [
        "高杯装满冰。",
        "加入龙舌兰、森布卡、青柠汁和龙舌兰糖浆。",
        "最后补上 0.5 oz（约 15 ml）苏打水。"
      ],
      tags: ["Herbal", "Citrusy", "Highball", "Fizzy"],
      flavor: { sweet: 2, sour: 3, bitter: 0, strong: 4, refreshing: 4 }
    },
    {
      id: "coconut-pandan-old-fashioned",
      name: "Coconut Pandan Old Fashioned", zh: "椰香斑斓古典", badge: "snow",
      method: "Stir", glass: "Rocks", ice: "1 large cube, or 2–3 small",
      ingredients: [
        { id: "whiskey", amt: 1, unit: "oz", label: "Whiskey" },
        { id: "malibu", amt: 1, unit: "oz" },
        { id: "pandan_syrup", amt: 0.5, unit: "oz" },
        { id: "cocoa_bitters", amt: 2, unit: "dash" }
      ],
      steps: [
        "Add pandan syrup, cocoa bitters, whiskey and Malibu to a mixing glass with ice.",
        "Stir until well chilled.",
        "Strain into a rocks glass over 1 large cube (or 2–3 small ones)."
      ],
      stepsZh: [
        "把斑斓糖浆、可可苦精、威士忌和马利宝倒入加了冰的调酒杯。",
        "搅拌到充分冰镇。",
        "滤入古典杯，杯中放 1 块大冰块（或 2–3 块小冰块）。"
      ],
      tags: ["Tropical", "Spirit-forward", "Rocks"],
      flavor: { sweet: 3, sour: 0, bitter: 1, strong: 4, refreshing: 1 }
    },
    {
      id: "malibu-pineapple",
      name: "Malibu + Pineapple", zh: "马利宝菠萝",
      method: "Pour", glass: "Highball", ice: "Fill ⅓–½ of the glass",
      ingredients: [
        { id: "malibu", amt: 2, unit: "oz" },
        { id: "pineapple_juice", amt: 4, unit: "oz" }
      ],
      steps: ["Fill ⅓–½ of the glass with ice.", "Add Malibu, then pineapple juice. Stir briefly."],
      batch: "1 part Malibu : 2 parts pineapple juice — e.g. 750 ml Malibu + 1.5 L pineapple juice.",
      stepsZh: ["杯中装入冰块，约占杯子容量的 1/3–1/2。", "先倒马利宝，再倒菠萝汁，稍微搅一下。"],
      batchZh: "马利宝 : 菠萝汁 = 1 : 2。示例：750 毫升马利宝 + 1.5 升菠萝汁。",
      tags: ["Tropical", "Highball", "Easy to make", "Batchable"],
      flavor: { sweet: 4, sour: 1, bitter: 0, strong: 1, refreshing: 4 }
    },
    {
      id: "melon-vodka-spritz",
      name: "Melon Vodka Spritz", zh: "蜜瓜伏特加气泡", badge: "bolt",
      method: "Shake & top", glass: "Highball", ice: "Fill ⅓–½ of the glass",
      ingredients: [
        { id: "melon_liqueur", amt: 30, unit: "ml" },
        { id: "vodka", amt: 30, unit: "ml" },
        { id: "lemon", amt: 10, unit: "ml" },
        { id: "lemon_lime_soda", unit: "top" },
        { id: "mint", label: "Mint sprig", labelZh: "薄荷枝", garnish: true },
        { id: "lemon_wheel", label: "Lemon wheel", garnish: true }
      ],
      steps: [
        "Fill ⅓–½ of the glass with ice.",
        "Shake melon liqueur, vodka and lemon juice with ice, then strain into the glass.",
        "Top with Sprite or 7UP.",
        "Garnish with a mint sprig and a lemon wheel."
      ],
      batch: "Melon liqueur : vodka : lemon juice = 3 : 3 : 1. Top each glass with Sprite or 7UP when serving.",
      stepsZh: [
        "杯中装入冰块，约占杯子容量的 1/3–1/2。",
        "把蜜瓜利口酒、伏特加和柠檬汁加冰摇匀，滤入杯中。",
        "加满雪碧或七喜。",
        "用一枝薄荷和一片柠檬装饰。"
      ],
      batchZh: "蜜瓜利口酒 : 伏特加 : 柠檬汁 = 3 : 3 : 1。饮用前每杯加满雪碧或七喜。",
      tags: ["Fruity", "Highball", "Batchable", "Fizzy"],
      flavor: { sweet: 4, sour: 1, bitter: 0, strong: 1, refreshing: 5 }
    },
    {
      id: "unnamed",
      name: "Unnamed", zh: "未命名", badge: "snow",
      method: "Stir", glass: "Rocks", ice: "1 large cube",
      ingredients: [
        { id: "mezcal", amt: 1, unit: "oz" },
        { id: "aperol", amt: 1, unit: "oz" },
        { id: "amaro_nonino", amt: 1, unit: "oz" }
      ],
      steps: ["Pour the mezcal, Aperol and Amaro Nonino into a rocks glass with 1 large ice cube, then stir."],
      stepsZh: ["把梅斯卡尔、阿佩罗和诺尼诺苦酒倒入放了 1 块大冰块的古典杯，搅拌。"],
      tags: ["Smoky", "Bittersweet", "Spirit-forward", "Equal parts", "Rocks", "Easy to make"],
      flavor: { sweet: 2, sour: 0, bitter: 4, strong: 4, refreshing: 0 }
    },
    {
      id: "star-flower",
      name: "Star Flower", zh: "星花", badge: "snow",
      method: "Pour", glass: "Bottle",
      ingredients: [
        { id: "stella", amt: 1, unit: "bottle" },
        { id: "st_germain", amt: 1, unit: "oz" },
        { id: "lemon", amt: 0.5, unit: "oz" }
      ],
      steps: ["Empty or drink the neck of the beer.", "Pour the St-Germain and lemon juice into the beer bottle."],
      stepsZh: ["先把啤酒瓶颈那一截倒掉或喝掉。", "把圣哲曼和柠檬汁倒入啤酒瓶。"],
      tags: ["Floral", "Fizzy", "Easy to make"],
      flavor: { sweet: 2, sour: 1, bitter: 1, strong: 1, refreshing: 5 }
    },
    {
      id: "tokyo-drift",
      name: "Tokyo Drift", zh: "东京漂移", badge: "snow",
      method: "Pour", glass: "Bottle",
      ingredients: [
        { id: "japanese_beer", amt: 1, unit: "bottle", label: "Japanese beer (Sapporo / Asahi)", labelZh: "日本啤酒（札幌 / 朝日）" },
        { id: "japanese_whisky", amt: 1, unit: "oz" },
        { id: "yuzu_syrup", amt: 0.5, unit: "oz" }
      ],
      steps: ["Empty or drink the neck of the beer.", "Pour the Japanese whisky and yuzu syrup into the beer bottle."],
      stepsZh: ["先把啤酒瓶颈那一截倒掉或喝掉。", "把日本威士忌和柚子糖浆倒入啤酒瓶。"],
      tags: ["Citrusy", "Fizzy", "Easy to make"],
      flavor: { sweet: 2, sour: 1, bitter: 1, strong: 2, refreshing: 4 }
    },
    {
      id: "snows-gin-tonic",
      name: "Snow’s G&T", zh: "Snow 的金汤力", badge: "snow",
      method: "Pour", glass: "Rocks or highball", ice: "Fill the glass",
      ingredients: [
        { id: "gin", amt: 1, unit: "oz" },
        { id: "triple_sec", amt: 1, unit: "oz" },
        { id: "tonic", unit: "top" },
        { id: "lime_wedge", label: "Lime wedge", labelZh: "青柠角", garnish: true }
      ],
      steps: ["Pour the gin and triple sec into a glass filled with ice.", "Fill with tonic.", "Serve with a lime wedge."],
      stepsZh: ["把金酒和橙皮利口酒倒入装满冰的杯子。", "加满汤力水。", "配一块青柠角上桌。"],
      tags: ["Citrusy", "Fizzy", "Rocks", "Highball", "Easy to make"],
      flavor: { sweet: 3, sour: 1, bitter: 2, strong: 2, refreshing: 5 }
    },
    {
      id: "snows-moscow-mule",
      name: "Snow’s Moscow Mule", zh: "Snow 的莫斯科骡子", badge: "snow",
      method: "Pour", glass: "Mule mug", ice: "Fill the mug",
      ingredients: [
        { id: "vodka", amt: 3, unit: "oz" },
        { id: "ginger_syrup", amt: 1, unit: "oz" },
        { id: "lime", amt: 1, unit: "oz" },
        { id: "angostura", amt: [1, 2], unit: "dash" },
        { any: ["club_soda", "tonic"], amt: 3, unit: "oz", label: "Club soda or tonic water", labelZh: "苏打水或汤力水" },
        { id: "lime_wedge", label: "Lime or lime peel", labelZh: "青柠或青柠皮", garnish: true }
      ],
      steps: [
        "Fill a mule mug with ice.",
        "Add the vodka, ginger syrup, lime juice and Angostura bitters, then stir.",
        "Top with 3 oz club soda or tonic water.",
        "Garnish with lime or lime peel."
      ],
      stepsZh: [
        "骡子杯装满冰。",
        "加入伏特加、姜糖浆、青柠汁和安高天娜苦精，搅拌。",
        "最后加满 3 oz（约 90 ml）苏打水或汤力水。",
        "用青柠或青柠皮装饰。"
      ],
      tags: ["Spiced", "Citrusy", "Fizzy", "Easy to make"],
      flavor: { sweet: 2, sour: 3, bitter: 1, strong: 3, refreshing: 4 }
    }
  ]
};
