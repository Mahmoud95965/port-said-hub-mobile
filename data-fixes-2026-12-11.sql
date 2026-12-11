-- ===============================================================
-- Port Said Hub — data fixes for the places table (website + app)
-- Prepared: 2026-12-11 (from a live read of Supabase, project txnmrfhctdbmgpipqiay)
-- HOW TO RUN: paste the sections you want into the Supabase SQL editor
-- and run them. Sections A-D are the approved fixes; Section E is
-- optional (area labels) — skip it if you don't want those changes.
-- Nothing here touches the offers table, auth, or any other table.
-- ===============================================================

-- DISCOUNT RE-VERIFICATION (Mahmoud asked to confirm again — أكد تاني):
--   * places.discount_percent = 10 for ALL 198 active places, zero exceptions
--     (checked live 11 Dec 2026; the 10 comes from the seed schema DEFAULT 10,
--     not from any real offer).
--   * The offers table has exactly ONE live offer: +90 (20% / 20% / 30% + free hour).
--     Its discount lives in the offers table, NOT in places.discount_percent,
--     so zeroing the places column does NOT touch the +90 offer on the site/app.
--   * The live website /places page shows NO per-place discount; the mobile app
--     is the only place rendering the fake 'خصم 10%' badge (PlaceCard renders it
--     only when discount > 0, so setting it to 0 hides the badge automatically).
--   * The website points/coupon screens read hardcoded local data, not this column.

-- ---------- BEFORE (run first, just to record the starting counts) ----------
SELECT count(*) AS total_places FROM places;
SELECT discount_percent, count(*) FROM places GROUP BY discount_percent;
SELECT count(*) AS places_with_phone FROM places WHERE phone IS NOT NULL AND phone <> '';
SELECT count(*) AS bad_desc FROM places WHERE description_ar LIKE '%بيانات ناقصة%';

-- ================= SECTION A: zero the fake 10% discount ==================
-- 198 rows. No place really offers 10% (verified: the only live offer is +90,
-- stored in the offers table with its own tiers).
UPDATE places SET discount_percent = 0, updated_at = now() WHERE discount_percent <> 0;

-- ============ SECTION B: phones extracted from descriptions =================
-- 158 places get their real phone moved from description_ar into the phone
-- column (local format, no spaces, so the tel: call button works).
-- 137 mobile (01x) + 21 Port Said landlines (066). Each number below was
-- found in that place's own description. 2 rows were deliberately skipped
-- (see notes at the end of this file): الجوهرة الشامية (Syrian +963 number)
-- and KFC (19019 hotline). 39 rows have no phone anywhere in their data.
UPDATE places SET phone = '01100080890', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000001'; -- فنار بورسعيد (The Lighthouse of Port Said)
UPDATE places SET phone = '01015817727', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000002'; -- ساحة مصر
UPDATE places SET phone = '01284040481', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000008'; -- History Garden (حديقة التاريخ)
UPDATE places SET phone = '01009832431', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000011'; -- حديقة المنتزه - بورفؤاد (Montazah Park)
UPDATE places SET phone = '01221771275', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000013'; -- Port said beach
UPDATE places SET phone = '01149181112', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000017'; -- سوهو سكوير (Suho Square)
UPDATE places SET phone = '01099933313', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000018'; -- ملاهي فن سكوير
UPDATE places SET phone = '01099933313', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000019'; -- Fun city (ملاهي فن سيتي)
UPDATE places SET phone = '01226090994', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000021'; -- اكوا بارك سيتي مول
UPDATE places SET phone = '0663332211', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000023'; -- سينما الكروان (El Karawan Cinema)
UPDATE places SET phone = '01098062537', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000024'; -- Cinematy - سينمتي
UPDATE places SET phone = '01142418979', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000027'; -- المركز الثقافي الترفيهي ببورسعيد
UPDATE places SET phone = '0663212189', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000028'; -- Playstation GAME IIN
UPDATE places SET phone = '01281016470', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000029'; -- Fantasy playstation
UPDATE places SET phone = '0663400012', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000030'; -- نادي هواة الصيد
UPDATE places SET phone = '01000131068', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000031'; -- نادى القوات البحرية
UPDATE places SET phone = '0663348501', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000032'; -- Shooting Club Port Said Beach
UPDATE places SET phone = '01205181940', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000033'; -- Alfa Piatto
UPDATE places SET phone = '01208899089', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000034'; -- Ibn Hamido Seafood Restaurant
UPDATE places SET phone = '01204444602', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000035'; -- Portofish
UPDATE places SET phone = '01279999208', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000036'; -- دكن
UPDATE places SET phone = '01211113078', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000037'; -- مطعم الخديوي فرع محمد علي بورسعيد
UPDATE places SET phone = '01211113078', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000038'; -- مطعم الخديوي فرع الشاطئ
UPDATE places SET phone = '01555636423', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000039'; -- مطعم الخديوي
UPDATE places SET phone = '01003004554', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000040'; -- عالم البحار
UPDATE places SET phone = '01096962800', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000041'; -- Hook Sea Food Restaurant مطعم هوك للاسماك
UPDATE places SET phone = '01228829616', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000042'; -- مطعم كاجو للماكولات البحرية
UPDATE places SET phone = '0663235242', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000043'; -- El Kastan Fish Restaurant الكاستن
UPDATE places SET phone = '01500036625', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000044'; -- الجندي للمأكولات البحرية
UPDATE places SET phone = '01211244138', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000045'; -- Azooz Seafood
UPDATE places SET phone = '01288718008', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000046'; -- مطعم المتولي فول وفلافل
UPDATE places SET phone = '01212143313', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000047'; -- Elgabas Restaurant
UPDATE places SET phone = '01276661617', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000048'; -- مطعم المصرى
UPDATE places SET phone = '01220746609', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000049'; -- مطعم ابو العز &ضياء
UPDATE places SET phone = '01212845466', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000050'; -- ibnyahiarestaurant
UPDATE places SET phone = '01066840463', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000051'; -- كشري شوقي للكشري و المعجنات
UPDATE places SET phone = '01147078166', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000052'; -- كشري هند
UPDATE places SET phone = '01277766690', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000054'; -- Moodz Burger (طرح البحر - عبد السلام عارف)
UPDATE places SET phone = '01282123438', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000055'; -- Buns
UPDATE places SET phone = '0663207887', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000057'; -- High Burger (عاطف السادات - خلف إستاد المصري)
UPDATE places SET phone = '01068755707', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000058'; -- Pizza & Pasta
UPDATE places SET phone = '01011507967', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000059'; -- Big Pizza
UPDATE places SET phone = '01277381832', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000060'; -- بيتزا روكا بورسعيد
UPDATE places SET phone = '01212879900', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000061'; -- Chicago pizza
UPDATE places SET phone = '01222258199', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000062'; -- كبابجي التميمي بورسعيد
UPDATE places SET phone = '0663201599', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000063'; -- كبابجي الوهيبي ش السوق
UPDATE places SET phone = '01096473317', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000064'; -- البسيوني الكبابجي
UPDATE places SET phone = '0663685047', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000065'; -- كبابجي الداوي
UPDATE places SET phone = '01275130005', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000066'; -- Mr Mshawy مطعم مستر مشاوى
UPDATE places SET phone = '01159556555', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000067'; -- The Grill House
UPDATE places SET phone = '0663229986', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000068'; -- عبدة كفتة Abdou Kofta
UPDATE places SET phone = '01224447166', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000069'; -- Al-Zanaty Grill House & Restaurant
UPDATE places SET phone = '01553599036', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000070'; -- طعم زمان
UPDATE places SET phone = '0663235700', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000071'; -- Bity/مطعم بيتي
UPDATE places SET phone = '01214444108', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000072'; -- بوخارست بلاك فرع بورسعيد
UPDATE places SET phone = '01030690221', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000073'; -- Spazio restaurant&cafe - port said
UPDATE places SET phone = '01090111195', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000074'; -- Avenue restaurant & cafe
UPDATE places SET phone = '01201101274', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000075'; -- Opera Town Lounge
UPDATE places SET phone = '01008797989', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000076'; -- اللورد السوري
UPDATE places SET phone = '01011142902', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000077'; -- راشد السوري
UPDATE places SET phone = '01207075207', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000079'; -- جراند شاورما بور فؤاد
UPDATE places SET phone = '01211558464', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000080'; -- الدمشقي
UPDATE places SET phone = '01063176448', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000081'; -- Dragon chopsticks
UPDATE places SET phone = '01033845554', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000082'; -- Brost Altaza
UPDATE places SET phone = '01220303283', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000083'; -- Turbo fried chicken
UPDATE places SET phone = '01285266224', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000085'; -- دجاج زرمبة فرع نادي الجمارك
UPDATE places SET phone = '01022236289', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000086'; -- Kufta
UPDATE places SET phone = '01204727206', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000087'; -- Heart Attack
UPDATE places SET phone = '01200034310', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000089'; -- Oldies comfort food
UPDATE places SET phone = '01202425555', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000090'; -- Brooklyn’s
UPDATE places SET phone = '0663333970', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000091'; -- Makane Cafe
UPDATE places SET phone = '01007000873', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000092'; -- Central Perk
UPDATE places SET phone = '01018330889', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000093'; -- Rankers espresso
UPDATE places SET phone = '01274753933', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000094'; -- Taby’s Cafe
UPDATE places SET phone = '01070091239', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000095'; -- The White Noise Effect
UPDATE places SET phone = '01031145100', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000096'; -- Crowd specialty coffee
UPDATE places SET phone = '01204335693', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000097'; -- جلال كافيه
UPDATE places SET phone = '01210854346', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000098'; -- Windy Café
UPDATE places SET phone = '01200078733', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000099'; -- Cavio cafe
UPDATE places SET phone = '01286348227', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000100'; -- Cafe Abu zaid beach
UPDATE places SET phone = '01278370700', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000101'; -- Elmandra Cafe & restaurant -المندره كافيه بورسعيد
UPDATE places SET phone = '01006639397', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000102'; -- دعيه بيتش (Doaiah Beach & Kite Club)
UPDATE places SET phone = '01220721466', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000104'; -- Toledo cafe (بورفؤاد)
UPDATE places SET phone = '01114495211', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000105'; -- فرغلي فروت
UPDATE places SET phone = '01009697801', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000106'; -- سموزي براديس
UPDATE places SET phone = '01205898687', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000108'; -- عصائر وفواكه أبو عمر
UPDATE places SET phone = '01005202987', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000109'; -- معصرة كراويه
UPDATE places SET phone = '01275462887', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000110'; -- معصرة عجوة
UPDATE places SET phone = '01007007946', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000112'; -- Lord pastries shop
UPDATE places SET phone = '01028275666', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000113'; -- حلوانى سامى سالم
UPDATE places SET phone = '01028313222', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000114'; -- حلوانى سامى سالم (فرع الصباح)
UPDATE places SET phone = '0663262828', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000115'; -- حلواني عبده سالم
UPDATE places SET phone = '0663261168', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000116'; -- Chimney Cake
UPDATE places SET phone = '01288881734', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000117'; -- Ice Land Cafe
UPDATE places SET phone = '01067993302', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000118'; -- نوتى نوتيلا
UPDATE places SET phone = '01227371761', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000119'; -- مخبز سان جورج بورسعيد
UPDATE places SET phone = '0663237320', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000120'; -- Taby’s bakery
UPDATE places SET phone = '01289860730', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000121'; -- السوق التجاري ببورسعيد
UPDATE places SET phone = '01224807901', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000123'; -- Sun Mall
UPDATE places SET phone = '01226090994', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000124'; -- City Mall - سيتي مول
UPDATE places SET phone = '01090165100', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000125'; -- El-Noras Grand Mall النورس جراند مول
UPDATE places SET phone = '01558060375', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000126'; -- سوق السمك الجديد (Port Said Fish Market)
UPDATE places SET phone = '01070560190', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000127'; -- Arab DownTown - هايبر داون تاون العرب
UPDATE places SET phone = '01212222802', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000128'; -- هايبر محمود الفار ارض الجولف
UPDATE places SET phone = '01212222802', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000129'; -- محمود الفار فرع مرحبا
UPDATE places SET phone = '01021895879', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000130'; -- هايبر الشرق
UPDATE places SET phone = '01029446505', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000131'; -- هايبر اسواق ستار فرع الحريه
UPDATE places SET phone = '01270990420', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000132'; -- Palais Des Parfums قصر العطور ببورسعيد
UPDATE places SET phone = '01225767970', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000133'; -- بلو بيرد (Blue Bird)
UPDATE places SET phone = '01003235515', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000134'; -- Pretty You
UPDATE places SET phone = '01091338567', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000135'; -- Je t`aime
UPDATE places SET phone = '01208342161', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000136'; -- ريحانه - Rehana
UPDATE places SET phone = '01557989699', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000137'; -- شركة بانسيه بورسعيد لخدمات المحمول
UPDATE places SET phone = '0663206068', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000138'; -- Time Mobile
UPDATE places SET phone = '01285403005', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000139'; -- شركة الأمير موبايل - AlAmir Mobiles company
UPDATE places SET phone = '01030207773', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000140'; -- Mobile City
UPDATE places SET phone = '01220750961', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000141'; -- شركة الباشا لتجارة المحمول (Elbasha star)
UPDATE places SET phone = '01221058659', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000142'; -- The Gift
UPDATE places SET phone = '01283317772', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000144'; -- collection store
UPDATE places SET phone = '01275641878', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000145'; -- Gado store
UPDATE places SET phone = '01222221775', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000146'; -- MB Gift store
UPDATE places SET phone = '01026968886', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000147'; -- Dima (الجمهورية)
UPDATE places SET phone = '01026968886', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000148'; -- Dima (الثلاثيني)
UPDATE places SET phone = '0663238912', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000149'; -- GEDO MAHMOUD
UPDATE places SET phone = '01000582533', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000150'; -- اسواق حمام Outlet
UPDATE places SET phone = '0663240999', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000151'; -- Via ROMA
UPDATE places SET phone = '01211867730', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000152'; -- شحتة سنتر/Shehta Center
UPDATE places SET phone = '01034351011', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000153'; -- zain clothes store
UPDATE places SET phone = '01558789888', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000154'; -- Mines Wear Store
UPDATE places SET phone = '0663200761', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000155'; -- LAVITO
UPDATE places SET phone = '0663232110', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000156'; -- LAVITO Casual wear
UPDATE places SET phone = '01024680888', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000157'; -- lucci menswear
UPDATE places SET phone = '01224102640', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000158'; -- Ibrahem Khoder group
UPDATE places SET phone = '01117747778', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000159'; -- Elmatary Men’s Store
UPDATE places SET phone = '01224549756', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000160'; -- G&H للملابس
UPDATE places SET phone = '0663253850', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000161'; -- Disney Kids Clothes
UPDATE places SET phone = '0663355100', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000162'; -- Reem Center
UPDATE places SET phone = '01020065401', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000163'; -- محل ملابس اطفال Totymozy.kids
UPDATE places SET phone = '01273911147', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000164'; -- Motchi.shoes
UPDATE places SET phone = '01010718170', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000165'; -- Next shoes
UPDATE places SET phone = '01271873348', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000167'; -- Solly
UPDATE places SET phone = '01275279251', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000168'; -- Ghandar shoes
UPDATE places SET phone = '01146072007', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000169'; -- EL-BATAL GYM
UPDATE places SET phone = '01229494905', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000170'; -- Vector Gym
UPDATE places SET phone = '01018865064', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000171'; -- Seven Gym
UPDATE places SET phone = '01274360350', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000172'; -- TOMA GYM توما چيم
UPDATE places SET phone = '01207106334', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000173'; -- 111 Gym & Spa
UPDATE places SET phone = '01005150938', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000174'; -- Gym Station
UPDATE places SET phone = '01035597334', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000175'; -- BRX GYM
UPDATE places SET phone = '01115222888', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000176'; -- Maximum Gym ماكسيمم جيم
UPDATE places SET phone = '01067999058', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000177'; -- Healthy body gym
UPDATE places SET phone = '01279906853', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000178'; -- PadZone - Portsaid
UPDATE places SET phone = '01289178803', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000179'; -- STYLE PADEL
UPDATE places SET phone = '01222111321', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000183'; -- Marom Port Said Resort & Beach
UPDATE places SET phone = '01098197662', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000184'; -- Helnan portsaid beach
UPDATE places SET phone = '01023337880', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000185'; -- قرية النورس (Ganat AL Noras Resort)
UPDATE places SET phone = '01223334488', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000186'; -- ألف ليلة وليلة اكوابارك بورسعيد
UPDATE places SET phone = '01212733370', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000193'; -- Revenge Gym (بورفؤاد)

-- ============ SECTION C: rewrite the 12 'بيانات ناقصة' descriptions ==========
-- Clean user-facing text only, from facts already in each row (name, category,
-- area, location notes). No internal notes, no invented hours/phone.
-- The 4 الجراج shops keep sharing the mall pin for now (see notes at the end).
UPDATE places SET description_ar = 'مطعم في مول الجراج (ديليسيبس باي)، حي الشرق.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000187'; -- Salma — الجراج
UPDATE places SET description_ar = 'مطعم في مول الجراج (ديليسيبس باي)، حي الشرق.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000188'; -- Mama (ماما) — الجراج
UPDATE places SET description_ar = 'فرع كشري شوقي في مول الجراج (ديليسيبس باي)، حي الشرق.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000189'; -- كشري شوقي — فرع الجراج
UPDATE places SET description_ar = 'فرع مطعم الخديوي في مول الجراج (ديليسيبس باي)، حي الشرق.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000190'; -- الخديوي — فرع الجراج
UPDATE places SET description_ar = 'جيم في 8 شارع الجمهورية، برج الأمل، بجوار كشري هند، بورفؤاد.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000191'; -- Marvel Gym — فرع بورفؤاد
UPDATE places SET description_ar = 'جيم في مول جولدن زون، بجوار مسجد التوحيد، حي الشرق.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000192'; -- Marvel Gym — فرع بورسعيد
UPDATE places SET description_ar = 'جيم في شارع الجمهورية، برج أبو القاسم، بورفؤاد.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000193'; -- Revenge Gym (بورفؤاد)
UPDATE places SET description_ar = 'فندق اقتصادي في حي الشرق، مناسب للطلاب.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000194'; -- فندق بدر
UPDATE places SET description_ar = 'فندق في حي الشرق.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000195'; -- أراكان بورسعيد (Arakan)
UPDATE places SET description_ar = 'فندق في شارع شكري القوتلي، حي الشرق.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000196'; -- فندق ريستا بورسعيد (Resta)
UPDATE places SET description_ar = 'فندق في شارع طرح البحر، حي الشرق.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000197'; -- فندق بالما بورسعيد (Palma)
UPDATE places SET description_ar = 'بيت شباب تابع لجمعية بيوت الشباب المصرية، مناسب للزوار.', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000198'; -- بيت الشباب بورسعيد (نزل الشباب)

-- ================= SECTION D: name fixes (3 only) ==========================
-- Brand names were left untouched per Mahmoud's decision; only these 3 errors:
-- 1) backslash typo in the statue name (verified: the name has no backslash).
-- 2) 'Playstation GAME IIN' -> 'GAME INN' (the business calls itself GAME INN:
--    its own Facebook description says 'GAME INN a new playstation gaming center'
--    and its page URL is facebook.com/gameinnplaystation).
-- 3) 'ibnyahiarestaurant' -> 'مطعم ابن يحيى' (Google lists it as مطعم ابن يحيى،
--    rating 4.1, 128 reviews — exactly this row; the slug is its Facebook handle).
UPDATE places SET name_ar = 'Welcome Goodbye Port Said statue', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000016'; -- was: Welcome\ Goodbye Port Said statue
UPDATE places SET name_ar = 'Playstation GAME INN', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000028'; -- was: Playstation GAME IIN
UPDATE places SET name_ar = 'مطعم ابن يحيى', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000050'; -- was: ibnyahiarestaurant
-- Keep the maps link text in sync with the new names (query_place_id untouched):
UPDATE places SET maps_url = 'https://www.google.com/maps/search/?api=1&query=Welcome%20Goodbye%20Port%20Said%20statue&query_place_id=ChIJXbknjDmf-RQRqgN4WxUiF9M', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000016';
UPDATE places SET maps_url = 'https://www.google.com/maps/search/?api=1&query=Playstation%20GAME%20INN&query_place_id=ChIJZRClsmGc-RQRYnfDLIboDZI', updated_at = now() WHERE id = '30000000-0000-0000-0000-000000000028';

-- ================= SECTION E (OPTIONAL): area labels ========================
-- Skip this whole section if you want to keep the current labels.
-- After these updates the districts become one fixed list of 7:
-- الشرق (80)، العرب (39)، المناخ (33)، بورفؤاد (23)، الزهور (20)، الجنوب (2)، الضواحي (1).
UPDATE places SET area_ar = 'العرب', updated_at = now() WHERE area_ar = 'العرب (البازار)'; -- 7 rows: البازار is a neighbourhood inside حي العرب
UPDATE places SET area_ar = 'الجنوب', updated_at = now() WHERE area_ar = 'الجنوب / محمية أشتوم'; -- 1 row: Ashtoum protectorate is in the south
UPDATE places SET area_ar = 'الزهور', updated_at = now() WHERE area_ar = 'التعاونيات، حي الزهور'; -- 1 row: +90, التعاونيات is inside حي الزهور
-- The combined west label below is COMMENTED OUT on purpose: it covers 33 rows
-- ('المناخ / العرب (غرب)') and renaming them all to المناخ is a judgement call.
-- Uncomment it only if you agree; otherwise leave the label as-is.
-- UPDATE places SET area_ar = 'المناخ', updated_at = now() WHERE area_ar = 'المناخ / العرب (غرب)'; -- 33 rows

-- ---------- AFTER (run after the sections above, to confirm) -----------------
SELECT count(*) AS total_places FROM places;
SELECT discount_percent, count(*) FROM places GROUP BY discount_percent;
SELECT count(*) AS places_with_phone FROM places WHERE phone IS NOT NULL AND phone <> '';
SELECT count(*) AS bad_desc_left FROM places WHERE description_ar LIKE '%بيانات ناقصة%';
SELECT area_ar, count(*) FROM places GROUP BY area_ar ORDER BY count(*) DESC;
SELECT id, name_ar, phone FROM places WHERE id IN (SELECT id FROM places WHERE name_ar IN ('Welcome Goodbye Port Said statue','Playstation GAME INN','مطعم ابن يحيى'));

-- ---------- NOTES: rows deliberately left untouched --------------------------
-- * مطعم الجوهرة الشامية للمأكولات السورية بور سعيد (id ...78): its description
--   gives a Syrian number (+963 997 085 794) and even flags it ('بكود سوريا').
--   Not an Egyptian number — left without a phone. Decide separately if you want it.
-- * KFC | Port Said Tarh El Bahr (id ...88): description gives '19019', the KFC Egypt
--   national hotline, not the branch's own number. Left without a phone.
-- * 39 rows have no phone anywhere (public places/parks/beaches + the 11
--   بيانات-ناقصة rows above + the 2 above). They stay without a phone.
-- * 4 الجراج shops (Salma, Mama, كشري شوقي, الخديوي — فرع الجراج) still share the
--   mall pin (31.2702847, 32.306178) — only their descriptions were fixed.
-- * Same number on 2 sibling branches (kept as-is, both descriptions list it):
--   ملاهي فن سكوير + Fun city (01099933313)؛ الخديوي فرع محمد علي + فرع الشاطئ
--   (01211113078)؛ محمود الفار أرض الجولف + فرع مرحبا (01212222802)؛
--   Dima الجمهورية + Dima الثلاثيني (01026968886).
-- * visit_points = 20 on all 198 rows was NOT changed (points system is postponed;
--   out of scope for this fix).
-- * The +90 offer description in the OFFERS table says 'خصم 10% على الساعة' while
--   its own tiers are 20% / 20% / 30% + free hour — that text contradicts its tiers.
--   Not changed here (different table); flagging it for Mahmoud to fix separately.
-- * Marvel Gym branch addresses were kept from the old descriptions, but the old text
--   flagged them as 'مش مؤكد' (from a directory, not confirmed). If you want them
--   verified against Google, check before publishing.
