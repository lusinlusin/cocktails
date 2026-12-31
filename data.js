/*
 * Cocktail data.
 *
 * INGREDIENTS — one entry per thing you can own.
 *   id      unique key used by recipes
 *   en / zh display names
 *   cat     picker group: spirit | liqueur | beer | wine | bitters | syrup | fresh | mixer | pantry | garnish
 *   parent  "is a kind of": owning `bourbon` satisfies a recipe asking for `whiskey`
 *   pick    optional name shown in the My Bar picker
 *   pickZh  Chinese name for the My Bar picker and the stock page, when it differs from `zh` (shorter, or "其他…")
 *           — it must still make sense on its own: My Bar can show Chinese only
 *   family  base-spirit family for the filter (Vodka, Gin, Whiskey, Tequila, Mezcal, Rum, Brandy, Soju, Beer, Sparkling wine)
 *   from    can be made from: owning `sugar` satisfies `simple_syrup`
 *   aka     other ways the steps name it ("tonic"), so the method can highlight it
 *   akaZh   the same for the Chinese steps ("圣哲曼")
 *
 * RECIPES
 *   ingredients: { id | any:[ids], amt, unit, label?, note?, garnish? }
 *     unit: oz | ml | dash | barspoon | tsp | whole | top | bottle | can
 *     amt:  number, or [min, max] for a range
 *     any:  alternatives — any one of them is enough
 *     garnish: true → optional, never blocks "can make"
 *   flavor: 0–5 for sweet / sour / bitter / strong / refreshing; decimals like 3.5 are fine (the taste map uses
 *           them as they are, the taste wheel rounds them to whole numbers)
 *           (bubbles are a tag, "Fizzy", not a taste)
 *   filled: steps or glass not in the original recipe were suggested
 *   blurb / blurbZh: a one-sentence intro shown under the name in the recipe (either or both)
 *   mocktail / mocktailZh: how to make it without alcohol, one sentence, shown under the method as "Mocktail" / "无酒精版"
 *           (amounts written {2 oz} follow oz / ml and the servings). Give the recipe the "Mocktail" tag too, last in `tags`.
 *   photo:  a picture's file name in img/ ("mojito.jpg"), shown small beside the name in the recipe; a click enlarges it.
 *           Keep pictures around 1200 px on the long side, with location data removed.
 *   badge:  "snow" → a blue snowflake on the card and the recipe, and a light snowfall when the recipe opens
 *           "bolt" → a pink lightning bolt on the card and the recipe, and a lightning strike (under 3 s) when it opens
 *   cardLabel: a short name for an ingredient line on the menu cards only ("Tropical juice"); the detail keeps label.
 *           Lines with the same cardLabel show once on the card ("White & dark rum").
 *   stepsZh / tipsZh / batchZh: Chinese for steps, tips and batch (the Method EN / 中文 switch)
 *           An amount in steps / stepsZh (or in a note) written {15 ml} or {40-50 ml} follows oz / ml and the servings.
 *   variants: { intro, introZh, list: [{ name, zh, how, howZh, uses }] } → a "Variants" section under the method,
 *           in the Method language; write amounts as {2 oz} or {2-3 oz} so they follow oz / ml and the servings.
 *           uses: the ingredient ids the variant needs; in `how`, one that's out today or not in My Bar is faded
 *           and struck through, as in the ingredient list.
 *           Search also finds the drink by its variants' names.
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
    { id: "whiskey", en: "Whiskey", zh: "威士忌", pick: "Other whiskey", pickZh: "其他威士忌", cat: "spirit", family: "Whiskey" },
    { id: "bourbon", en: "Bourbon", zh: "波本威士忌", cat: "spirit", parent: "whiskey", family: "Whiskey" },
    { id: "rye", en: "Rye whiskey", zh: "黑麦威士忌", cat: "spirit", parent: "whiskey", family: "Whiskey" },
    { id: "fireball", en: "Fireball", zh: "火球肉桂威士忌", pickZh: "火球威士忌", cat: "spirit", family: "Whiskey" },
    { id: "japanese_whisky", en: "Japanese whisky", zh: "日本威士忌", cat: "spirit", parent: "whiskey", family: "Whiskey" },
    { id: "canadian_whisky", en: "Canadian whisky", zh: "加拿大威士忌", cat: "spirit", parent: "whiskey", family: "Whiskey", aka: ["whisky"], akaZh: ["威士忌"] },
    { id: "irish_whiskey", en: "Irish whiskey", zh: "爱尔兰威士忌", cat: "spirit", parent: "whiskey", family: "Whiskey" },
    { id: "tequila", en: "Silver tequila", zh: "银标龙舌兰", cat: "spirit", family: "Tequila", aka: ["tequila"], akaZh: ["龙舌兰"] },
    { id: "reposado_tequila", en: "Reposado tequila", zh: "微陈龙舌兰", cat: "spirit", family: "Tequila" },
    { id: "mezcal", en: "Mezcal", zh: "梅斯卡尔", cat: "spirit", family: "Mezcal" },
    { id: "white_rum", en: "White rum", zh: "白朗姆酒", pickZh: "白朗姆", cat: "spirit", family: "Rum" },
    { id: "jamaican_rum", en: "Jamaican rum", zh: "牙买加朗姆酒", pickZh: "牙买加朗姆", cat: "spirit", family: "Rum" },
    { id: "dark_rum", en: "Dark rum", zh: "黑朗姆酒", pickZh: "黑朗姆", cat: "spirit", family: "Rum" },
    { id: "malibu", en: "Malibu coconut rum", zh: "马利宝椰子朗姆酒", pickZh: "马利宝", cat: "spirit", family: "Rum", aka: ["Malibu"], akaZh: ["马利宝"] },
    { id: "soju", en: "Soju", zh: "烧酒", cat: "spirit", family: "Soju" },
    { id: "cognac", en: "Cognac", zh: "干邑白兰地", pickZh: "干邑", cat: "spirit", family: "Brandy", akaZh: ["干邑"] },

    // Liqueurs & amari
    { id: "triple_sec", en: "Triple sec", zh: "橙皮利口酒", pickZh: "橙皮酒", cat: "liqueur", aka: ["orange liqueur", "Cointreau"], akaZh: ["君度"] },
    { id: "st_germain", en: "St-Germain", zh: "圣哲曼接骨木花利口酒", pickZh: "接骨木花利口酒", cat: "liqueur", akaZh: ["圣哲曼"] },
    { id: "aperol", en: "Aperol", zh: "阿佩罗", cat: "liqueur" },
    { id: "campari", en: "Campari", zh: "金巴利", cat: "liqueur" },
    { id: "amaro", en: "Amaro", zh: "意式苦酒", pick: "Other amaro", pickZh: "其他意式苦酒", cat: "liqueur" },
    { id: "amaro_nonino", en: "Amaro Nonino", zh: "诺尼诺苦酒", cat: "liqueur", parent: "amaro" },
    { id: "sambuca", en: "Sambuca", zh: "森布卡茴香酒", pickZh: "茴香酒", cat: "liqueur", akaZh: ["森布卡"] },
    { id: "melon_liqueur", en: "Melon liqueur", zh: "蜜瓜利口酒", pickZh: "蜜瓜酒", cat: "liqueur" },
    { id: "blue_curacao", en: "Blue curaçao", zh: "蓝橙力娇酒", pickZh: "蓝橙酒", cat: "liqueur", aka: ["curaçao"] },
    { id: "banana_liqueur", en: "Banana liqueur", zh: "香蕉利口酒", pickZh: "香蕉酒", cat: "liqueur" },
    { id: "advocaat", en: "Advocaat", zh: "蛋黄利口酒", pickZh: "蛋黄酒", cat: "liqueur" },
    { id: "raspberry_liqueur", en: "Raspberry liqueur", zh: "覆盆子利口酒", pickZh: "覆盆子酒", cat: "liqueur", aka: ["Chambord"], akaZh: ["香博"] },
    { id: "jagermeister", en: "Jägermeister", zh: "野格", cat: "liqueur" },
    { id: "benedictine", en: "Bénédictine", zh: "法国廊酒", pickZh: "廊酒", cat: "liqueur", aka: ["Benedictine", "D.O.M."], akaZh: ["廊酒"] },
    { id: "creme_de_menthe", en: "Crème de menthe", zh: "薄荷利口酒", pickZh: "薄荷酒", cat: "liqueur", aka: ["Creme de menthe"] },

    // Beer (a "Beer" base in the filter)
    { id: "stella", en: "Stella Artois", zh: "时代啤酒", cat: "beer", family: "Beer", aka: ["beer"], akaZh: ["啤酒"] },
    { id: "japanese_beer", en: "Japanese beer", zh: "日本啤酒", cat: "beer", family: "Beer", aka: ["beer"], akaZh: ["啤酒"] },

    // Wine & vermouth (sparkling wine is a "Sparkling wine" base in the filter)
    { id: "sweet_vermouth", en: "Sweet vermouth", zh: "甜味美思", cat: "wine" },
    { id: "lillet_blanc", en: "Lillet Blanc", zh: "利莱白开胃酒", pickZh: "利莱白", cat: "wine", aka: ["Lillet"], akaZh: ["利莱"] },
    { id: "sparkling_wine", en: "Sparkling wine", zh: "起泡酒", cat: "wine", family: "Sparkling wine" },

    // Bitters
    { id: "angostura", en: "Angostura bitters", zh: "安高天娜苦精", cat: "bitters", aka: ["bitters"], akaZh: ["苦精"] },
    { id: "orange_bitters", en: "Orange bitters", zh: "橙味苦精", cat: "bitters" },
    { id: "cocoa_bitters", en: "Cocoa bitters", zh: "可可苦精", cat: "bitters" },

    // Syrups
    { id: "simple_syrup", en: "Simple syrup", zh: "简单糖浆", cat: "syrup", from: ["sugar"], aka: ["sugar syrup"], akaZh: ["糖浆"] },
    { id: "demerara_syrup", en: "Demerara syrup", zh: "德梅拉拉糖浆", cat: "syrup" },
    { id: "grenadine", en: "Grenadine", zh: "红石榴糖浆", cat: "syrup" },
    { id: "orgeat", en: "Orgeat syrup", zh: "杏仁糖浆", cat: "syrup", aka: ["orgeat"] },
    { id: "cherry_syrup", en: "Amarena cherry syrup", zh: "Amarena 樱桃糖浆", pick: "Cherry syrup", pickZh: "樱桃糖浆", cat: "syrup", from: ["cherry"] },
    { id: "vanilla_syrup", en: "Vanilla syrup", zh: "香草糖浆", cat: "syrup" },
    { id: "lychee_syrup", en: "Lychee syrup", zh: "荔枝糖浆", cat: "syrup" },
    { id: "yuzu_syrup", en: "Yuzu syrup", zh: "柚子糖浆", cat: "syrup" },
    { id: "lemongrass_syrup", en: "Lemongrass syrup", zh: "香茅糖浆", cat: "syrup" },
    { id: "pandan_syrup", en: "Pandan syrup", zh: "斑斓糖浆", cat: "syrup" },
    { id: "maple_syrup", en: "Maple syrup", zh: "枫糖浆", cat: "syrup" },
    { id: "agave", en: "Agave syrup", zh: "龙舌兰糖浆", cat: "syrup", aka: ["agave"] },
    { id: "ginger_syrup", en: "Ginger syrup", zh: "姜糖浆", cat: "syrup" },
    { id: "cranberry_syrup", en: "Cranberry syrup", zh: "蔓越莓糖浆", cat: "syrup" },
    { id: "passion_fruit_syrup", en: "Passion fruit syrup", zh: "百香果糖浆", cat: "syrup", aka: ["passionfruit syrup"] },

    // Fresh & juice
    { id: "lime", en: "Lime juice", zh: "青柠汁", cat: "fresh" },
    { id: "lemon", en: "Lemon juice", zh: "柠檬汁", cat: "fresh" },
    { id: "citron", en: "Citron", zh: "香水柠檬", cat: "fresh", aka: ["fragrant lemon", "perfume lemon"] },
    { id: "grapefruit", en: "Pink grapefruit juice", zh: "粉红西柚汁", pickZh: "西柚汁", cat: "fresh" },
    { id: "pineapple_juice", en: "Pineapple juice", zh: "菠萝汁", cat: "fresh" },
    { id: "orange_juice", en: "Orange juice", zh: "橙汁", cat: "fresh" },
    { id: "mango_juice", en: "Mango juice", zh: "芒果汁", cat: "fresh" },
    { id: "pomegranate_juice", en: "Pomegranate juice", zh: "石榴汁", cat: "fresh" },
    { id: "cranberry_juice", en: "Cranberry juice", zh: "蔓越莓汁", cat: "fresh" },
    { id: "passion_fruit_juice", en: "Passion fruit juice", zh: "百香果汁", cat: "fresh", aka: ["juice", "passionfruit juice"], akaZh: ["果汁"] },
    { id: "raspberries", en: "Raspberries", zh: "覆盆子", cat: "fresh" },
    { id: "egg", en: "Egg white", zh: "蛋清", cat: "fresh" },

    // Mixers
    { id: "tonic", en: "Tonic water", zh: "汤力水", cat: "mixer", aka: ["tonic"] },
    { id: "club_soda", en: "Club soda", zh: "苏打水", cat: "mixer", aka: ["soda water"] },
    { id: "cola", en: "Cola", zh: "可乐", cat: "mixer" },
    { id: "ginger_beer", en: "Ginger beer", zh: "姜汁啤酒", cat: "mixer" },
    { id: "ginger_ale", en: "Ginger ale", zh: "干姜水", cat: "mixer" },
    { id: "red_bull", en: "Red Bull", zh: "红牛", cat: "mixer" },
    { id: "lemon_lime_soda", en: "Sprite / 7UP", zh: "雪碧 / 七喜", cat: "mixer", aka: ["Sprite", "7UP"], akaZh: ["雪碧", "七喜"] },

    // Pantry
    { id: "sugar", en: "Sugar", zh: "白糖", cat: "pantry" },
    { id: "honey", en: "Honey", zh: "蜂蜜", cat: "pantry" },
    { id: "lemon_ginger_tea", en: "Lemon ginger tea", zh: "柠檬姜茶", cat: "pantry", aka: ["tea bags"], akaZh: ["茶包"] },
    { id: "black_tea", en: "Black tea", zh: "红茶", cat: "pantry" },
    { id: "cream_of_coconut", en: "Cream of coconut", zh: "椰浆", cat: "pantry" },
    { id: "coconut_milk", en: "Coconut milk", zh: "椰奶", cat: "pantry" },
    { id: "salt", en: "Salt", zh: "盐", cat: "pantry" },

    // Garnish
    { id: "lychee", en: "Fresh lychee", zh: "新鲜荔枝", pickZh: "荔枝", cat: "garnish" },
    { id: "cherry", en: "Amarena / Brandied cherry", zh: "酒渍樱桃", cat: "garnish", aka: ["Amarena cherry", "brandied cherry", "maraschino cherry", "cherry"], akaZh: ["Amarena 樱桃", "马拉斯奇诺樱桃", "樱桃"] },
    { id: "mint", en: "Mint", zh: "薄荷", cat: "garnish", aka: ["mint sprig", "mint leaves"], akaZh: ["薄荷叶"] },
    { id: "lemon_wheel", en: "Lemon wheel", zh: "柠檬片", cat: "garnish", akaZh: ["柠檬"] },
    { id: "lime_wedge", en: "Lime wedge", zh: "青柠角", cat: "garnish", aka: ["lime peel", "lime slice", "lime wheel"], akaZh: ["青柠皮", "青柠片", "青柠"] },
    { id: "orange_slice", en: "Orange slice", zh: "橙片", cat: "garnish", aka: ["orange slice", "orange wheel"], akaZh: ["橙子"] },
    { id: "pineapple_wedge", en: "Pineapple wedge", zh: "菠萝角", cat: "garnish" },
    { id: "orange_peel", en: "Orange peel", zh: "橙皮", cat: "garnish", aka: ["orange twist"] },
    { id: "lemon_peel", en: "Lemon peel", zh: "柠檬皮", cat: "garnish", aka: ["lemon twist"], akaZh: ["柠檬皮卷"] },
    { id: "banana_chips", en: "Banana chips", zh: "香蕉片", cat: "garnish" },
    { id: "cinnamon_stick", en: "Cinnamon stick", zh: "肉桂棒", cat: "garnish" }
  ],

  tagGroups: [
    { label: "Style", onCards: true, first: ["Mocktail"], tags: {   // how it tastes or smells; `first` leads the filter row
      "Mocktail": "可无酒精", // works without the alcohol: give the recipe a `mocktail` line saying how
      "Fruity": "果味", "Citrusy": "柑橘", "Sour": "酸酒", "Tropical": "热带", "Herbal": "草本", "Floral": "花香",
      "Spiced": "香料", "Smoky": "烟熏", "Bittersweet": "苦甜", "Spirit-forward": "酒感重", "Creamy": "奶香",
      "Fizzy": "气泡", "Spritz": "起泡酒", "Hot": "热饮" } },
    { label: "Other", folded: true, tags: {    // how it's served, made or used; hidden until "More"
      "Straight Up": "不加冰", "Rocks": "加冰", "Highball": "高球", "Easy to make": "易做", "Batchable": "可批量",
      "Muddled": "捣压", "Egg white": "蛋白",
      "University Party Drink": "大学派对" } }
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
      tags: ["Fruity", "Straight Up", "Mocktail"],
      mocktail: "Leave out the vodka: shake the lychee syrup and lime juice with ice, strain, and top with {3 oz} club soda.",
      mocktailZh: "不放伏特加：荔枝糖浆和青柠汁加冰摇匀，滤入杯中，再加 {3 oz} 苏打水。",
      flavor: { sweet: 4, sour: 2, bitter: 0, strong: 4, refreshing: 3 }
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
      tags: ["Citrusy", "Fruity", "Straight Up", "Mocktail"],
      mocktail: "Leave out the vodka and triple sec: shake the yuzu syrup and grapefruit juice with ice, strain, and top with {2 oz} club soda.",
      mocktailZh: "不放伏特加和橙皮利口酒：柚子糖浆和西柚汁加冰摇匀，滤入杯中，再加 {2 oz} 苏打水。",
      flavor: { sweet: 3.5, sour: 3, bitter: 1, strong: 2, refreshing: 3 }
    },
    {
      id: "raspberry-gimlet",
      name: "Raspberry Gimlet", zh: "覆盆子琴蕾", badge: "snow",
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
      tags: ["Fruity", "Sour", "Muddled", "Straight Up", "Mocktail"],
      mocktail: "Leave out the gin: muddle and shake the rest the same way, strain, and top with {2 oz} club soda.",
      mocktailZh: "不放金酒：其余照常捣压、摇匀，滤入杯中，再加 {2 oz} 苏打水。",
      flavor: { sweet: 3, sour: 3, bitter: 0, strong: 2, refreshing: 3 }
    },
    {
      id: "maple-cinnamon-sour",
      name: "Maple Cinnamon Sour", zh: "枫糖肉桂酸酒", badge: "snow",
      blurb: "I came up with this drink to celebrate an old roommate becoming a citizen!",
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
      tags: ["Sour", "Spiced", "Egg white", "Mocktail"],
      mocktail: "Leave out the Fireball: shake the lime juice, maple syrup and egg white with a pinch of ground cinnamon, strain, and top with {2 oz} club soda. Serve with a cinnamon stick. (The cinnamon is milder.)",
      mocktailZh: "不放火球肉桂威士忌：青柠汁、枫糖浆和蛋白加一小撮肉桂粉摇匀，滤入杯中，再加 {2 oz} 苏打水，放一根肉桂棒。（肉桂味会淡一些。）",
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
      tags: ["Sour", "Bittersweet", "Straight Up"],
      flavor: { sweet: 3, sour: 3, bitter: 2, strong: 3, refreshing: 3 }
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
      tags: ["Spirit-forward", "Bittersweet", "Straight Up"],
      flavor: { sweet: 2, sour: 0, bitter: 3, strong: 5, refreshing: 0 }
    },
    {
      id: "lemongrass-elderflower-fizz",
      name: "Lemongrass Elderflower Fizz", zh: "香茅接骨木花菲士", badge: "snow",
      blurb: "A house favourite.",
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
      tags: ["Herbal", "Floral", "Straight Up", "Rocks", "Fizzy", "Mocktail"],
      mocktail: "Leave out the gin and St-Germain: shake the lemongrass syrup and lime juice with ice, strain, and top with {4 oz} tonic. (It loses the elderflower.)",
      mocktailZh: "不放金酒和圣哲曼：香茅糖浆和青柠汁加冰摇匀，滤入杯中，加 {4 oz} 汤力水。（没有接骨木花味了。）",
      flavor: { sweet: 3, sour: 2, bitter: 1, strong: 2, refreshing: 5 }
    },
    {
      id: "sambuca-summer",
      name: "Sambuca Summer", zh: "森布卡之夏",
      blurb: "A Sambuca twist on a margarita.",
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
      blurb: "Inspired by the Serene Temple at Tre.",
      method: "Stir", glass: "Rocks", ice: "1 large cube, or 2–3 small",
      ingredients: [
        { id: "japanese_whisky", amt: 1, unit: "oz" },
        { id: "malibu", amt: 1, unit: "oz" },
        { id: "pandan_syrup", amt: 0.5, unit: "oz" },
        { id: "cocoa_bitters", amt: 2, unit: "dash" }
      ],
      steps: [
        "Add pandan syrup, cocoa bitters, Japanese whisky and Malibu to a mixing glass with ice.",
        "Stir until well chilled.",
        "Strain into a rocks glass over 1 large cube (or 2–3 small ones)."
      ],
      stepsZh: [
        "把斑斓糖浆、可可苦精、日本威士忌和马利宝倒入加了冰的调酒杯。",
        "搅拌到充分冰镇。",
        "滤入古典杯，杯中放 1 块大冰块（或 2–3 块小冰块）。"
      ],
      tags: ["Tropical", "Rocks"],
      flavor: { sweet: 3, sour: 0, bitter: 1, strong: 3, refreshing: 1 }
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
      flavor: { sweet: 5, sour: 2, bitter: 0, strong: 0, refreshing: 5 }
    },
    {
      id: "melon-vodka-spritz",
      name: "Melon Vodka Spritz", zh: "天涯何处无芳草", badge: "bolt",
      photo: "melon-vodka-spritz.jpg",
      blurb: "Plenty of fish in the sea, plenty of green in the glass. To err is human; to sip, divine.",
      blurbZh: "天涯何处无芳草，春风一吹绿油油，人非圣贤，孰能无过？🌿🍃🌱",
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
      stepsZh: [
        "杯中装入冰块，约占杯子容量的 1/3–1/2。",
        "把蜜瓜利口酒、伏特加和柠檬汁加冰摇匀，滤入杯中。",
        "加满雪碧或七喜。",
        "用一枝薄荷和一片柠檬装饰。"
      ],
      tags: ["Fruity", "Highball", "Batchable", "Fizzy"],
      flavor: { sweet: 4, sour: 2, bitter: 0, strong: 1, refreshing: 5 }
    },
    {
      id: "paper-flame",
      name: "Paper Flame", zh: "纸焰", badge: "snow",
      blurb: "Where there's smoke…",
      method: "Stir", glass: "Rocks", ice: "1 large cube",
      ingredients: [
        { id: "mezcal", amt: 1, unit: "oz" },
        { id: "aperol", amt: 1, unit: "oz" },
        { id: "amaro_nonino", amt: 1, unit: "oz" }
      ],
      steps: ["Pour the mezcal, Aperol and Amaro Nonino into a rocks glass with 1 large ice cube, then stir."],
      stepsZh: ["把梅斯卡尔、阿佩罗和诺尼诺苦酒倒入放了 1 块大冰块的古典杯，搅拌。"],
      tags: ["Smoky", "Bittersweet", "Spirit-forward", "Rocks", "Easy to make"],
      flavor: { sweet: 1, sour: 0, bitter: 3, strong: 4, refreshing: 0 }
    },
    {
      id: "star-flower",
      name: "Star Flower", zh: "星花", badge: "snow",
      blurb: "My take on the Spaghett.",
      method: "Pour", glass: "Bottle",
      ingredients: [
        { id: "stella", amt: 1, unit: "bottle" },
        { id: "st_germain", amt: 1, unit: "oz" },
        { id: "lemon", amt: 0.5, unit: "oz" }
      ],
      steps: ["Empty or drink the neck of the beer.", "Pour the St-Germain and lemon juice into the beer bottle."],
      stepsZh: ["先把啤酒瓶颈那一截倒掉或喝掉。", "把圣哲曼和柠檬汁倒入啤酒瓶。"],
      tags: ["Citrusy", "Floral", "Easy to make"],
      flavor: { sweet: 2, sour: 2, bitter: 1, strong: 1, refreshing: 5 }
    },
    {
      id: "tokyo-drift",
      name: "Tokyo Drift", zh: "东京漂移", badge: "snow",
      blurb: "Inspired by the NASCAR spritz at The 222.",
      method: "Pour", glass: "Bottle",
      ingredients: [
        { id: "japanese_beer", amt: 1, unit: "bottle", label: "Japanese beer (Sapporo / Asahi)", labelZh: "日本啤酒（札幌 / 朝日）" },
        { id: "japanese_whisky", amt: 1, unit: "oz" },
        { id: "yuzu_syrup", amt: 0.5, unit: "oz" }
      ],
      steps: ["Empty or drink the neck of the beer.", "Pour the Japanese whisky and yuzu syrup into the beer bottle."],
      stepsZh: ["先把啤酒瓶颈那一截倒掉或喝掉。", "把日本威士忌和柚子糖浆倒入啤酒瓶。"],
      tags: ["Citrusy", "Easy to make"],
      flavor: { sweet: 3, sour: 1, bitter: 1, strong: 2, refreshing: 4 }
    },
    {
      id: "snows-gin-tonic",
      name: "Snow’s G&T", zh: "Snow 的金汤力", badge: "snow",
      blurb: "A little lighter and sweeter than a standard G&T.",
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
      blurb: "A stronger yet sweeter take on a Moscow Mule.",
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
      tags: ["Spiced", "Citrusy", "Fizzy", "Easy to make", "Mocktail"],
      mocktail: "Leave out the vodka and the bitters (bitters contain alcohol), and top with {5 oz} club soda or tonic instead of {3 oz}.",
      mocktailZh: "不放伏特加和苦精（苦精含酒精），苏打水或汤力水从 {3 oz} 加到 {5 oz}。",
      flavor: { sweet: 3, sour: 3, bitter: 1, strong: 3, refreshing: 4 }
    },
    {
      id: "long-island-iced-tea",
      name: "Long Island Iced Tea", zh: "长岛冰茶",
      photo: "long-island-iced-tea.jpg",
      method: "Shake & top", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { id: "tequila", amt: 15, unit: "ml" },
        { id: "vodka", amt: 15, unit: "ml" },
        { id: "white_rum", amt: 15, unit: "ml" },
        { id: "triple_sec", amt: 15, unit: "ml", label: "Triple sec (Cointreau)", labelZh: "橙皮利口酒（君度）" },
        { id: "gin", amt: 15, unit: "ml" },
        { id: "lemon", amt: 25, unit: "ml" },
        { id: "simple_syrup", amt: 30, unit: "ml" },
        { id: "cola", unit: "top" },
        { id: "lemon_wheel", label: "Lemon wheel (optional)", labelZh: "柠檬片（可不加）", garnish: true }
      ],
      steps: [
        "Shake tequila, vodka, white rum, triple sec, gin, lemon juice and simple syrup with ice.",
        "Strain into a highball glass filled with ice and top with cola.",
        "Garnish with a lemon wheel if you like."
      ],
      stepsZh: [
        "把龙舌兰、伏特加、白朗姆酒、橙皮利口酒、金酒、柠檬汁和简单糖浆加冰摇匀。",
        "滤入装满冰的高球杯，加满可乐。",
        "喜欢的话用一片柠檬装饰。"
      ],
      tips: ["The IBA version skips the shaker: pour everything over ice, stir, top with cola."],
      tipsZh: ["IBA 标准做法不用摇：所有材料直接倒在冰上搅拌，再加满可乐。"],
      tags: ["Citrusy", "Fizzy", "Highball", "Mocktail"],
      mocktail: "Leave out all five spirits and use {75 ml} strong black tea, cooled, instead: shake it with the lemon juice and syrup, strain over ice, and top with cola. Real iced tea, for once.",
      mocktailZh: "五种酒都不放，换成 {75 ml} 放凉的浓红茶：和柠檬汁、糖浆摇匀，滤入加冰的杯子，加满可乐。这回是真的冰茶。",
      flavor: { sweet: 3, sour: 2, bitter: 1, strong: 5, refreshing: 4 }
    },
    {
      id: "see-you-tomorrow",
      name: "See You Tomorrow", zh: "明天见",
      photo: "see-you-tomorrow.jpg",
      blurb: "A polite name for a famously impolite drink.",
      blurbZh: "明天见，但不是你金针菇。",
      method: "Shake & top", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { id: "tequila", amt: 15, unit: "ml" },
        { id: "vodka", amt: 15, unit: "ml" },
        { id: "white_rum", amt: 15, unit: "ml" },
        { id: "blue_curacao", amt: 15, unit: "ml" },
        { id: "gin", amt: 15, unit: "ml" },
        { id: "lemon", amt: 25, unit: "ml" },
        { id: "simple_syrup", amt: 30, unit: "ml" },
        { id: "lemon_lime_soda", unit: "top" }
      ],
      steps: [
        "Shake tequila, vodka, white rum, blue curaçao, gin, lemon juice and simple syrup with ice.",
        "Strain into a highball glass filled with ice and top with Sprite or 7UP."
      ],
      stepsZh: [
        "把龙舌兰、伏特加、白朗姆酒、蓝橙力娇酒、金酒、柠檬汁和简单糖浆加冰摇匀。",
        "滤入装满冰的高球杯，加满雪碧或七喜。"
      ],
      tips: ["A blue Long Island: blue curaçao instead of triple sec, Sprite or 7UP instead of cola."],
      tipsZh: ["蓝色版长岛冰茶：用蓝橙力娇酒代替橙皮利口酒，用雪碧或七喜代替可乐。"],
      tags: ["Citrusy", "Fizzy", "Highball"],
      flavor: { sweet: 3, sour: 2, bitter: 0, strong: 5, refreshing: 4 }
    },
    {
      id: "travel-around-the-world",
      name: "Travel around the World", zh: "环游世界", badge: "bolt",
      photo: "travel-around-the-world.jpg",
      method: "Shake & top", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { any: ["passion_fruit_juice", "orange_juice"], amt: 50, unit: "ml", label: "Passion fruit or orange juice", labelZh: "百香果汁或橙汁" },
        { id: "grenadine", amt: 10, unit: "ml" },
        { id: "tequila", amt: 10, unit: "ml" },
        { id: "vodka", amt: 10, unit: "ml" },
        { id: "white_rum", amt: 10, unit: "ml" },
        { id: "gin", amt: 10, unit: "ml" },
        { id: "whiskey", amt: 10, unit: "ml", label: "Whisk(e)y" },
        { id: "blue_curacao", amt: 20, unit: "ml" },
        { id: "lemon_lime_soda", unit: "top" }
      ],
      steps: [
        "Shake the juice, grenadine, tequila, vodka, white rum, gin, whiskey and blue curaçao with ice.",
        "Strain into a highball glass filled with ice and top with Sprite or 7UP."
      ],
      stepsZh: [
        "把果汁、红石榴糖浆、龙舌兰、伏特加、白朗姆酒、金酒、威士忌和蓝橙力娇酒加冰摇匀。",
        "滤入装满冰的高球杯，加满雪碧或七喜。"
      ],
      tags: ["Fruity", "Fizzy", "Highball", "Mocktail"],
      mocktail: "Leave out the five spirits and the blue curaçao: shake {100 ml} juice with the grenadine, strain over ice, and top with Sprite or 7UP. (It loses the blue layer.)",
      mocktailZh: "五种酒和蓝橙力娇酒都不放：{100 ml} 果汁加红石榴糖浆摇匀，滤入加冰的杯子，加满雪碧或七喜。（没有蓝色那一层了。）",
      flavor: { sweet: 4, sour: 1, bitter: 0, strong: 4, refreshing: 4 }
    },
    {
      id: "pina-colada",
      name: "Piña Colada", zh: "椰林飘香",
      photo: "pina-colada.jpg",
      method: "Blend", glass: "Hurricane",
      ingredients: [
        { id: "white_rum", amt: 50, unit: "ml" },
        { id: "cream_of_coconut", amt: 30, unit: "ml" },
        { id: "pineapple_juice", amt: 50, unit: "ml" },
        { any: ["cherry", "pineapple_wedge"], label: "Cocktail cherry or pineapple wedge", labelZh: "樱桃或菠萝角", garnish: true }
      ],
      steps: [
        "Blend the white rum, cream of coconut and pineapple juice with a cup of ice until smooth.",
        "Pour into a large glass and serve with a straw.",
        "Garnish with a cherry or a pineapple wedge."
      ],
      stepsZh: [
        "把白朗姆酒、椰浆和菠萝汁加一杯冰，用搅拌机打到顺滑。",
        "倒入大杯，配吸管。",
        "用樱桃或菠萝角装饰。"
      ],
      tags: ["Tropical", "Fruity", "Creamy", "Mocktail"],
      mocktail: "Leave out the rum and blend with {30 ml} more pineapple juice.",
      mocktailZh: "不放朗姆酒，多加 {30 ml} 菠萝汁一起打。",
      flavor: { sweet: 4, sour: 1, bitter: 0, strong: 2, refreshing: 4 }
    },
    {
      id: "screwdriver",
      name: "Screwdriver", zh: "螺丝起子",
      photo: "screwdriver.jpg",
      method: "Pour", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { id: "vodka", amt: 50, unit: "ml" },
        { id: "orange_juice", amt: 100, unit: "ml" },
        { id: "orange_slice", label: "Orange slice", labelZh: "橙片", garnish: true }
      ],
      steps: ["Pour the vodka and orange juice into a highball glass filled with ice and stir.", "Garnish with an orange slice."],
      stepsZh: ["把伏特加和橙汁倒入装满冰的高球杯，搅拌。", "用一片橙子装饰。"],
      tags: ["Fruity", "Citrusy", "Highball", "Easy to make"],
      flavor: { sweet: 3, sour: 2, bitter: 0, strong: 2, refreshing: 4 }
    },
    {
      // any one spirit and any one soda: on the menu whenever the bar has one of each
      id: "highball",
      name: "Highball", zh: "高球", base: "Any spirit",
      photo: "highball.jpg",
      method: "Pour", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { any: ["gin", "vodka", "white_rum", "whiskey", "tequila"], amt: [1.5, 2], unit: "oz", label: "Any spirit", labelZh: "任选一种烈酒", choices: true },
        { any: ["tonic", "club_soda", "cola", "ginger_beer", "ginger_ale", "lemon_lime_soda"], unit: "top", label: "Any soda", labelZh: "任选一种汽水", choices: true },
        { id: "lime_wedge", label: "Lime slice", labelZh: "青柠片", garnish: true }
      ],
      steps: ["Pour the spirit into a highball glass filled with ice.", "Top with the soda and stir gently.", "Garnish with a lime slice."],
      stepsZh: ["把烈酒倒入装满冰的高球杯。", "加满汽水，轻轻搅拌。", "用一片青柠装饰。"],
      tips: ["Classic pairs: gin & tonic, vodka & soda, rum & cola, whiskey & ginger beer, tequila & Sprite.", "Spirit to soda is to taste; 1 : 2 to 1 : 3 is common."],
      tipsZh: ["经典搭配：金酒 + 汤力水、伏特加 + 苏打水、朗姆酒 + 可乐、威士忌 + 姜汁啤酒、龙舌兰 + 雪碧。", "烈酒和汽水的比例按口味来，常见是 1 : 2 到 1 : 3。"],
      tags: ["Fizzy", "Highball", "Easy to make"],
      flavor: { sweet: 2, sour: 1, bitter: 1, strong: 2, refreshing: 5 }
    },
    {
      id: "mojito",
      name: "Mojito", zh: "莫吉托",
      photo: "mojito.jpg",
      method: "Muddle & pour", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { id: "white_rum", amt: 45, unit: "ml" },
        { id: "lime", amt: 20, unit: "ml" },
        { id: "simple_syrup", amt: 20, unit: "ml", label: "Sugar syrup (or 2 tsp sugar)", labelZh: "糖浆（或 2 茶匙白糖）" },
        { id: "mint", amt: 6, unit: "whole", label: "Mint sprigs", labelZh: "薄荷枝" },
        { id: "club_soda", unit: "top", label: "Soda water", labelZh: "苏打水" },
        { any: ["mint", "lime_wedge"], label: "Mint sprig or lime slice", labelZh: "薄荷枝或青柠片", garnish: true }
      ],
      steps: [
        "Muddle the mint with the sugar syrup and lime juice in the glass.",
        "Add a splash of soda water and fill the glass with ice.",
        "Pour in the white rum, top with soda water and stir gently.",
        "Garnish with mint or a lime slice."
      ],
      stepsZh: [
        "在杯中把薄荷和糖浆、青柠汁一起轻轻捣压。",
        "加一点苏打水，再把杯子装满冰。",
        "倒入白朗姆酒，加满苏打水，轻轻搅拌。",
        "用薄荷或青柠片装饰。"
      ],
      variants: {
        intro: "Generally created by substituting the simple syrup with a flavoured syrup and/or adding {2-3 oz} of juice, and adding fresh fruit/herbs as garnish. Some recommended variants:",
        introZh: "一般是把糖浆换成风味糖浆，或加 {2-3 oz} 果汁（也可以两样都做），再用新鲜水果或香草装饰。推荐几款：",
        list: [
          { name: "Pineapple Mojito", zh: "菠萝莫吉托", how: "Add {2-3 oz} pineapple juice", howZh: "加 {2-3 oz} 菠萝汁", uses: ["pineapple_juice"] },
          { name: "Mango Mojito", zh: "芒果莫吉托", how: "Add {3 oz} mango juice", howZh: "加 {3 oz} 芒果汁", uses: ["mango_juice"] },
          { name: "Passionfruit Mojito", zh: "百香果莫吉托", how: "Add {2-3 oz} passionfruit juice and/or substitute the simple syrup with an equal amount of passionfruit syrup", howZh: "加 {2-3 oz} 百香果汁，或把糖浆换成等量的百香果糖浆（也可以两样都做）", uses: ["passion_fruit_juice", "passion_fruit_syrup"] }
        ]
      },
      tags: ["Herbal", "Citrusy", "Fizzy", "Muddled", "Highball", "Batchable", "Mocktail"],
      mocktail: "Leave out the rum and top with more soda water: a Virgin Mojito. The fruit variants work the same way.",
      mocktailZh: "不放朗姆酒，多加些苏打水，就是无酒精莫吉托。几款水果变体也可以这样做。",
      flavor: { sweet: 3, sour: 3, bitter: 0, strong: 2, refreshing: 5 }
    },
    {
      id: "coconut-mojito",
      name: "Coconut Mojito", zh: "椰子莫吉托", badge: "bolt",
      photo: "coconut-mojito.jpg",
      method: "Shake", glass: "Rocks", ice: "Dirty pour (the shaker ice)",
      ingredients: [
        { id: "malibu", amt: 2, unit: "oz" },
        { id: "coconut_milk", amt: 2, unit: "oz" },
        { id: "lime", amt: 2, unit: "oz" },
        { id: "vanilla_syrup", amt: 1, unit: "oz" },
        { id: "mint", amt: 6, unit: "whole", label: "Mint leaves", labelZh: "薄荷叶" },
        { id: "mint", label: "Mint sprig", labelZh: "薄荷枝", garnish: true },
        { id: "lime_wedge", label: "Lime wheel", labelZh: "青柠片", garnish: true }
      ],
      steps: [
        "Add Malibu, coconut milk, lime juice, vanilla syrup and mint leaves to a shaker tin with ice.",
        "Shake hard, then dirty pour (ice and all, no straining) into a rocks glass.",
        "Garnish with a mint sprig and a lime wheel."
      ],
      stepsZh: [
        "把马利宝、椰奶、青柠汁、香草糖浆和薄荷叶放进加了冰的摇酒壶。",
        "用力摇匀，连冰一起直接倒入古典杯，不过滤。",
        "用一枝薄荷和一片青柠装饰。"
      ],
      tags: ["Tropical", "Herbal", "Citrusy", "Rocks", "Mocktail"],
      mocktail: "Leave out the Malibu (the coconut milk still tastes of coconut) and top with {2 oz} club soda.",
      mocktailZh: "不放马利宝（椰奶本身就有椰子味），最后加 {2 oz} 苏打水。",
      flavor: { sweet: 3, sour: 2, bitter: 0, strong: 1, refreshing: 5 }
    },
    {
      id: "jagerbomb",
      name: "Jägerbomb", zh: "野格炸弹",
      photo: "jagerbomb.jpg",
      method: "Drop", glass: "Pint",
      ingredients: [
        { id: "jagermeister", amt: 1, unit: "oz", label: "Jägermeister (1 shot)", labelZh: "野格（一小杯）" },
        { id: "red_bull", amt: 1, unit: "can" }
      ],
      steps: ["Pour the Red Bull into a pint glass.", "Drop in a shot glass of Jägermeister and drink right away."],
      stepsZh: ["把红牛倒进品脱杯。", "把一小杯野格连杯放入红牛里，马上喝。"],
      tags: ["Herbal", "Fizzy", "Easy to make", "University Party Drink"],
      flavor: { sweet: 4, sour: 0, bitter: 2, strong: 2, refreshing: 2 }
    },
    {
      id: "moscow-mule",
      name: "Moscow Mule", zh: "莫斯科骡子",
      photo: "moscow-mule.jpg",
      method: "Pour", glass: "Mule mug", ice: "Fill the mug",
      ingredients: [
        { id: "vodka", amt: 45, unit: "ml" },
        { id: "lime", amt: 10, unit: "ml" },
        { id: "ginger_beer", amt: 120, unit: "ml" },
        { id: "lime_wedge", label: "Lime slice", labelZh: "青柠片", garnish: true },
        { id: "mint", label: "Mint sprig (optional)", labelZh: "薄荷枝（可不加）", garnish: true }
      ],
      steps: ["Fill a mule mug with ice.", "Add the vodka and lime juice, top with ginger beer and stir.", "Garnish with a lime slice, and a mint sprig if you like."],
      stepsZh: ["骡子杯装满冰。", "加入伏特加和青柠汁，加满姜汁啤酒，搅拌。", "用一片青柠装饰，喜欢的话再放一枝薄荷。"],
      variants: {
        intro: "Generally created by adding {1 oz} flavoured syrup and/or {2-3 oz} of juice, and adding fresh fruit/herbs as garnish. Some recommended variants:",
        introZh: "一般是加 {1 oz} 风味糖浆，或加 {2-3 oz} 果汁（也可以都加），再用新鲜水果或香草装饰。推荐几款：",
        list: [
          { name: "Pomegranate Mule", zh: "石榴骡子", how: "Add {2 oz} pomegranate juice", howZh: "加 {2 oz} 石榴汁", uses: ["pomegranate_juice"] },
          { name: "Cranberry Mule", zh: "蔓越莓骡子", how: "Add {1 oz} cranberry syrup or {2 oz} cranberry juice", howZh: "加 {1 oz} 蔓越莓糖浆或 {2 oz} 蔓越莓汁", uses: ["cranberry_syrup", "cranberry_juice"] },
          { name: "Pineapple Mule", zh: "菠萝骡子", how: "Add {2 oz} pineapple juice", howZh: "加 {2 oz} 菠萝汁", uses: ["pineapple_juice"] }
        ]
      },
      tags: ["Spiced", "Citrusy", "Fizzy", "Easy to make", "Batchable", "Mocktail"],
      mocktail: "Leave out the vodka: lime juice and ginger beer over ice, a Virgin Mule. The fruit variants work the same way.",
      mocktailZh: "不放伏特加：青柠汁加姜汁啤酒，就是无酒精骡子。几款水果变体也可以这样做。",
      flavor: { sweet: 2, sour: 2, bitter: 1, strong: 2, refreshing: 5 }
    },
    {
      id: "old-fashioned",
      name: "Old Fashioned", zh: "古典",
      method: "Stir", glass: "Rocks", ice: "1 large cube",
      ingredients: [
        { any: ["bourbon", "canadian_whisky", "rye"], amt: 2, unit: "oz", label: "Whisky", labelZh: "威士忌", choices: true },
        { any: ["demerara_syrup", "simple_syrup"], amt: [1, 2], unit: "barspoon", label: "Demerara syrup or simple syrup", labelZh: "德梅拉拉糖浆或简单糖浆" },
        { id: "angostura", amt: [2, 4], unit: "dash" },
        { any: ["cherry", "orange_peel"], label: "Amarena cherry or orange peel", labelZh: "Amarena 樱桃或橙皮", garnish: true }
      ],
      steps: [
        "Stir the whisky, Demerara syrup (or simple syrup) and Angostura bitters in a rocks glass with 1 large ice cube.",
        "Garnish with an Amarena cherry or an orange peel."
      ],
      stepsZh: [
        "把威士忌、德梅拉拉糖浆（或简单糖浆）和安高天娜苦精倒入放了 1 块大冰块的古典杯，搅拌。",
        "用一颗 Amarena 樱桃或一片橙皮装饰。"
      ],
      tags: ["Spirit-forward", "Rocks", "Easy to make"],
      flavor: { sweet: 2, sour: 0, bitter: 1, strong: 5, refreshing: 0 }
    },
    {
      id: "manhattan",
      name: "Manhattan", zh: "曼哈顿",
      method: "Stir", glass: "Coupe",
      ingredients: [
        { any: ["bourbon", "canadian_whisky", "rye"], amt: [2, 2.5], unit: "oz", label: "Whisky", labelZh: "威士忌", choices: true },
        { id: "sweet_vermouth", amt: 1, unit: "oz" },
        { any: ["angostura", "orange_bitters"], amt: 4, unit: "dash", label: "Bitters", labelZh: "苦精" },
        { id: "cherry_syrup", amt: 2, unit: "tsp" },
        { id: "cherry", label: "Amarena cherry", labelZh: "Amarena 樱桃", garnish: true }
      ],
      steps: [
        "Stir the whisky, sweet vermouth, bitters and Amarena cherry syrup in a mixing glass with 6–8 ice cubes.",
        "Strain into a chilled coupe.",
        "Garnish with an Amarena cherry."
      ],
      stepsZh: [
        "把威士忌、甜味美思、苦精和 Amarena 樱桃糖浆倒入加了 6–8 块冰的调酒杯，搅拌。",
        "滤入冰过的碟形杯。",
        "放一颗 Amarena 樱桃装饰。"
      ],
      tags: ["Spirit-forward", "Bittersweet", "Straight Up"],
      flavor: { sweet: 3, sour: 0, bitter: 2, strong: 5, refreshing: 0 }
    },
    {
      id: "boulevardier",
      name: "Boulevardier", zh: "花花公子",
      method: "Stir", glass: "Coupe",
      ingredients: [
        { any: ["bourbon", "canadian_whisky", "rye"], amt: 1.25, unit: "oz", label: "Whisky", labelZh: "威士忌", choices: true },
        { id: "campari", amt: 1, unit: "oz" },
        { id: "sweet_vermouth", amt: 1, unit: "oz" },
        { id: "orange_peel", label: "Orange peel", labelZh: "橙皮", garnish: true }
      ],
      steps: [
        "Stir the whisky, Campari and sweet vermouth in a mixing glass with 6–8 ice cubes.",
        "Strain into a chilled coupe.",
        "Garnish with an orange peel."
      ],
      stepsZh: [
        "把威士忌、金巴利和甜味美思倒入加了 6–8 块冰的调酒杯，搅拌。",
        "滤入冰过的碟形杯。",
        "用一片橙皮装饰。"
      ],
      tags: ["Bittersweet", "Spirit-forward", "Straight Up"],
      flavor: { sweet: 1, sour: 0, bitter: 4, strong: 4, refreshing: 0 }
    },
    {
      id: "mai-tai",
      name: "Mai Tai", zh: "迈泰",
      method: "Shake & top", glass: "Rocks", ice: "Fill the glass",
      ingredients: [
        { id: "jamaican_rum", amt: 1.5, unit: "oz" },
        { id: "orgeat", amt: 0.75, unit: "oz" },
        { id: "lime", amt: 1, unit: "oz" },
        { id: "triple_sec", amt: 0.5, unit: "oz", label: "Orange liqueur (Grand Marnier or Cointreau)", labelZh: "橙皮利口酒（柑曼怡或君度）" },
        { id: "dark_rum", amt: 0.5, unit: "oz" },
        { any: ["mint", "lime_wedge"], label: "Mint or lime wedge", labelZh: "薄荷或青柠角", garnish: true }
      ],
      steps: [
        "Shake the Jamaican rum, orgeat, lime juice and orange liqueur with ice.",
        "Strain into a glass filled with ice.",
        "Top with the dark rum.",
        "Serve with mint or a lime wedge."
      ],
      stepsZh: [
        "把牙买加朗姆酒、杏仁糖浆、青柠汁和橙皮利口酒加冰摇匀。",
        "滤入装满冰的杯子。",
        "最后倒入黑朗姆酒，让它浮在上面。",
        "配薄荷或青柠角上桌。"
      ],
      tags: ["Tropical", "Citrusy", "Rocks", "Mocktail"],
      mocktail: "Leave out the rums and orange liqueur: shake the orgeat and lime juice with {2 oz} orange or pineapple juice, strain over ice, and top with {2 oz} club soda.",
      mocktailZh: "不放朗姆酒和橙皮利口酒：杏仁糖浆、青柠汁加 {2 oz} 橙汁或菠萝汁摇匀，滤入加冰的杯子，再加 {2 oz} 苏打水。",
      flavor: { sweet: 3, sour: 3, bitter: 0, strong: 4, refreshing: 3 }
    },
    {
      id: "daiquiri",
      name: "Daiquiri", zh: "代基里",
      method: "Shake", glass: "Coupe",
      ingredients: [
        { id: "white_rum", amt: 2, unit: "oz" },
        { id: "lime", amt: 1, unit: "oz" },
        { id: "simple_syrup", amt: 0.75, unit: "oz" },
        { id: "lime_wedge", label: "Lime wheel", labelZh: "青柠片", garnish: true }
      ],
      steps: ["Shake with ice.", "Strain into a coupe.", "Garnish with a lime wheel."],
      stepsZh: ["加冰摇匀。", "滤入碟形杯。", "用一片青柠装饰。"],
      tags: ["Citrusy", "Sour", "Straight Up"],
      flavor: { sweet: 2, sour: 4, bitter: 0, strong: 3, refreshing: 4 }
    },
    {
      id: "gimlet",
      name: "Gimlet", zh: "琴蕾",
      method: "Shake", glass: "Coupe",
      ingredients: [
        { id: "gin", amt: 2, unit: "oz" },
        { id: "lime", amt: 0.75, unit: "oz" },
        { id: "simple_syrup", amt: 0.75, unit: "oz" },
        { id: "lime_wedge", label: "Lime wheel", labelZh: "青柠片", garnish: true }
      ],
      steps: ["Shake with ice.", "Strain into a coupe.", "Garnish with a lime wheel."],
      stepsZh: ["加冰摇匀。", "滤入碟形杯。", "用一片青柠装饰。"],
      tags: ["Citrusy", "Sour", "Straight Up"],
      flavor: { sweet: 3, sour: 3, bitter: 0, strong: 3, refreshing: 4 }
    },
    {
      id: "tom-collins",
      name: "Tom Collins", zh: "汤姆柯林斯",
      method: "Shake & top", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { id: "gin", amt: 2, unit: "oz" },
        { id: "lemon", amt: 0.75, unit: "oz" },
        { id: "simple_syrup", amt: 0.75, unit: "oz" },
        { any: ["club_soda", "tonic"], amt: 3, unit: "oz", label: "Soda water or tonic", labelZh: "苏打水或汤力水" },
        { any: ["lemon_wheel", "cherry"], label: "Lemon wheel or maraschino cherry", labelZh: "柠檬片或马拉斯奇诺樱桃", garnish: true }
      ],
      steps: [
        "Shake the gin, lemon juice and simple syrup with ice.",
        "Strain into a highball glass filled with ice and top with soda water or tonic.",
        "Garnish with a lemon wheel or a maraschino cherry."
      ],
      stepsZh: [
        "把金酒、柠檬汁和简单糖浆加冰摇匀。",
        "滤入装满冰的高球杯，加满苏打水或汤力水。",
        "用一片柠檬或一颗马拉斯奇诺樱桃装饰。"
      ],
      tags: ["Citrusy", "Fizzy", "Highball", "Mocktail"],
      mocktail: "Leave out the gin: shake the lemon juice and syrup, then top with {5 oz} soda water for a sparkling lemonade.",
      mocktailZh: "不放金酒：柠檬汁和糖浆摇匀，加 {5 oz} 苏打水，就是气泡柠檬水。",
      flavor: { sweet: 3, sour: 3, bitter: 0, strong: 2, refreshing: 5 }
    },
    {
      id: "margarita",
      name: "Margarita", zh: "玛格丽特",
      method: "Shake", glass: "Coupe",
      ingredients: [
        { id: "tequila", amt: 2, unit: "oz" },
        { id: "lime", amt: 1, unit: "oz" },
        { id: "triple_sec", amt: 0.75, unit: "oz", label: "Orange liqueur (triple sec or Cointreau)", labelZh: "橙皮利口酒（如君度）" },
        { any: ["agave", "simple_syrup"], amt: [0.25, 0.5], unit: "oz", label: "Agave syrup or simple syrup", labelZh: "龙舌兰糖浆或简单糖浆" },
        { id: "salt", label: "Salt rim", labelZh: "盐边", garnish: true },
        { id: "lime_wedge", label: "Lime wedge", labelZh: "青柠角", garnish: true }
      ],
      steps: [
        "Rim a coupe with salt.",
        "Shake the tequila, lime juice, orange liqueur and agave or simple syrup with ice.",
        "Strain into the coupe.",
        "Garnish with a lime wedge."
      ],
      stepsZh: [
        "先给碟形杯沾一圈盐边。",
        "把龙舌兰、青柠汁、橙皮利口酒和龙舌兰糖浆（或简单糖浆）加冰摇匀。",
        "滤入碟形杯。",
        "用一块青柠角装饰。"
      ],
      variants: {
        intro: "Generally created by substituting the syrup with a flavoured syrup, and/or substituting the orange liqueur with another flavoured liqueur, and/or adding {2-3 oz} of juice, and adding fresh fruit/herbs as garnish. Some recommended variants:",
        introZh: "一般是把糖浆换成风味糖浆、把橙皮利口酒换成别的风味利口酒，或加 {2-3 oz} 果汁（可以任选几样一起做），再用新鲜水果或香草装饰。推荐几款：",
        list: [
          { name: "Pineapple Margarita", zh: "菠萝玛格丽特", how: "Add {2-3 oz} pineapple juice", howZh: "加 {2-3 oz} 菠萝汁", uses: ["pineapple_juice"] },
          { name: "Mango Margarita", zh: "芒果玛格丽特", how: "Add {2-3 oz} mango juice", howZh: "加 {2-3 oz} 芒果汁", uses: ["mango_juice"] },
          { name: "Cranberry Margarita", zh: "蔓越莓玛格丽特", how: "Add {1 oz} cranberry syrup or {2 oz} cranberry juice", howZh: "加 {1 oz} 蔓越莓糖浆或 {2 oz} 蔓越莓汁", uses: ["cranberry_syrup", "cranberry_juice"] },
          { name: "Pomegranate Margarita", zh: "石榴玛格丽特", how: "Add {2 oz} pomegranate juice", howZh: "加 {2 oz} 石榴汁", uses: ["pomegranate_juice"] },
          { name: "Elderflower Margarita", zh: "接骨木花玛格丽特", how: "Substitute the orange liqueur with St-Germain", howZh: "把橙皮利口酒换成圣哲曼", uses: ["st_germain"] },
          { name: "Blue Margarita", zh: "蓝色玛格丽特", how: "Substitute the orange liqueur with blue curaçao", howZh: "把橙皮利口酒换成蓝橙力娇酒", uses: ["blue_curacao"] }
        ]
      },
      tags: ["Citrusy", "Sour", "Straight Up", "Mocktail"],
      mocktail: "Leave out the tequila and orange liqueur: shake the lime juice and syrup with {1 oz} orange juice, strain, and top with {2 oz} club soda. The juice variants (pineapple, mango, cranberry, pomegranate) work the same way.",
      mocktailZh: "不放龙舌兰和橙皮利口酒：青柠汁、糖浆加 {1 oz} 橙汁摇匀，滤入杯中，再加 {2 oz} 苏打水。几款果汁变体（菠萝、芒果、蔓越莓、石榴）也可以这样做。",
      flavor: { sweet: 3, sour: 4, bitter: 0, strong: 3, refreshing: 4 }
    },
    {
      id: "mimosa",
      name: "Mimosa", zh: "含羞草",
      method: "Pour", glass: "Flute",
      ingredients: [
        { id: "sparkling_wine", amt: 4, unit: "oz" },
        { id: "orange_juice", amt: 2, unit: "oz" },
        { id: "orange_slice", label: "Orange wheel", labelZh: "橙片", garnish: true }
      ],
      steps: ["Pour the orange juice into a flute.", "Top with sparkling wine.", "Garnish with an orange wheel."],
      stepsZh: ["把橙汁倒入香槟杯。", "加满起泡酒。", "用一片橙子装饰。"],
      tags: ["Fruity", "Citrusy", "Spritz", "Easy to make", "Mocktail"],
      mocktail: "Use ginger ale or Sprite instead of the sparkling wine: a sparkling orange juice.",
      mocktailZh: "把起泡酒换成干姜水或雪碧，就是气泡橙汁。",
      flavor: { sweet: 3, sour: 2, bitter: 0, strong: 1, refreshing: 5 }
    },
    {
      id: "electric-popsicle",
      name: "Electric Popsicle", zh: "电光冰棒",
      method: "Pour", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { id: "melon_liqueur", amt: 2, unit: "oz" },
        { id: "blue_curacao", amt: 2, unit: "oz" },
        { id: "lemon_lime_soda", unit: "top" },
        { id: "lime_wedge", label: "Lime wedge", labelZh: "青柠角", garnish: true }
      ],
      steps: [
        "Pour the melon liqueur and blue curaçao into a highball glass filled with ice.",
        "Top with Sprite or 7UP and stir gently.",
        "Garnish with a lime wedge."
      ],
      stepsZh: [
        "把蜜瓜利口酒和蓝橙力娇酒倒入装满冰的高球杯。",
        "加满雪碧或七喜，轻轻搅拌。",
        "用一块青柠角装饰。"
      ],
      tags: ["Fruity", "Fizzy", "Highball", "Easy to make", "University Party Drink"],
      flavor: { sweet: 5, sour: 1, bitter: 0, strong: 1, refreshing: 4 }
    },
    {
      id: "white-freezie",
      name: "White Freezie", zh: "白色冰棒",
      method: "Pour", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { id: "banana_liqueur", amt: 2, unit: "oz" },
        { id: "raspberry_liqueur", amt: 2, unit: "oz" },
        { id: "lemon_lime_soda", unit: "top" },
        { id: "lime_wedge", label: "Lime wedge", labelZh: "青柠角", garnish: true }
      ],
      steps: [
        "Pour the banana liqueur and raspberry liqueur into a highball glass filled with ice.",
        "Top with Sprite or 7UP and stir gently.",
        "Garnish with a lime wedge."
      ],
      stepsZh: [
        "把香蕉利口酒和覆盆子利口酒倒入装满冰的高球杯。",
        "加满雪碧或七喜，轻轻搅拌。",
        "用一块青柠角装饰。"
      ],
      tags: ["Fruity", "Fizzy", "Highball", "Easy to make", "University Party Drink"],
      flavor: { sweet: 5, sour: 1, bitter: 0, strong: 1, refreshing: 4 }
    },
    {
      id: "aperol-spritz",
      name: "Aperol Spritz", zh: "阿佩罗气泡酒",
      method: "Pour", glass: "Wine", ice: "Fill the glass",
      ingredients: [
        { id: "aperol", amt: 2, unit: "oz" },
        { id: "sparkling_wine", amt: 3, unit: "oz" },
        { id: "club_soda", amt: 1, unit: "oz", label: "Soda water", labelZh: "苏打水" },
        { id: "orange_slice", label: "Orange slice", labelZh: "橙片", garnish: true }
      ],
      steps: [
        "Pour the Aperol, then the sparkling wine, into a wine glass filled with ice.",
        "Top with soda water and stir gently.",
        "Garnish with an orange slice."
      ],
      stepsZh: [
        "把阿佩罗倒入装满冰的葡萄酒杯，再倒入起泡酒。",
        "加满苏打水，轻轻搅拌。",
        "用一片橙子装饰。"
      ],
      tips: ["Swap the Aperol for Campari, Amaro Nonino, Amaro Montenegro and so on to make other spritzes."],
      tipsZh: ["把阿佩罗换成金巴利、诺尼诺苦酒、蒙特内罗苦酒等，就能做出别的 Spritz。"],
      tags: ["Bittersweet", "Spritz", "Easy to make"],
      flavor: { sweet: 3, sour: 1, bitter: 2, strong: 1, refreshing: 5 }
    },
    {
      id: "hugo-spritz",
      name: "Hugo Spritz", zh: "雨果气泡酒",
      method: "Muddle & pour", glass: "Wine", ice: "Fill the glass",
      ingredients: [
        { id: "st_germain", amt: [1, 1.5], unit: "oz" },
        { id: "sparkling_wine", amt: 4, unit: "oz" },
        { id: "club_soda", amt: 1, unit: "oz", label: "Soda water", labelZh: "苏打水" },
        { id: "mint", label: "Mint leaves", labelZh: "薄荷叶" },
        { id: "mint", label: "Mint leaves", labelZh: "薄荷叶", garnish: true }
      ],
      steps: [
        "Gently muddle the mint leaves in a wine glass, then fill it with ice.",
        "Pour in the St-Germain, then the sparkling wine.",
        "Top with soda water and stir gently.",
        "Garnish with mint leaves."
      ],
      stepsZh: [
        "在葡萄酒杯里轻轻捣压薄荷叶，再加满冰块。",
        "倒入圣哲曼，再倒入起泡酒。",
        "加满苏打水，轻轻搅拌。",
        "用薄荷叶装饰。"
      ],
      tags: ["Floral", "Herbal", "Spritz", "Easy to make"],
      flavor: { sweet: 3, sour: 1, bitter: 0, strong: 1, refreshing: 5 }
    },
    {
      id: "kir-imperial",
      name: "Kir Imperial", zh: "帝国基尔",
      method: "Pour", glass: "Flute",
      ingredients: [
        { id: "raspberry_liqueur", amt: [0.5, 1], unit: "oz", label: "Chambord or other raspberry liqueur", labelZh: "香博或其他覆盆子利口酒" },
        { id: "sparkling_wine", amt: 4, unit: "oz" },
        { id: "raspberries", label: "Fresh raspberries", labelZh: "新鲜覆盆子", garnish: true }
      ],
      steps: ["Pour the raspberry liqueur into a flute.", "Top with sparkling wine.", "Garnish with fresh raspberries."],
      stepsZh: ["把覆盆子利口酒倒入香槟杯。", "加满起泡酒。", "用新鲜覆盆子装饰。"],
      tags: ["Fruity", "Spritz", "Easy to make"],
      flavor: { sweet: 3, sour: 1, bitter: 0, strong: 1, refreshing: 4 }
    },
    {
      id: "french-75",
      name: "French 75", zh: "法式 75",
      method: "Shake & top", glass: "Flute",
      ingredients: [
        { any: ["gin", "cognac"], amt: 1, unit: "oz", label: "Gin (or cognac)", labelZh: "金酒（或干邑）" },
        { id: "lemon", amt: 0.5, unit: "oz" },
        { id: "simple_syrup", amt: 0.5, unit: "oz" },
        { id: "sparkling_wine", amt: [3, 4], unit: "oz" },
        { id: "lemon_peel", label: "Lemon twist", labelZh: "柠檬皮卷", garnish: true }
      ],
      steps: [
        "Shake the gin, lemon juice and simple syrup with ice.",
        "Strain into a flute, top with sparkling wine and stir gently.",
        "Garnish with a lemon twist."
      ],
      stepsZh: [
        "把金酒、柠檬汁和简单糖浆加冰摇匀。",
        "滤入香槟杯，加满起泡酒，轻轻搅拌。",
        "用一条柠檬皮卷装饰。"
      ],
      tags: ["Citrusy", "Spritz", "Straight Up"],
      flavor: { sweet: 2, sour: 4, bitter: 0, strong: 3, refreshing: 5 }
    },
    {
      id: "oaxaca-old-fashioned",
      name: "Oaxaca Old Fashioned", zh: "瓦哈卡古典",
      method: "Stir", glass: "Rocks", ice: "1 large cube",
      ingredients: [
        { id: "reposado_tequila", amt: 1.5, unit: "oz" },
        { id: "mezcal", amt: 0.5, unit: "oz" },
        { id: "agave", amt: [1, 2], unit: "barspoon" },
        { id: "angostura", amt: [2, 4], unit: "dash" },
        { id: "orange_peel", label: "Orange peel", labelZh: "橙皮", garnish: true }
      ],
      steps: [
        "Stir the reposado tequila, mezcal, agave syrup and Angostura bitters in a rocks glass with 1 large ice cube.",
        "Garnish with an orange peel."
      ],
      stepsZh: [
        "把微陈龙舌兰、梅斯卡尔、龙舌兰糖浆和安高天娜苦精倒入放了 1 块大冰块的古典杯，搅拌。",
        "用一片橙皮装饰。"
      ],
      tags: ["Smoky", "Spirit-forward", "Rocks"],
      flavor: { sweet: 2, sour: 0, bitter: 1, strong: 5, refreshing: 0 }
    },
    {
      id: "banana-old-fashioned",
      name: "Banana Old Fashioned", zh: "香蕉古典",
      blurb: "~ Banana banana banana terracotta… ~",
      method: "Stir", glass: "Rocks", ice: "1 large cube",
      ingredients: [
        { any: ["bourbon", "canadian_whisky"], amt: 2, unit: "oz", label: "Whisky", labelZh: "威士忌", choices: true },
        { id: "banana_liqueur", amt: 0.5, unit: "oz" },
        { id: "demerara_syrup", amt: [1, 2], unit: "barspoon" },
        { id: "angostura", amt: [2, 4], unit: "dash" },
        { any: ["orange_peel", "banana_chips"], label: "Orange peel or banana chips", labelZh: "橙皮或香蕉片", garnish: true }
      ],
      steps: [
        "Stir the whisky, banana liqueur, Demerara syrup and Angostura bitters in a rocks glass with 1 large ice cube.",
        "Garnish with an orange peel or banana chips."
      ],
      stepsZh: [
        "把威士忌、香蕉利口酒、德梅拉拉糖浆和安高天娜苦精倒入放了 1 块大冰块的古典杯，搅拌。",
        "用一片橙皮或几片香蕉片装饰。"
      ],
      tags: ["Tropical", "Spirit-forward", "Rocks"],
      flavor: { sweet: 3, sour: 0, bitter: 1, strong: 4, refreshing: 0 }
    },
    {
      id: "negroni",
      name: "Negroni", zh: "内格罗尼",
      method: "Stir", glass: "Rocks", ice: "1 large cube",
      ingredients: [
        { id: "gin", amt: 1, unit: "oz" },
        { id: "campari", amt: 1, unit: "oz" },
        { id: "sweet_vermouth", amt: 1, unit: "oz" }
      ],
      steps: ["Stir the gin, Campari and sweet vermouth in a rocks glass with 1 large ice cube."],
      stepsZh: ["把金酒、金巴利和甜味美思倒入放了 1 块大冰块的古典杯，搅拌。"],
      tags: ["Bittersweet", "Spirit-forward", "Rocks", "Easy to make"],
      flavor: { sweet: 1, sour: 0, bitter: 5, strong: 4, refreshing: 0 }
    },
    {
      id: "fluffy-duck",
      name: "Fluffy Duck", zh: "绒毛鸭",
      method: "Shake & top", glass: "Rocks or highball", ice: "Fill the glass",
      ingredients: [
        { id: "gin", amt: 1, unit: "oz" },
        { id: "advocaat", amt: 1, unit: "oz" },
        { id: "triple_sec", amt: 0.67, unit: "oz" },
        { id: "orange_juice", amt: 0.67, unit: "oz" },
        { id: "club_soda", amt: 1, unit: "oz", label: "Soda water", labelZh: "苏打水" },
        { id: "orange_slice", label: "Orange slice", labelZh: "橙片", garnish: true }
      ],
      steps: [
        "Shake the gin, advocaat, triple sec and orange juice with ice.",
        "Strain into a glass filled with ice and top with soda water.",
        "Garnish with an orange slice."
      ],
      stepsZh: [
        "把金酒、蛋黄利口酒、橙皮利口酒和橙汁加冰摇匀。",
        "滤入装满冰的杯子，加满苏打水。",
        "用一片橙子装饰。"
      ],
      tags: ["Fruity", "Citrusy", "Fizzy", "Highball", "Creamy"],
      flavor: { sweet: 4, sour: 1, bitter: 0, strong: 2, refreshing: 3 }
    },
    {
      id: "whisky-sour",
      name: "Whisky Sour", zh: "威士忌酸",
      method: "Shake", glass: "Rocks", ice: "Fill the glass",
      ingredients: [
        { any: ["bourbon", "canadian_whisky", "rye"], amt: 2, unit: "oz", label: "Whisky", labelZh: "威士忌", choices: true },
        { id: "lemon", amt: 0.75, unit: "oz" },
        { id: "simple_syrup", amt: 0.75, unit: "oz" },
        { id: "egg", amt: 1, unit: "whole", label: "Egg white" },
        { any: ["angostura", "orange_peel", "cherry"], label: "3–4 drops of bitters, orange peel or cherry", labelZh: "3–4 滴苦精、橙皮或樱桃", garnish: true }
      ],
      steps: [
        "Dry-shake the whisky, lemon juice, simple syrup and egg white without ice.",
        "Add ice and shake again.",
        "Strain into a rocks glass filled with ice.",
        "Garnish with 3–4 drops of bitters, an orange peel or a cherry."
      ],
      stepsZh: [
        "把威士忌、柠檬汁、简单糖浆和蛋清不加冰干摇。",
        "加冰再摇匀。",
        "滤入装满冰的古典杯。",
        "用 3–4 滴苦精、一片橙皮或一颗樱桃装饰。"
      ],
      tags: ["Sour", "Citrusy", "Egg white", "Rocks", "Mocktail"],
      mocktail: "Use {2 oz} strong black tea, cooled, instead of the whisky, and skip the bitters: a tea sour.",
      mocktailZh: "用 {2 oz} 放凉的浓红茶代替威士忌，不滴苦精，就是一杯「茶酸」。",
      flavor: { sweet: 3, sour: 3, bitter: 1, strong: 3, refreshing: 2 }
    },
    {
      id: "soju-fizz",
      name: "Soju Fizz", zh: "烧酒菲士",
      blurb: "Ask which flavours we have today!",
      method: "Pour", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { id: "soju", amt: [2, 4], unit: "oz", label: "Soju (any flavour)", labelZh: "烧酒（任何口味）" },
        { any: ["tonic", "lemon_lime_soda"], unit: "top", label: "Tonic or Sprite / 7UP", labelZh: "汤力水或雪碧 / 七喜" },
        { id: "lime_wedge", label: "Lime wedge", labelZh: "青柠角", garnish: true }
      ],
      steps: [
        "Pour the soju into a highball glass filled with ice.",
        "Top with tonic or Sprite / 7UP.",
        "Garnish with a lime wedge."
      ],
      stepsZh: [
        "把烧酒倒入装满冰的高球杯。",
        "加满汤力水或雪碧 / 七喜。",
        "用一块青柠角装饰。"
      ],
      tags: ["Fizzy", "Highball", "Easy to make"],
      flavor: { sweet: 3, sour: 1, bitter: 1, strong: 1, refreshing: 5 }
    },
    {
      id: "lemon-ginger-hot-toddy",
      name: "Lemon Ginger Hot Toddy", zh: "柠檬姜热托迪", badge: "snow",
      method: "Pour", glass: "Mug",
      ingredients: [
        { id: "irish_whiskey", amt: 1.5, unit: "oz" },
        { id: "honey", amt: [2, 3], unit: "tsp" },
        { id: "lemon", amt: [2, 3], unit: "tsp" },
        { id: "lemon_ginger_tea", amt: 250, unit: "ml", label: "Hot lemon ginger tea (1–2 tea bags)", labelZh: "热柠檬姜茶（1–2 个茶包）" },
        { any: ["cinnamon_stick", "lemon_wheel"], label: "Cinnamon stick or lemon wheel", labelZh: "肉桂棒或柠檬片", garnish: true }
      ],
      steps: [
        "Brew a hot lemon ginger tea with 1–2 tea bags.",
        "Add the Irish whiskey, honey and lemon juice, and stir.",
        "Garnish with a cinnamon stick or a lemon wheel."
      ],
      stepsZh: [
        "用 1–2 个茶包泡一杯热的柠檬姜茶。",
        "加入爱尔兰威士忌、蜂蜜和柠檬汁，搅匀。",
        "用肉桂棒或柠檬片装饰。"
      ],
      tips: ["Other teas work too. For a classic hot toddy, use hot water instead of tea."],
      tipsZh: ["换成别的茶也可以；想喝经典的热托迪，就用热水代替茶。"],
      tags: ["Hot", "Spiced", "Citrusy", "Easy to make", "Mocktail"],
      mocktail: "Leave out the whiskey: honey, lemon and hot ginger tea.",
      mocktailZh: "不放威士忌：蜂蜜、柠檬加热姜茶。",
      flavor: { sweet: 3, sour: 2, bitter: 0, strong: 1, refreshing: 1 }
    },
    {
      id: "yuzu-old-fashioned",
      name: "Yuzu Old Fashioned", zh: "柚子古典", badge: "snow",
      method: "Stir", glass: "Rocks", ice: "1 large cube",
      ingredients: [
        { id: "japanese_whisky", amt: 2, unit: "oz" },
        { id: "yuzu_syrup", amt: 2, unit: "barspoon" },
        { id: "orange_bitters", amt: [2, 3], unit: "dash" },
        { id: "angostura", amt: [1, 2], unit: "dash" },
        { id: "orange_peel", label: "Orange peel", labelZh: "橙皮", garnish: true }
      ],
      steps: [
        "Stir the Japanese whisky, yuzu syrup, orange bitters and Angostura bitters in a rocks glass with 1 large ice cube.",
        "Garnish with an orange peel."
      ],
      stepsZh: [
        "把日本威士忌、柚子糖浆、橙味苦精和安高天娜苦精倒入放了 1 块大冰块的古典杯，搅拌。",
        "用一片橙皮装饰。"
      ],
      tags: ["Citrusy", "Spirit-forward", "Rocks"],
      flavor: { sweet: 3, sour: 1, bitter: 1, strong: 4, refreshing: 1 }
    },
    {
      id: "naked-and-almost-famous",
      name: "Naked & Almost Famous", zh: "赤裸与小有名气", badge: "snow",
      method: "Shake", glass: "Coupe",
      ingredients: [
        { id: "mezcal", amt: 1, unit: "oz" },
        { id: "benedictine", amt: 1, unit: "oz" },
        { id: "aperol", amt: 1, unit: "oz" },
        { id: "lime", amt: 1, unit: "oz" }
      ],
      steps: [
        "Shake the mezcal, Bénédictine, Aperol and lime juice with ice.",
        "Strain into a coupe."
      ],
      stepsZh: [
        "把梅斯卡尔、法国廊酒、阿佩罗和青柠汁加冰摇匀。",
        "滤入碟形杯。"
      ],
      tags: ["Smoky", "Bittersweet", "Sour", "Straight Up"],
      flavor: { sweet: 3, sour: 3, bitter: 2, strong: 3, refreshing: 3 }
    },
    {
      id: "le-grand-bleu",
      name: "Le Grand Bleu", zh: "碧海蓝天", badge: "bolt",
      photo: "le-grand-bleu.jpg",
      method: "Shake & top", glass: "Highball", ice: "Fill the glass",
      ingredients: [
        { any: ["orange_juice", "mango_juice", "passion_fruit_juice", "lemon"], amt: 45, unit: "ml", cardLabel: "Tropical juice", label: "Orange, mango, passion fruit or lemon juice", labelZh: "橙汁、芒果汁、百香果汁或柠檬汁", note: "lemon juice: only {15 ml}", noteZh: "柠檬汁只用 {15 ml}" },
        { any: ["blue_curacao", "melon_liqueur"], amt: 15, unit: "ml", cardLabel: "Curaçao / melon liqueur", label: "Blue curaçao or melon liqueur", labelZh: "蓝橙力娇酒或蜜瓜利口酒", note: "in the glass; melon liqueur goes with lemon juice", noteZh: "进杯；用柠檬汁时配蜜瓜利口酒" },
        { id: "blue_curacao", amt: 15, unit: "ml", note: "in the shaker", noteZh: "进雪克壶" },
        { id: "white_rum", amt: 30, unit: "ml" },
        { id: "lemon", amt: 15, unit: "ml" },
        { id: "lemon_lime_soda", unit: "top" }
      ],
      steps: [
        "Fill a highball glass with ice. Add {45 ml} juice and {15 ml} blue curaçao (or {15 ml} lemon juice and {15 ml} melon liqueur), and stir.",
        "Top with Sprite or 7UP until the glass is about 80% full.",
        "Shake {30 ml} white rum, {15 ml} blue curaçao and {15 ml} lemon juice with ice.",
        "Strain it slowly over the top to fill the glass."
      ],
      stepsZh: [
        "高球杯加满冰，倒入 {45 ml} 果汁和 {15 ml} 蓝橙力娇酒（也可以换成 {15 ml} 柠檬汁和 {15 ml} 蜜瓜利口酒），搅匀。",
        "加雪碧或七喜到八分满。",
        "把 {30 ml} 白朗姆酒、{15 ml} 蓝橙力娇酒和 {15 ml} 柠檬汁加冰摇匀。",
        "慢慢滤到最上面，把杯子加满。"
      ],
      tags: ["Fruity", "Citrusy", "Fizzy", "Highball"],
      flavor: { sweet: 4, sour: 2, bitter: 0, strong: 2, refreshing: 4 }
    },
    {
      id: "hand-smashed-lemon-tea",
      name: "Hand-Smashed Lemon Tea", zh: "手打柠檬茶", badge: "bolt",
      method: "Muddle & shake", glass: "Highball", ice: "Dirty pour (the shaker ice)",
      ingredients: [
        { id: "citron", amt: 1, unit: "whole", note: "sliced", noteZh: "切片" },
        { id: "vodka", amt: 40, unit: "ml" },
        { id: "black_tea", amt: 100, unit: "ml", label: "Black tea, brewed and cooled", labelZh: "红茶（泡好放凉）" },
        { id: "simple_syrup", amt: 35, unit: "ml" }
      ],
      steps: [
        "Slice the citron. Put the slices and a few ice cubes in a shaker, and pound them hard with a muddler until the juice comes out.",
        "Add more ice, the vodka, black tea and simple syrup, and shake.",
        "Pour everything, ice and citron included, into a highball glass."
      ],
      stepsZh: [
        "香水柠檬切片，和几块冰一起放进雪克壶，用捣棒用力捶打出汁。",
        "再加冰，倒入伏特加、红茶和糖浆，摇匀。",
        "连冰带柠檬全部倒入高球杯。"
      ],
      tags: ["Citrusy", "Muddled", "Highball", "Mocktail"],
      mocktail: "Leave out the vodka: the classic hand-smashed lemon tea.",
      mocktailZh: "不放伏特加，就是原版的手打柠檬茶。",
      flavor: { sweet: 3.5, sour: 3, bitter: 1, strong: 2, refreshing: 5 }
    },
    {
      id: "between-the-sheets",
      name: "Between the Sheets", zh: "床笫之间",
      method: "Shake", glass: "Coupe",
      ingredients: [
        { id: "white_rum", amt: 1, unit: "oz" },
        { id: "cognac", amt: 1, unit: "oz" },
        { id: "triple_sec", amt: 1, unit: "oz" },
        { id: "lemon", amt: 2 / 3, unit: "oz" }
      ],
      steps: [
        "Shake the white rum, cognac, triple sec and lemon juice with ice.",
        "Strain into a chilled coupe."
      ],
      stepsZh: [
        "把白朗姆酒、干邑白兰地、橙皮利口酒和柠檬汁加冰摇匀。",
        "滤入冰过的碟形杯。"
      ],
      tags: ["Citrusy", "Spirit-forward", "Straight Up"],
      flavor: { sweet: 3, sour: 3, bitter: 0, strong: 4, refreshing: 2 }
    },
    {
      id: "stinger",
      name: "Stinger", zh: "毒刺",
      photo: "stinger.jpg",
      method: "Stir", glass: "Coupe",
      ingredients: [
        { id: "cognac", amt: 50, unit: "ml" },
        { id: "creme_de_menthe", amt: 20, unit: "ml", label: "White crème de menthe", labelZh: "白薄荷利口酒" },
        { id: "mint", label: "Mint sprig", labelZh: "薄荷枝", garnish: true }
      ],
      steps: [
        "Stir the cognac and crème de menthe with ice in a mixing glass.",
        "Strain into a chilled coupe.",
        "Garnish with a mint sprig."
      ],
      stepsZh: [
        "把干邑白兰地和薄荷利口酒加冰倒入调酒杯，搅拌。",
        "滤入冰过的碟形杯。",
        "用一枝薄荷装饰。"
      ],
      tags: ["Herbal", "Spirit-forward", "Straight Up"],
      flavor: { sweet: 3, sour: 0, bitter: 0, strong: 4, refreshing: 3 }
    },
    {
      id: "corpse-reviver-2",
      name: "Corpse Reviver #2", zh: "亡者复苏 2 号",
      method: "Shake", glass: "Coupe",
      ingredients: [
        { id: "gin", amt: 1, unit: "oz" },
        { id: "triple_sec", amt: 1, unit: "oz", label: "Cointreau (or another triple sec)", labelZh: "君度（或其他橙皮利口酒）" },
        { id: "lillet_blanc", amt: 1, unit: "oz" },
        { id: "lemon", amt: 1, unit: "oz" },
        { id: "orange_peel", label: "Orange peel", labelZh: "橙皮", garnish: true }
      ],
      steps: [
        "Shake the gin, Cointreau, Lillet Blanc and lemon juice with ice.",
        "Strain into a chilled coupe.",
        "Garnish with an orange peel."
      ],
      stepsZh: [
        "把金酒、君度、利莱白开胃酒和柠檬汁加冰摇匀。",
        "滤入冰过的碟形杯。",
        "用一片橙皮装饰。"
      ],
      tips: ["The classic version rinses the glass with a little absinthe first."],
      tipsZh: ["经典做法会先用一点苦艾酒把杯子涮一下。"],
      tags: ["Citrusy", "Sour", "Straight Up"],
      flavor: { sweet: 3, sour: 4, bitter: 1, strong: 3, refreshing: 4 }
    },
    {
      id: "vieux-carre",
      name: "Vieux Carré", zh: "老广场",
      method: "Stir", glass: "Coupe",
      ingredients: [
        { any: ["rye", "bourbon", "canadian_whisky"], amt: 1, unit: "oz", label: "Whisky", labelZh: "威士忌", choices: true },
        { id: "cognac", amt: 1, unit: "oz" },
        { id: "sweet_vermouth", amt: 1, unit: "oz" },
        { id: "benedictine", amt: 1, unit: "barspoon" },
        { id: "orange_peel", label: "Orange peel", labelZh: "橙皮", garnish: true },
        { id: "cherry", label: "Cherry", labelZh: "樱桃", garnish: true }
      ],
      steps: [
        "Stir the whisky, cognac, sweet vermouth and Bénédictine with ice in a mixing glass.",
        "Strain into a chilled coupe.",
        "Garnish with an orange peel and a cherry."
      ],
      stepsZh: [
        "把威士忌、干邑白兰地、甜味美思和法国廊酒加冰倒入调酒杯，搅拌。",
        "滤入冰过的碟形杯。",
        "用一片橙皮和一颗樱桃装饰。"
      ],
      tips: ["Classic recipes also add 2 dashes each of Peychaud's and Angostura bitters."],
      tipsZh: ["经典做法还会加 Peychaud's 苦精和安高天娜苦精各 2 抖。"],
      tags: ["Spirit-forward", "Herbal", "Straight Up"],
      flavor: { sweet: 3, sour: 0, bitter: 1, strong: 5, refreshing: 0 }
    },
    {
      id: "when-the-smoke-cleared",
      name: "When the Smoke Cleared", zh: "烟消云散",
      method: "Shake", glass: "Rocks", ice: "Fill the glass",
      ingredients: [
        { id: "mezcal", amt: 1.5, unit: "oz" },
        { id: "aperol", amt: 0.5, unit: "oz" },
        { id: "lime", amt: 0.75, unit: "oz" },
        { id: "pineapple_juice", amt: 0.75, unit: "oz" },
        { id: "ginger_syrup", amt: 0.5, unit: "oz" }
      ],
      steps: [
        "Shake the mezcal, Aperol, lime juice, pineapple juice and ginger syrup with ice.",
        "Strain into a rocks glass filled with ice."
      ],
      stepsZh: [
        "把梅斯卡尔、阿佩罗、青柠汁、菠萝汁和姜糖浆加冰摇匀。",
        "滤入装满冰的古典杯。"
      ],
      tags: ["Smoky", "Tropical", "Sour", "Rocks", "Mocktail"],
      mocktail: "Leave out the mezcal and Aperol: shake the lime juice, pineapple juice and ginger syrup, strain over ice, and top with {2 oz} club soda. (It loses the smoke.)",
      mocktailZh: "不放梅斯卡尔和阿佩罗：青柠汁、菠萝汁和姜糖浆摇匀，滤入加冰的杯子，再加 {2 oz} 苏打水。（没有烟熏味了。）",
      flavor: { sweet: 3, sour: 3, bitter: 1, strong: 3, refreshing: 3 }
    },
    {
      id: "french-martini",
      name: "French Martini", zh: "法式马天尼",
      method: "Shake", glass: "Martini or coupe",
      ingredients: [
        { id: "vodka", amt: 1.5, unit: "oz" },
        { id: "raspberry_liqueur", amt: 0.5, unit: "oz", label: "Chambord or other raspberry liqueur", labelZh: "香博或其他覆盆子利口酒" },
        { id: "pineapple_juice", amt: [1.5, 2], unit: "oz" },
        { id: "raspberries", label: "Fresh raspberries on a pick", labelZh: "新鲜覆盆子，用酒签串起", garnish: true }
      ],
      steps: [
        "Shake the vodka, Chambord and pineapple juice with ice.",
        "Strain into a martini glass or coupe.",
        "Garnish with fresh raspberries on a pick."
      ],
      stepsZh: [
        "把伏特加、香博和菠萝汁加冰摇匀。",
        "滤入马天尼杯或碟形杯。",
        "用酒签串上新鲜覆盆子装饰。"
      ],
      tags: ["Fruity", "Straight Up"],
      flavor: { sweet: 3, sour: 1, bitter: 0, strong: 2, refreshing: 3 }
    },
    {
      id: "hurricane",
      name: "Hurricane", zh: "飓风",
      method: "Shake", glass: "Hurricane", ice: "Fill the glass",
      ingredients: [
        { id: "white_rum", amt: [1.5, 2], unit: "oz", cardLabel: "White & dark rum" },
        { id: "dark_rum", amt: [1.5, 2], unit: "oz", cardLabel: "White & dark rum" },
        { id: "passion_fruit_juice", amt: 2, unit: "oz" },
        { id: "orange_juice", amt: 1, unit: "oz", cardLabel: "Orange & lime juice" },
        { id: "lime", amt: 0.5, unit: "oz", cardLabel: "Orange & lime juice" },
        { any: ["simple_syrup", "passion_fruit_syrup"], amt: [0.5, 1], unit: "oz", cardLabel: "Syrup", label: "Simple syrup or passion fruit syrup", labelZh: "简单糖浆或百香果糖浆" },
        { id: "grenadine", amt: 0.5, unit: "oz" },
        { id: "orange_slice", label: "Orange slice", labelZh: "橙片", garnish: true },
        { id: "cherry", label: "Cherry", labelZh: "樱桃", garnish: true }
      ],
      steps: [
        "Shake the white rum, dark rum, passion fruit juice, orange juice, lime juice, simple syrup (or passion fruit syrup) and grenadine with ice.",
        "Strain into a hurricane glass filled with ice.",
        "Garnish with an orange slice and a cherry."
      ],
      stepsZh: [
        "把白朗姆酒、黑朗姆酒、百香果汁、橙汁、青柠汁、简单糖浆（或百香果糖浆）和红石榴糖浆加冰摇匀。",
        "滤入装满冰的飓风杯。",
        "用橙片和樱桃装饰。"
      ],
      tags: ["Tropical", "Fruity", "Rocks", "Mocktail"],
      mocktail: "Leave out both rums: shake the juices, syrup and grenadine, strain over ice, and top with {2 oz} club soda.",
      mocktailZh: "两种朗姆酒都不放：果汁、糖浆和红石榴糖浆摇匀，滤入加冰的杯子，再加 {2 oz} 苏打水。",
      flavor: { sweet: 4, sour: 2, bitter: 0, strong: 4, refreshing: 3 }
    }
  ]
};
