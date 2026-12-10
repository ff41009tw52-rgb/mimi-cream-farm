export const sources = {
  watering: {name:'維吉尼亞州農業推廣中心｜盆栽澆水', url:'https://www.pubs.ext.vt.edu/content/dam/pubs_ext_vt_edu/spes/spes-804/SPES-804.pdf'},
  cuttings: {name:'農業部農業知識入口網｜香草扦插法', url:'https://kmweb.moa.gov.tw/ws.php?id=71'},
  rooting: {name:'愛荷華州立大學農業推廣中心｜枝條扦插與發根', url:'https://yardandgarden.extension.iastate.edu/how-to/how-propagate-houseplants-stem-tip-cuttings'},
  herbs: {name:'明尼蘇達大學農業推廣中心｜居家香草栽培', url:'https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/growing-herbs'},
  seed: {name:'明尼蘇達大學農業推廣中心｜播種與育苗', url:'https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/starting-seeds-indoors'},
  fertilizer: {name:'明尼蘇達大學農業推廣中心｜盆栽施肥與澆水', url:'https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/fertilizing-and-watering-container-plants'},
  pests: {name:'明尼蘇達大學農業推廣中心｜觀察與處理盆栽小蟲', url:'https://extension.umn.edu/garden-and-home/yard-and-garden/yard-and-garden-insects/insects-on-indoor-plants'},
  symptoms: {name:'伊利諾大學農業推廣中心｜葉片異常的可能原因', url:'https://extension.illinois.edu/houseplants/troubleshooting'},
  pots: {name:'伊利諾大學農業推廣中心｜選盆與配土', url:'https://extension.illinois.edu/houseplants/get-started'},
  mugwort: {name:'農業部農業知識入口網｜艾草種植指南', url:'https://kmweb.moa.gov.tw/event/kmgreening/guide.php?func=view&id=61'},
  marigold: {name:'農業部農業知識入口網｜芳香萬壽菊', url:'https://kmweb.moa.gov.tw/theme_data.php?id=43&theme=plant_illustration'},
  mint: {name:'馬里蘭大學農業推廣中心｜薄荷栽培', url:'https://www.extension.umd.edu/resource/growing-mint-home-garden'},
  mintWater: {name:'新加坡國家公園局｜薄荷水插', url:'https://gardeningsg.nparks.gov.sg/files/good%20allotment%20gardening%20practices%20brochure.pdf#page=8'},
  mintSoil: {name:'國立自然科學博物館｜薄荷的種植', url:'https://libknowledge.nmns.edu.tw/nmns/lib/PDF/101/298/3.pdf#page=1'},
  mintSoilTrial: {name:'臺南區農業改良場｜薄荷扦插照顧', url:'https://kmweb.moa.gov.tw/knowledge_view.php?id=13673'},
  mintSeed: {name:'農業部｜薄荷種植指南', url:'https://kmweb.moa.gov.tw/event/kmgreening/guide.php?func=view&id=7'},
  marigoldSoil: {name:'臺中區農業改良場｜芳香萬壽菊扦插', url:'https://kmweb.moa.gov.tw/knowledge_view.php?id=16593'},
  marigoldGrowing: {name:'香港康樂及文化事務署｜芳香萬壽菊栽培', url:'https://www.lcsd.gov.hk/en/green/common/doc/tagelemm_herbs/tagelemm_herbs_leaflet.pdf#page=2'},
  mugwortTiming: {name:'農業部｜蘄艾栽培參考', url:'https://kmweb.moa.gov.tw/theme_data.php?id=118&theme=city_farming'},
  riceWater: {name:'馬里蘭大學農業推廣中心｜洗米水與植物養分', url:'https://ask.extension.org/kb/faq.php?id=862689'}
};

export const rootingEstimates = {
  薄荷: {
    water:{mimi:'薄荷水插約 2 週可以看看枝節附近有沒有冒出小根。天氣較冷時，可能要多等幾天。', sources:['mintWater','rooting']},
    soil:{mimi:'薄荷土插約 7～14 天可能開始發根。讓介質保持微濕，先別把枝條拔起來看。', sources:['mintSoil','mintSoilTrial']},
    general:{mimi:'薄荷扦插約 1～2 週可以開始觀察。水插約 2 週可看看枝節附近有沒有小根，土插約 7～14 天可能開始發根。天氣較冷時，可能要多等幾天。', sources:['mintWater','mintSoil','mintSoilTrial']}
  },
  芳香萬壽菊: {
    water:{mimi:'芳香萬壽菊水插，可以在第 1～2 週拍照比較枝節，記下第一條小根出現的日期。下面的栽培資料記錄的是土插的發根時間。', sources:['marigoldSoil','marigoldGrowing','rooting']},
    soil:{mimi:'芳香萬壽菊土插約 7～14 天可能開始發根。讓介質保持微濕，先別拔起枝條檢查。', sources:['marigoldSoil','marigoldGrowing']},
    general:{mimi:'芳香萬壽菊土插約 7～14 天可能開始發根。如果是水插，可以先在第 1～2 週拍照比較枝節，記下看到小根的日期。', sources:['marigoldSoil','marigoldGrowing','rooting']}
  },
  艾草: {
    water:{mimi:'艾草水插，可以先在第 1～2 週看看水裡的枝節有沒有小根。農業部的蘄艾栽培資料約 3 週～1 個月可發根移植，可用來參考移植階段。', sources:['mugwortTiming','rooting']},
    general:{mimi:'艾草扦插可以先在第 2～3 週記錄枝條和葉片的變化。農業部的蘄艾栽培資料約 3 週～1 個月可發根移植，這是蘄艾移植的參考時間。', sources:['mugwortTiming','cuttings']}
  }
};

export const seedReferences = {
  薄荷:{
    time:{mimi:'薄荷種子在約 20～25°C、土保持微濕時，約 7～10 天可發芽。', sources:['mintSeed']},
    depth:{mimi:'薄荷種子撒在微濕的土上，再覆蓋約 0.5 公分的薄土。播完輕輕給水，讓土保持微濕。', sources:['mintSeed']}
  },
  芳香萬壽菊:{
    time:{mimi:'芳香萬壽菊播種後，介質保持微濕，約 1 週可以觀察有沒有冒出幼苗。', sources:['marigoldGrowing']}
  },
  艾草:{
    time:{mimi:'農業部的蘄艾播種資料約 2 週發芽。若你種的艾草有種子包裝，先看包裝上的天數和適合的溫度。', sources:['mugwortTiming','seed']},
    depth:{mimi:'艾草種子播在微濕的土上，覆蓋薄薄一層土就好。有種子包裝時，可以照包裝上的深度播種。', sources:['mugwort']}
  }
};

export const topics = [
  {
    id:'watering',
    title:'土盆怎麼澆水？',
    cues:['澆水','土很乾','土太乾','土太濕','土壤乾燥','澆多少','澆幾','每次多少水','澆透','盆土濕度','還濕','需要再澆','要再澆嗎'],
    examples:['薄荷需要每天澆水嗎','土乾了要澆多少水','怎麼知道盆土要不要澆水','一次澆水要澆多少','澆太多水會怎樣','幾天澆一次水','艾草放陽台土很乾怎麼辦','扦插時土還濕需要再澆嗎'],
    mimi:'先摸摸土。盆土還濕就先等。已長根的盆栽在土變乾時再慢慢澆，剛扦插的介質保持微濕。有水從盆底流出時，倒掉托盤裡的積水。',
    cream:'記一下今天摸到的是乾、微濕還是很濕。明天再摸一次，比比看哪天盆土乾得快。',
    next:'澆水之前，先確認盆土的濕度。剛扦插的枝條需要介質微濕，有根的盆栽則要看植物種類和天氣。',
    replies:{
      amount:{mimi:({stage})=>{
        const established='已長根的盆栽，土乾了就慢慢澆到盆底開始滴水，再倒掉托盤裡的積水。';
        const cutting='剛土插的枝條，介質保持微濕就好。';
        if (stage==='cutting') return cutting+'摸起來乾了，就慢慢加一點水，摸起來微濕就先停。';
        return stage==='rooted'?established:established+cutting;
      }},
      time:{mimi:({plant,stage})=>stage==='cutting'
        ? '土插先看介質乾濕再澆水。可以每天摸一下，乾了再補水，讓介質保持微濕。'
        : (plant ? plant+'澆水' : '盆栽澆水')+'可以先看土的乾濕。土還濕就先等，已長根的盆栽在土變乾時再慢慢澆。'}
    },
    suggestion:'花盆為什麼要有排水孔？',
    sources:['watering','fertilizer']
  },
  {
    id:'rice-water',
    title:'可以用洗米水澆植物嗎？',
    cues:[],
    examples:[],
    match:text=>text==='洗米水' || (/洗米水/.test(text) && /澆|灌|肥|植物|薄荷|艾草|萬壽菊|水插|土插|扦插/.test(text)),
    mimi:({plant,method})=>method==='water'
      ? '水插用乾淨的清水就好。洗米水的養分多寡不固定，觀察發根時用清水，也比較容易看清楚水質和枝節。'
      : (plant||'香草')+'日常澆水先用清水。洗米水裡可能有少量養分，但每次的含量不一定。需要補肥時，請老師按包裝說明確認用量。',
    cream:'在日記裡記下你用什麼水，也記錄土的乾濕或水是否清澈。',
    next:'觀察日記可以先用清水照顧，記下澆水或換水的日期。',
    suggestion:'要澆多少水？',
    sources:['riceWater','rooting','watering']
  },
  {
    id:'add-water',
    title:'要加水嗎？',
    cues:['加水','補水'],
    examples:['是不是要加水','水插水變少了要補水嗎','盆土乾了可以補水嗎'],
    mimi:'水插時，如果水位低到枝節碰不到水，可以加清水。水變混濁時就換水。土插則先摸摸介質，乾了再補水，讓它保持微濕。',
    cream:'下次可以在容器外記一個水位，或在日記裡記下盆土摸起來的乾濕。',
    next:'補水前先確認是水位下降，還是盆土真的乾了。水插和土插的檢查方式不同。',
    replies:{
      amount:{mimi:({method})=>method==='water'
        ? '加到水能碰到枝條下方的枝節，葉片留在水面上。已長出的根也要保持浸在水裡。'
        : '水插時，加到下方枝節碰得到水，葉片留在水面上。土插時，少量補水到介質微濕即可。'}
    },
    suggestion:'水插多久換水？',
    sources:['rooting','watering']
  },
  {
    id:'cuttings',
    title:'枝條怎麼扦插？',
    cues:['扦插','土插','怎麼插','剪哪裡','留幾片葉','剪幾片葉','剪掉葉子','枝條','枝節','插穗','修剪下葉'],
    examples:['扦插要把葉子剪掉嗎','插枝要剪哪一段','薄荷的扦插要留幾片葉','香草怎麼繁殖','我該從哪裡剪枝條','土插的基本做法'],
    mimi:'請老師幫你選一段健康的枝條。把會埋進介質的那幾片葉子去掉，上面的葉子留著。把一個枝節插入微濕、能排水的介質。',
    cream:'枝節是葉子長出來的地方。拍下枝條剛插好的樣子，放在明亮但沒有烈日直曬的位置，再看看葉子能不能維持挺立。',
    next:'扦插後先顧好濕度和光線。發根時間會隨植物和環境變化，可以拍照記下一天天的變化。',
    replies:{
      amount:{mimi:({method,plant},text)=>{
        if (/剪(?:多長|幾公分)|(?:枝條|插穗)(?:本身)?(?:要|大概|差不多|留|需要)*(?:幾公分|多長|長度)/.test(text)) {
          return plant==='薄荷'
            ? '薄荷可以先選約 5～10 公分長的健康枝條。剪下後保留頂端的葉片。'
            : '不少香草可先選約 10 公分長、帶頂芽的健康枝條。挑好後，再看下方枝節適合插在哪裡。';
        }
        return method==='water'
          ? '水插先保留頂端的葉片，摘掉會泡進水裡的葉片。看枝節的位置，就知道哪幾片需要摘。'
          : '先留頂端的葉片，去掉會埋進介質的葉片。可以讓至少一個枝節埋進介質，葉片留在土面上。';
      },sources:['cuttings','rooting','mintSeed']},
      decision:{when:(_context,text)=>/葉/.test(text),mimi:'可以剪掉會埋進介質或泡進水裡的葉片。頂端的葉片留著。'}
    },
    suggestion:'扦插多久會長根？',
    sources:['cuttings','rooting']
  },
  {
    id:'water-rooting',
    title:'水插怎麼照顧？',
    cues:['水插','插水','換水','水變混濁','水變濁','水混濁','水都變濁','水位','水裝多少','水要加多高','水加多高','水裡發根'],
    shortQueries:['怎麼水插','水插扦插','多久換水','幾天換水','隔幾天換水'],
    examples:['薄荷泡水要多久換一次水','水插時水要加到哪','為什麼瓶裡的水變混濁','將枝條插到水裡有什麼要注意','浸水的葉子要剪掉嗎','水培發根要每天換水嗎','水都變濁了怎麼辦'],
    mimi:'水插可以先每週換水一到兩次。水變混濁時就先換。用乾淨的容器和清水，讓枝條下方的枝節碰到水，並去掉會泡在水裡的葉片。',
    cream:'觀察水位和水的清澈程度。看看下方枝節附近有沒有長出小根。你也可以記下每次換水的日期。',
    next:'可以先把每週換水一到兩次當作觀察起點，再按照水質和老師的做法調整。讓長在水裡的根維持浸在水中。',
    replies:{
      time:{mimi:'水插可以先每週換水一到兩次，也就是每 3～7 天左右檢查並換水。水變混濁就提早換。', cream:'換水前先看看水是否清澈，再記下換水日期。', suggestion:'水插的水要加多高？'},
      amount:{mimi:'加到水能碰到枝條下方的枝節，葉片留在水面上。已長出的根要保持浸在水裡。', cream:'可以在容器外做一個小記號，明天看水位有沒有下降。', suggestion:'水插多久換水？'},
      cause:{
        when:(_context,text)=>/濁|臭|有味道/.test(text),
        mimi:'水變混濁時，先看看有沒有葉片泡在水裡，或有枝條變軟。把泡在水裡的葉片去掉，換成乾淨的水，再觀察。',
        suggestion:'水插多久換水？'
      }
    },
    suggestion:'水插長根後怎麼換盆？',
    sources:['rooting','cuttings']
  },
  {
    id:'roots',
    title:'枝條什麼時候會長根？',
    cues:['長根','沒長根','沒根','發根','生根','根白白','根要多久','幾天有根','會有根','看到根','冒根'],
    examples:['扦插多久才會生根','艾草一直沒長根怎麼辦','水插薄荷幾天才會發根','怎樣知道枝條有沒有長根','發根很慢正常嗎','長出葉子就有根嗎'],
    mimi:'不同植物發根的速度會不一樣。先確認枝條還健康，給它明亮的散射光，讓水插枝條的枝節保持在水中，或讓土插介質維持微濕。',
    cream:'水插可以從容器外找枝節旁的小根。土插先別拔起來看。記下葉片的狀態和變化；冒出新芽只能當作一項線索。',
    next:'如果枝條變黑、變軟或發出異味，先拍照記下變化，再請老師看看。',
    suggestion:'水插長根後怎麼換盆？',
    sources:['cuttings','rooting']
  },
  {
    id:'rooting-product',
    title:'扦插一定要用發根粉嗎？',
    cues:['發根粉','發根劑','發根藥','生根劑','生根粉','生根液','發根液'],
    examples:['枝條要加發根粉嗎','用發根粉會不會比較快長根'],
    mimi:'扦插不一定要用發根粉。有些枝條在合適的水分和光線下就會長根。發根用品是用來幫助長根的，如果想試，先請老師看包裝，確認適不適合你的植物和種法。',
    cream:'可以先記下扦插日期，用照片找枝節附近的變化。',
    next:'先照顧好水分和光線，記下看到新根的日期。',
    suggestion:'扦插多久會長根？',
    sources:['rooting']
  },
  {
    id:'repot',
    title:'長根後怎麼換盆？',
    cues:['換盆','移盆','移植','換土','換到土','移到土','種進土','轉土'],
    shortQueries:['換盆要等多久'],
    examples:['水插的薄荷長根後怎麼種進土','換盆時要怎麼做','有根了能不能移到土裡','水插轉土之後怎麼照顧','想把植物換到新花盆'],
    mimi:'看到枝條長出足量的根後，可以請老師一起移到有排水孔的盆。用微濕、疏鬆的栽培介質輕輕覆住根，先放在明亮、沒有烈日直曬的地方。',
    cream:'剛換盆時觀察葉子是否下垂。維持適度濕潤，再逐步換到適合那種植物的光線。用日記記下換盆日和之後的變化。',
    next:'換盆後先給它一些時間適應。若一直下垂，先看土是否太濕或太乾，並查看放置位置有沒有突然變熱。',
    replies:{
      time:{when:(_context,text)=>!/換盆後.*(?:多久|幾天)|換盆多久/.test(text),mimi:({method})=>method==='water'
        ? '水插可以等根約 2.5 公分長，再請老師一起移到有排水孔的盆。也可以先看看根有沒有好幾條、枝條是否健康。'
        : '可以等枝條長出足夠的根，再移到有排水孔的盆。如果是水插，約 2.5 公分的根可以當作觀察參考。'},
      amount:{mimi:({method},text)=>{
        if (/根/.test(text) && /長|公分/.test(text)) {
          return '可以把約 2.5 公分當作水插枝條換盆前的觀察參考。也看看是不是已經有好幾條根，並請老師一起確認。';
        }
        return method==='water'
          ? '先放少量微濕、疏鬆的介質，再扶著枝條，讓介質輕輕覆住根。葉子留在土面上，盆口留些空間澆水。'
          : '先加一點介質，把原本帶土的植株放進新盆，調到舊土面和新土面差不多高，再用介質填滿四周。盆口留些空間澆水。';
      }}
    },
    suggestion:'要不要曬太陽？',
    sources:['rooting','pots']
  },
  {
    id:'light',
    title:'要放在多亮的地方？',
    cues:['光照','陽光','日照','曬太陽','全日照','太曬','直曬','散射光','放哪裡','窗邊','窗台','窗臺'],
    shortQueries:['要曬','能曬','可以曬','要不要曬','要曬多久'],
    examples:['扦插可以直接曬太陽嗎','薄荷需要陽光嗎','放在陽台會不會太曬','植物沒日照還會長嗎','要放在哪裡才明亮','散射光的意思是什麼'],
    mimi:'剛扦插的枝條先放在明亮、沒有烈日直曬的位置。有根的植物要看種類，再慢慢調整日照。',
    cream:'先記下中午太陽會不會直接照到葉子。若剛換了位置，再留意葉面有沒有突然發白或乾焦。',
    next:'明亮的散射光可以是窗邊有光、但光沒有直接打到葉片的地方。先觀察一天中哪個時段最曬。',
    replies:{
      decision:{mimi:({stage,plant},text)=>{
        if (/窗邊|窗[台臺]/.test(text)) return '可以放在明亮的窗邊。剛扦插時選光線柔和、烈日照不到枝條的位置。';
        if (stage==='rooted') return (plant==='芳香萬壽菊'?'長根並穩定生長的芳香萬壽菊適合日照充足的位置。':'長根後可以逐步增加日照。')+'剛換位置時，先從較柔和的日照開始，再觀察葉片。';
        return '先避開烈日直曬。剛扦插時放在明亮、光線柔和的位置，長根穩定後再依植物的需要調整光線。';
      }},
      time:{mimi:({stage,plant})=>stage==='rooted' && plant==='芳香萬壽菊'
        ? '長根並穩定生長的芳香萬壽菊適合日照充足的位置。剛移到戶外時，從較柔和的日照開始，再慢慢增加。'
        : '剛扦插時先放在明亮、沒有烈日直曬的位置。先觀察中午太陽會不會直接照到葉片，等長根穩定後再調整。'}
    },
    suggestion:'葉子垂下來了怎麼辦？',
    sources:['cuttings','rooting','herbs','symptoms']
  },
  {
    id:'wilt',
    title:'葉子垂下來了怎麼辦？',
    cues:['垂下','軟趴','萎凋','萎蔫','枯萎','沒精神','倒下','葉子軟','下垂'],
    shortQueries:['葉片軟','葉片軟掉','葉子垂'],
    examples:['葉片垂了是不是缺水','我的艾草軟趴趴','扦插葉子一直下垂','植物萎凋但土很濕','噴了水葉子還是軟'],
    mimi:'先摸土和看光線。盆土乾了可按植物需要補水；如果土很濕，就先倒掉積水，看看盆底能不能排水。剛扦插或移盆的枝條也可能暫時下垂。',
    cream:'拍下葉子、記下土是乾還是濕，並想想是不是剛換位置。如果狀況持續變差，帶著紀錄去問老師。',
    next:'光看葉子下垂很難分辨原因。先回想它是突然變垂，還是每天都比前一天更垂，再和澆水紀錄對照。',
    suggestion:'土盆怎麼澆水？',
    sources:['watering','rooting','symptoms']
  },
  {
    id:'yellow',
    title:'葉子變黃了怎麼辦？',
    cues:['黃葉','變黃','泛黃','發黃','黃了','黃斑','葉尖焦','葉緣焦','葉子焦','葉片焦','曬焦','掉葉','葉斑','黑斑','葉子黑','葉片發黑','枯焦'],
    examples:['薄荷的葉子變黃了怎麼辦','底部葉子發黃','葉子長黃點是什麼原因','植物葉尖焦掉了','新葉黃了要加肥料嗎','為什麼葉子出現黑斑'],
    mimi:'葉子變黃、變黑或焦掉，可能跟水分、光線或蟲害有關。先看土是不是一直很濕，再翻看葉背有沒有蟲。如果是換到烈日下之後才出現焦斑，可以先移到明亮、沒有烈日直曬的位置。',
    cream:'記下先變色的是新葉還是老葉，以及變色範圍有沒有擴大。把照片和觀察紀錄帶給老師一起看。',
    next:'先比較昨天和今天的照片，並記下最近一次澆水和換位置的時間。先查清楚線索，再看看要不要調整照顧方式。',
    replies:{
      action:{
        mimi:({method},text)=>/曬焦|乾焦|葉尖焦|葉緣焦/.test(text)
          ? '如果是搬到烈日下才出現焦斑，先移到明亮、沒有烈日直曬的位置。拍照比較焦斑有沒有擴大。'
          : method==='water'
            ? '先看看水有沒有混濁、葉片有沒有泡進水裡，再翻看葉背。記下是新葉還是老葉先變黃。'
            : '先摸摸土有沒有一直很濕，再翻看葉背有沒有蟲。記下是新葉還是老葉先變黃。'
      },
      cause:{mimi:({method},text)=>(/黃/.test(text)?'葉子變黃':'葉片變色')+'可能跟水分、光線或蟲害有關。'+(method==='water'
        ? '先看水有沒有混濁或葉片泡在水裡，再看最近光線有沒有變。'
        : '先比較最近是不是改了澆水方式或換了位置，再看看葉背。')},
      decision:{mimi:({method},text)=>/澆|補水/.test(text) && method!=='water'
        ? '先摸土再決定。土還濕就先等。已長根的盆栽如果土乾了，再慢慢澆水。葉片變黃也可能跟光線或蟲害有關。'
        : '先檢查水分、光線和葉背有沒有蟲。記下先變黃的是新葉還是老葉，再請老師一起判斷。'}
    },
    suggestion:'葉背有蟲怎麼辦？',
    sources:['symptoms','watering','pests']
  },
  {
    id:'soil',
    title:'花盆和土怎麼選？',
    cues:['排水孔','排水','積水','介質','培養土','盆栽土','底部有洞','花盆','用什麼土','盆底'],
    examples:['用什麼土做香草扦插','花盆底下沒有洞可以嗎','培養土怎麼選','土一直積水怎麼辦','盆栽的排水孔有什麼用','種植的介質是什麼'],
    mimi:'先選底下有排水孔的乾淨花盆，再用疏鬆、能排水的栽培介質。剛扦插的枝條要讓介質微濕，避免一直泡水。',
    cream:'澆水時看看多的水能不能從盆底流出。記下你用了哪種土，之後就能比不同花盆的土乾得有多快。',
    next:'可以先請老師看看花盆大小和介質。若盆底有托盤，澆水後要檢查裡面有沒有積水。',
    replies:{
      cause:{mimi:'排水孔可以讓多餘的水流出去。土一直泡在水裡時，根比較難得到空氣。'},
      decision:{mimi:'先選底下有排水孔的盆。若想用沒有洞的外盆，可以把有洞的內盆放進去，澆水後倒掉外盆裡的積水。'}
    },
    suggestion:'土盆怎麼澆水？',
    sources:['pots','cuttings','watering']
  },
  {
    id:'seed',
    title:'播種和育苗怎麼開始？',
    cues:['種子','播種','育苗','出苗','發芽','埋多深','撒種','種菜','菜苗'],
    shortQueries:['種子怎麼種'],
    examples:['播種前要準備什麼','種子要埋多深','種菜怎麼育苗','種子沒發芽怎麼辦','菜苗剛出來要怎麼照顧','種子發芽前要噴水嗎'],
    mimi:'先看種子包裝上的時間和播種深度。用有排水孔的育苗容器與微濕的介質。播完輕輕給水，避免沖走種子，發芽後記得給幼苗適合的光。',
    cream:'在盆上寫好植物名和播種日期。每天看看土的濕度，記下第一顆種子從哪裡冒出來。',
    next:'不同種子的發芽時間和適合溫度不一樣。先看看種子包裝，記下播種日期，等發芽時用照片留下紀錄。',
    replies:{
      amount:{mimi:'有包裝就照包裝上的播種深度。有些種子需要光才能發芽，適合播在表面或只蓋薄薄一層介質。'}
    },
    suggestion:'剛發芽要施肥嗎？',
    sources:['seed']
  },
  {
    id:'seed-fertilizer',
    title:'剛發芽要施肥嗎？',
    cues:[],
    examples:[],
    match:text=>/發芽藥/.test(text) || (
      /發芽|冒芽|出芽|新芽|小芽|幼苗|子葉|真葉/.test(text) &&
      /肥|營養液/.test(text) && !/扦插|水插|土插|插穗|枝條/.test(text)
    ),
    mimi:'種子剛發芽，先不用施肥。等幼苗長出幾片真葉，再請老師看需不需要補肥。扦插枝條若冒出新芽，先確認有沒有長根。',
    productNote:'如果「發芽藥」是用品名稱，先請老師看包裝，確認它是不是肥料。',
    cream:'看看最早長出的葉子，和後來冒出的葉子長得一不一樣。',
    next:'等幼苗長出幾片真葉，再看看用的是已經有肥料的培養土，還是需要補肥的栽培介質。',
    stageReplies:{
      'true-leaves':{
        mimi:'已有真葉，可以先請老師看看培養土需不需要補肥。如果土裡本來有肥，幼苗也持續長新葉，可以先照原來的方式照顧。若需要補肥，再和老師一起看包裝用量。',
        cream:'記下有幾片真葉，也看看這幾天有沒有長出新的葉片。',
        suggestion:'怎麼分辨子葉和真葉？'
      }
    },
    suggestion:'怎麼分辨子葉和真葉？',
    sources:['seed']
  },
  {
    id:'true-leaves',
    title:'怎麼分辨子葉和真葉？',
    cues:['子葉','真葉'],
    examples:['什麼是真葉','種子的第一片葉子叫什麼'],
    mimi:'種子發芽時，先看到的種子葉叫子葉。後來從幼苗頂端長出的新葉叫真葉，通常會慢慢長成這種植物原本的葉形。',
    cream:'可以畫下最早出現的葉子，再畫下後來長出的葉子，比比看形狀和葉緣。',
    next:'從幼苗頂端找最新的葉片，和最早出現、位置較低的葉片比較。',
    suggestion:'發芽跟長根一樣嗎？',
    sources:['seed']
  },
  {
    id:'sprout-or-root',
    title:'發芽跟長根一樣嗎？',
    cues:[],
    examples:[],
    match:text=>/發芽|冒芽|新芽/.test(text) && /發根|長根/.test(text) && /一樣|差別|分辨|不同|等於/.test(text),
    mimi:'發芽是長出新芽，發根是長出新根。扦插枝條冒出新芽時，還要另外看看有沒有長根。水插可以從容器外看下方枝節，土插先別拔起來。',
    cream:'把「看到新芽」和「看到根」分開記在日記裡。',
    next:'水插時可找找看枝節旁邊有沒有長出細細的小根。',
    suggestion:'扦插多久會長根？',
    sources:['rooting']
  },
  {
    id:'fertilizer',
    title:'什麼時候施肥？',
    cues:['施肥','肥料','追肥','營養液','加肥','需要肥','要用肥','氮肥','催根','糖水','牛奶','咖啡渣','肥傷'],
    examples:['扦插可以加肥料嗎','剛栽種要不要施肥','施肥過量怎麼辦','薄荷需要加營養液嗎','糖水可以幫扦插發根嗎','葉子變黃能不能多放肥料'],
    mimi:'剛扦插的枝條先顧水分和光線。等長根、開始穩定生長後，再請老師按植物和介質的狀況決定要不要施肥。使用肥料時依包裝說明。',
    cream:'先記下植物有沒有長根、冒新葉，以及葉子開始變色的日期。也一起看看盆土濕不濕、光線有沒有改變。',
    next:'如果老師說可以施肥，先一起確認植物的種類、肥料名稱和包裝用量，並記在日記裡。',
    replies:{
      time:{mimi:'等枝條長根、開始穩定生長後，再請老師看看土和植物需不需要施肥。可以先觀察有沒有持續長出新葉。'},
      amount:{mimi:'肥料用量要看包裝和種植的方式。先請老師確認肥料名稱和包裝用量。剛扦插、根還沒長好的枝條先不用施肥。'}
    },
    suggestion:'扦插多久會長根？',
    sources:['cuttings','rooting','fertilizer']
  },
  {
    id:'cutting-trouble',
    title:'扦插枝條變黑或變軟了怎麼辦？',
    cues:['枝條變黑','枝條變軟','枝條黑了','枝條軟掉','莖變黑','莖變軟'],
    examples:['水插的枝條底部黑黑的','扦插的枝條爛了怎麼辦'],
    match:text=>/扦插|水插|土插|枝條|插穗/.test(text) && /發黑|變黑|黑黑|黑掉|變軟|軟掉|腐爛|爛掉|異味|臭味/.test(text) && !/葉(?:子|片)(?:變黑|發黑|黑掉|變軟|軟掉)/.test(text),
    mimi:'枝條底部變黑又變軟，可能開始腐爛。先拍下變色的位置。水插可以檢查水是否混濁，土插可以檢查盆底有沒有積水。請老師一起看看枝條還有沒有健康的部分。',
    cream:'隔天從同一個角度拍照，比比看變黑的地方有沒有擴大。',
    next:'如果變黑範圍擴大，或枝條有臭味，帶著照片和你的觀察紀錄去請老師看。',
    suggestion:'水插多久換水？',
    sources:['rooting','symptoms']
  },
  {
    id:'water-specks',
    title:'水裡的白點是根還是蟲？',
    cues:[],
    examples:[],
    match:text=>/水裡|水中|水插|泡在水|瓶裡/.test(text) &&
      /白點|白白的東西|白色小點|白色點點/.test(text) && !/葉背|葉面|葉片上|葉子上/.test(text),
    mimi:'先看白點在哪裡。固定在枝節附近、慢慢變成細根的，可能是新根。如果白點自己在水裡會移動，可以拍一小段影片，請老師一起辨認。',
    cream:'今天先從容器外拍張照片，明天再從同一個角度拍，看看白點的位置和形狀有沒有變。',
    next:'隔著容器觀察白點有沒有連著枝節，再和昨天拍的照片比一比。',
    suggestion:'怎麼知道枝條已經長根了？',
    sources:['rooting']
  },
  {
    id:'pests',
    title:'葉片上有蟲怎麼辦？',
    cues:['小蟲','小白蟲','蟲害','害蟲','蚜蟲','紅蜘蛛','有蟲','長蟲','小飛蟲','白點','葉子有洞','葉背','蟲咬'],
    examples:['看到葉背有小蟲怎麼辦','薄荷的葉子被咬了','葉面白點旁邊有蟲','盆邊有小飛蟲','小蟲要怎麼分辨','葉子破洞是不是被蟲吃'],
    mimi:'先把這盆和其他植物隔開，拍下葉子正面、背面以及蟲的位置。如果無法移動，就先記好位置並請老師一起看。',
    cream:'看看蟲有沒有在移動、集中在葉背還是靠近盆土。把看到的細節寫進日記，才能和老師討論適合的處理方法。',
    next:'可以先記下小蟲的大小、顏色和出現位置，拿照片請老師確認，再一起決定怎麼處理。',
    suggestion:'葉子變黃了怎麼辦？',
    sources:['pests']
  },
  {
    id:'mint',
    title:'薄荷平常怎麼照顧？',
    cues:['薄荷怎麼種','薄荷怎麼照顧','照顧薄荷','栽種薄荷','養薄荷','薄荷盆栽','薄荷會蔓延'],
    shortQueries:['薄荷'],
    examples:['新手怎麼種薄荷','薄荷盆栽要注意什麼','怎麼照顧薄荷','薄荷為什麼一直往外長','薄荷適合種盆裡嗎'],
    mimi:'薄荷通常喜歡稍微濕潤、又能排水的土。它會向外延伸，所以用自己的盆種，會比較好照顧和觀察。',
    cream:'找找靠近土面的枝條有沒有往外走。可以每次從同一面拍照，看看新枝往哪個方向長。',
    next:'先看看薄荷種在盆裡還是地上。用手摸一下土，再決定要不要澆水。',
    suggestion:'薄荷每天都要澆水嗎？',
    sources:['mint','watering']
  },
  {
    id:'mugwort',
    title:'艾草怎麼種？',
    cues:['艾草怎麼種','種艾草','艾草怎麼養','養艾草','照顧艾草','艾草盆栽'],
    shortQueries:['艾草'],
    examples:['艾草可以種在盆裡嗎','小盆栽的艾草要怎麼種','艾草怎麼種比較好','盆栽艾草怎麼照顧'],
    mimi:'艾草可以種在有排水孔的盆裡。用能排水的介質，別讓盆底積水。剛扦插先讓介質微濕；長根後再依土的乾濕澆水。',
    cream:'拍下第一天的枝條和葉片，等有變化再從同一面拍。看看它有沒有長出新枝，並記下放在陽台還是窗邊。',
    next:'艾草的盆底排水很重要。若澆完水還積在托盤裡，可以倒掉，再記下這次土乾了多久。',
    suggestion:'艾草用什麼土？',
    sources:['mugwort','cuttings']
  },
  {
    id:'marigold',
    title:'芳香萬壽菊怎麼養？',
    cues:['芳香萬壽菊怎麼養','芳香萬壽菊怎麼種','照顧芳香萬壽菊','種芳香萬壽菊','芳香萬壽菊適合','芳香萬壽菊容易垂'],
    shortQueries:['芳香萬壽菊','萬壽菊'],
    examples:['芳香萬壽菊怎麼養','芳香萬壽菊比較喜歡太陽嗎','種芳香萬壽菊要注意什麼','芳香萬壽菊枝條很容易垂'],
    mimi:'芳香萬壽菊長根、開始穩定生長後，適合日照充足的位置。剛扦插的枝條較容易萎凋，先用微濕的介質，放在明亮、沒有烈日直曬的地方。',
    cream:'比較早上和中午葉片的樣子，記下它在哪個時段容易下垂。較高的枝條若往一側倒，可以請老師看看是否需要支架。',
    next:'先分辨你的是剛扦插的枝條，還是已經長根的植株。這兩個時期要放的位置會不一樣。',
    suggestion:'芳香萬壽菊可以曬太陽嗎？',
    sources:['marigold','cuttings']
  },
  {
    id:'planting',
    title:'怎麼種？',
    cues:[],
    shortQueries:['怎麼種','怎麼開始種','如何種植'],
    examples:[],
    mimi:'手上是種子，就按包裝上的深度播種，讓土保持微濕。手上是枝條，就請老師幫你找健康的枝節，用扦插的方式種。',
    cream:'先看看你手上的是種子，還是從原本植株剪下的枝條。',
    next:'準備好有排水孔的盆，再依種子或枝條選擇種法。',
    suggestion:'枝條怎麼扦插？',
    sources:['seed','cuttings']
  }
];
