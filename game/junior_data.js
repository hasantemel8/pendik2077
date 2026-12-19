// tools/make_junior_data.py üretir; elle düzenleme
export const JUNIOR_DATA = {
 "juniors": {
  "berk": {
   "name": "Asistan Berk",
   "role": "Acil Tıp · 1. yıl",
   "f": false
  },
  "dilara": {
   "name": "Asistan Dilara",
   "role": "Acil Tıp · 1. yıl",
   "f": true
  }
 },
 "scen": [
  {
   "id": "tube",
   "j": "berk",
   "open": [
    [
     "j",
     "Abi, şey... yedi numaradaki travmalıya göğüs tüpü takmaya çalıştım. Takamadım abi.",
     "jr_tube_o_0"
    ],
    [
     "j",
     "Kaburgaya dayandım, bir türlü geçemedim. Hasta da bana \"kasap mısın oğlum\" dedi.",
     "jr_tube_o_1"
    ]
   ],
   "opts": [
    {
     "me": [
      "me",
      "Yıl olmuş 2077, hâlâ bir tüpü takamadın mı oğlum? Çekil, göstereyim.",
      "jr_tube_p0_0"
     ],
     "rep": [
      [
       "j",
       "Haklısın abi, rezil oldum. İzliyorum, not alıyorum.",
       "jr_tube_r0_0"
      ]
     ],
     "ok": true,
     "proc": "tube"
    },
    {
     "me": [
      "me",
      "Kaburganın üst kenarından gir, alt kenarda damar sinir paketi var. Künt diseksiyon, parmağını sok, sonra tüp. Bir daha dene.",
      "jr_tube_p1_0"
     ],
     "rep": [
      [
       "j",
       "Üst kenar, künt diseksiyon... tamam abi. Gidiyorum, bu sefer takacağım.",
       "jr_tube_r1_0"
      ],
      [
       "me",
       "Takamazsan nöbet listesinde bayramı sana yazarım, haberin olsun.",
       "jr_tube_r1_1"
      ],
      [
       "j",
       "Abi yapma ya! Tamam, takacağım.",
       "jr_tube_r1_2"
      ]
     ],
     "ok": true
    },
    {
     "me": [
      "me",
      "Bana ne oğlum, hasta senin değil mi? Git bir daha dene.",
      "jr_tube_p2_0"
     ],
     "rep": [
      [
       "j",
       "Abi ama hasta morarıyor... Peki, tamam.",
       "jr_tube_r2_0"
      ],
      [
       "me",
       "Dur dur, gel. Morarıyorsa iş ciddi. Göster bakayım.",
       "jr_tube_r2_1"
      ]
     ],
     "ok": false,
     "proc": "tube"
    }
   ]
  },
  {
   "id": "intub",
   "j": "dilara",
   "open": [
    [
     "j",
     "Hocam! Üç numarayı entübe edemedim. İki deneme oldu, satürasyon seksen sekize düştü.",
     "jr_intub_o_0"
    ],
    [
     "j",
     "Kordları göremiyorum hocam, her yer salya.",
     "jr_intub_o_1"
    ]
   ],
   "opts": [
    {
     "me": [
      "me",
      "Dur! Denemeyi bırak, önce maske balonla oksijenle. Aspiratörü aç, sonra beraber bakarız.",
      "jr_intub_p0_0"
     ],
     "rep": [
      [
       "j",
       "Tamam hocam, balonluyorum. Satürasyon toparlanıyor.",
       "jr_intub_r0_0"
      ],
      [
       "me",
       "Aferin. Üçüncü deneme benden. Videolaringoskopu getir.",
       "jr_intub_r0_1"
      ]
     ],
     "ok": true,
     "proc": "intub"
    },
    {
     "me": [
      "me",
      "Bir daha dene, üçüncüde olur. Ben de ilk yılımda böyleydim.",
      "jr_intub_p1_0"
     ],
     "rep": [
      [
       "j",
       "Hocam... satürasyon yetmiş beş! Bradikardi başladı!",
       "jr_intub_r1_0"
      ],
      [
       "me",
       "Tamam tamam, çekil! Balon maske! Hiç denemeye devam edilir mi böyle?",
       "jr_intub_r1_1"
      ]
     ],
     "ok": false,
     "proc": "intub"
    },
    {
     "me": [
      "me",
      "2077'de hâlâ tüpü kordlardan geçiremiyorsak yazık bize. Gel, laringoskopu tutuşundan başlayalım.",
      "jr_intub_p2_0"
     ],
     "rep": [
      [
       "j",
       "Hocam ben laringoskopu bıçak gibi tutuyordum galiba.",
       "jr_intub_r2_0"
      ],
      [
       "me",
       "Bileğini kırma, kolunla kaldır. Hadi, birlikte.",
       "jr_intub_r2_1"
      ]
     ],
     "ok": true,
     "proc": "intub"
    }
   ]
  },
  {
   "id": "potas",
   "j": "berk",
   "open": [
    [
     "j",
     "Abi, diyaliz hastasının potasyumu altı virgül sekiz çıktı. EKG'de sivri T var.",
     "jr_potas_o_0"
    ],
    [
     "j",
     "Kayeksalat versem, sabaha düşer herhalde, değil mi abi?",
     "jr_potas_o_1"
    ]
   ],
   "opts": [
    {
     "me": [
      "me",
      "Sabaha hasta kalmaz oğlum. Önce kalsiyum glukonat, kalbi koru. Sonra insülin dekstroz, salbutamol nebül. Nefrolojiyi de ara.",
      "jr_potas_p0_0"
     ],
     "rep": [
      [
       "j",
       "Kalsiyum, insülin, salbutamol. Tamam abi, koşuyorum!",
       "jr_potas_r0_0"
      ],
      [
       "me",
       "Koş koş. Kalsiyumu yavaş ver, monitörden ayrılma.",
       "jr_potas_r0_1"
      ]
     ],
     "ok": true
    },
    {
     "me": [
      "me",
      "Ver kayeksalatı, sabah bakarız.",
      "jr_potas_p1_0"
     ],
     "rep": [
      [
       "j",
       "Abi... monitörde QRS genişledi galiba.",
       "jr_potas_r1_0"
      ],
      [
       "me",
       "Ne duruyorsun! Kalsiyum glukonat, şimdi! Önce kalbi koruyoruz, kayeksalat çay kaşığıyla deniz boşaltmak gibi.",
       "jr_potas_r1_1"
      ]
     ],
     "ok": false
    },
    {
     "me": [
      "me",
      "Diyalize hemen bağlansın, başka bir şeye gerek yok.",
      "jr_potas_p2_0"
     ],
     "rep": [
      [
       "j",
       "Abi diyaliz ekibi kırk dakikaya gelirmiş.",
       "jr_potas_r2_0"
      ],
      [
       "me",
       "O zaman beklerken kalsiyum, insülin dekstroz, salbutamol. Diyaliz kesin tedavi ama köprüyü kurman lazım.",
       "jr_potas_r2_1"
      ]
     ],
     "ok": false
    }
   ]
  },
  {
   "id": "trop",
   "j": "dilara",
   "open": [
    [
     "j",
     "Hocam, ishalli yaşlı teyzenin troponini biraz yüksek çıktı. Kardiyolojiyi arayayım mı?",
     "jr_trop_o_0"
    ],
    [
     "j",
     "Geçen sefer Doktor Selin bana telefonda çok kızdı da...",
     "jr_trop_o_1"
    ]
   ],
   "opts": [
    {
     "me": [
      "me",
      "Önce EKG ve kliniğe bak. Göğüs ağrısı yok, böbreği bozuk, hipovolemik. Seri troponin al, artış varsa ara. Ararken de EKG'yi hazır tut.",
      "jr_trop_p0_0"
     ],
     "rep": [
      [
       "j",
       "Tamam hocam. Seri troponin, EKG... Sonra notlarımla arayacağım.",
       "jr_trop_r0_0"
      ],
      [
       "me",
       "Bak, hazırlıklı ararsan kimse sana kızmaz. Kızarsa da bana yönlendir.",
       "jr_trop_r0_1"
      ]
     ],
     "ok": true
    },
    {
     "me": [
      "me",
      "Ara tabii, troponin yüksekse hep kardiyoloji bakar.",
      "jr_trop_p1_0"
     ],
     "rep": [
      [
       "j",
       "Aradım hocam... Doktor Selin \"EKG'ye baktın mı kızım\" dedi, kapattı.",
       "jr_trop_r1_0"
      ],
      [
       "me",
       "Haklı. Önce EKG, öykü, seri troponin. Sonra yine ararız, bu sefer beraber.",
       "jr_trop_r1_1"
      ]
     ],
     "ok": false
    }
   ]
  },
  {
   "id": "lp",
   "j": "berk",
   "open": [
    [
     "j",
     "Abi LP yapıyorum, üç kere kemiğe çarptım. Hasta \"doktor bey kemik mi topluyorsun\" dedi.",
     "jr_lp_o_0"
    ],
    [
     "j",
     "Ben galiba LP'yi sevmiyorum abi.",
     "jr_lp_o_1"
    ]
   ],
   "opts": [
    {
     "me": [
      "me",
      "LP de seni sevmiyor zaten. Hastayı fetal pozisyona al, iğneyi göbeğe doğru hafif sefalad ver. Çekil, göstereyim.",
      "jr_lp_p0_0"
     ],
     "rep": [
      [
       "j",
       "Fetal pozisyon, sefalad... Tamam abi, kamera kayıtta, izliyorum.",
       "jr_lp_r0_0"
      ]
     ],
     "ok": true,
     "proc": "lp"
    },
    {
     "me": [
      "me",
      "Daha kalın iğne al, kemiği deler geçersin.",
      "jr_lp_p1_0"
     ],
     "rep": [
      [
       "j",
       "Abi... bu doğru mu? Hemşire Ece bana garip garip baktı.",
       "jr_lp_r1_0"
      ],
      [
       "me",
       "Şaka yaptım oğlum, kalın iğne baş ağrısı yapar. Gel, beraber yapalım.",
       "jr_lp_r1_1"
      ]
     ],
     "ok": false,
     "proc": "lp"
    }
   ]
  },
  {
   "id": "simit",
   "j": "berk",
   "open": [
    [
     "j",
     "Abi kantinden simit aldım, sana da aldım. Bir de... yeşil alanda yirmi hasta bekliyor.",
     "jr_simit_o_0"
    ],
    [
     "j",
     "Hepsine ben mi bakayım?",
     "jr_simit_o_1"
    ]
   ],
   "opts": [
    {
     "me": [
      "me",
      "Simit kabul, hastalar senin çömez. Takıldığında çağır, ama her soğuk algınlığı için değil.",
      "jr_simit_p0_0"
     ],
     "rep": [
      [
       "j",
       "Anlaşıldı abi. Bir de çay getireyim mi?",
       "jr_simit_r0_0"
      ],
      [
       "me",
       "Getir, ama hastaları bekletme. Kıdem böyle bir şey oğlum.",
       "jr_simit_r0_1"
      ]
     ],
     "ok": null
    },
    {
     "me": [
      "me",
      "Yarısı senin, yarısı benim. Ama ben kırmızı alandayım, yeşilin hepsi senin.",
      "jr_simit_p1_0"
     ],
     "rep": [
      [
       "j",
       "Abi bu hesapta bir yanlışlık var ama... tamam.",
       "jr_simit_r1_0"
      ],
      [
       "me",
       "Matematik değil bu, hiyerarşi. Hadi bakalım.",
       "jr_simit_r1_1"
      ]
     ],
     "ok": null
    }
   ]
  },
  {
   "id": "ng",
   "j": "dilara",
   "open": [
    [
     "j",
     "Hocam, GİS kanamalı amcaya nazogastrik takmaya çalıştım, sonda ağzından çıktı.",
     "jr_ng_o_0"
    ],
    [
     "j",
     "Amca da \"kızım ben de bunu istemiyorum zaten\" dedi.",
     "jr_ng_o_1"
    ]
   ],
   "opts": [
    {
     "me": [
      "me",
      "Amca haklı. Burnu ölç, başı hafif öne eğik, yutkundururken ilerlet. Ağızdan çıkıyorsa kıvrılıyordur; sondayı soğut, sertleşsin.",
      "jr_ng_p0_0"
     ],
     "rep": [
      [
       "j",
       "Soğutmak! Aklıma hiç gelmedi hocam. Hemen deniyorum.",
       "jr_ng_r0_0"
      ],
      [
       "me",
       "Bak bakalım, bu sefer mideye gitsin, amca da gönlünü versin.",
       "jr_ng_r0_1"
      ]
     ],
     "ok": true
    },
    {
     "me": [
      "me",
      "2077'de hâlâ nazogastrikle mi uğraşıyoruz? Bırak, endoskopi zaten bakacak.",
      "jr_ng_p1_0"
     ],
     "rep": [
      [
       "j",
       "Hocam gastroenteroloji kırk dakikaya gelecekmiş.",
       "jr_ng_r1_0"
      ],
      [
       "me",
       "Olsun. Endoskopiye kadar kanamayı izlemen lazım, tak şunu. Başı öne eğ, yutkundur.",
       "jr_ng_r1_1"
      ]
     ],
     "ok": false
    }
   ]
  }
 ],
 "back": {
  "berk": {
   "hi": [
    [
     "j",
     "Abi sen efsanesin! Ben bunu bir ayda öğrenemem.",
     "jr_back_berk_hi_0"
    ],
    [
     "me",
     "Öğrenirsin. Ben de ilk yılımda kaburga saydım durdum.",
     "jr_back_berk_hime_0"
    ]
   ],
   "mid": [
    [
     "j",
     "Tamam abi, oldu. Bu sefer bir sonrakini ben yapacağım.",
     "jr_back_berk_mid_0"
    ],
    [
     "me",
     "Tamam, bir sonraki senin. Ben de arkanda olacağım.",
     "jr_back_berk_midme_0"
    ]
   ],
   "lo": [
    [
     "j",
     "Abi... sen de biraz zorlandın ama. Merak etme, kimseye söylemem.",
     "jr_back_berk_lo_0"
    ],
    [
     "me",
     "Söylersen nöbet listesinde bayramı sana yazarım.",
     "jr_back_berk_lome_0"
    ]
   ]
  },
  "dilara": {
   "hi": [
    [
     "j",
     "Abi sen efsanesin! Ben bunu bir ayda öğrenemem.",
     "jr_back_dilara_hi_0"
    ],
    [
     "me",
     "Öğrenirsin. Ben de ilk yılımda kaburga saydım durdum.",
     "jr_back_dilara_hime_0"
    ]
   ],
   "mid": [
    [
     "j",
     "Tamam abi, oldu. Bu sefer bir sonrakini ben yapacağım.",
     "jr_back_dilara_mid_0"
    ],
    [
     "me",
     "Tamam, bir sonraki senin. Ben de arkanda olacağım.",
     "jr_back_dilara_midme_0"
    ]
   ],
   "lo": [
    [
     "j",
     "Abi... sen de biraz zorlandın ama. Merak etme, kimseye söylemem.",
     "jr_back_dilara_lo_0"
    ],
    [
     "me",
     "Söylersen nöbet listesinde bayramı sana yazarım.",
     "jr_back_dilara_lome_0"
    ]
   ]
  }
 },
 "pres": {
  "berk": {
   "o": [
    "j",
    "Hocam, bir hastayı muayene ettim. Size sunabilir miyim?",
    "jr_pres_berk_o_0"
   ],
   "p0": [
    "me",
    "Anlat bakalım. Gel, dosyaya beraber bakalım.",
    "jr_pres_berk_p0_0"
   ],
   "r0": [
    "j",
    "Tamam hocam, dosyayı açıyorum.",
    "jr_pres_berk_r0_0"
   ],
   "p1": [
    "me",
    "Güzel. Tetkiklerini iste, monitöre al, sonuçlar çıkınca bana gel.",
    "jr_pres_berk_p1_0"
   ],
   "r1": [
    "j",
    "Tamam hocam, kan tahlilleri ve EKG istiyorum. Çıkınca gelirim.",
    "jr_pres_berk_r1_0"
   ]
  },
  "dilara": {
   "o": [
    "j",
    "Hocam, bir hastayı muayene ettim. Size sunabilir miyim?",
    "jr_pres_dilara_o_0"
   ],
   "p0": [
    "me",
    "Anlat bakalım. Gel, dosyaya beraber bakalım.",
    "jr_pres_dilara_p0_0"
   ],
   "r0": [
    "j",
    "Tamam hocam, dosyayı açıyorum.",
    "jr_pres_dilara_r0_0"
   ],
   "p1": [
    "me",
    "Güzel. Tetkiklerini iste, monitöre al, sonuçlar çıkınca bana gel.",
    "jr_pres_dilara_p1_0"
   ],
   "r1": [
    "j",
    "Tamam hocam, kan tahlilleri ve EKG istiyorum. Çıkınca gelirim.",
    "jr_pres_dilara_r1_0"
   ]
  }
 }
};
