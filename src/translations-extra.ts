// Gujarati source | Hindi | English. Kept separate from business data.
const rows = `
કારીગર અથવા વસ્તુ શોધો|कारीगर या वस्तु खोजें|Search artisan or item
કામનો PDF|काम का PDF|Work history PDF
નવું પેકેટનું કામ|नया पैकेट कार्य|New packet job
૧૦૦ નંગના પેકેટ બનાવો|100 नग के पैकेट बनाएँ|Make packets of 100 pieces
આપેલો જથ્થો (સ્ટોકના એકમમાં)|दी गई मात्रा (स्टॉक इकाई में)|Quantity issued in stock units
સ્ટોકના એક એકમમાં નંગ|प्रति स्टॉक इकाई नग|Pieces per stock unit
માલ કારીગરને આપો|कारीगर को माल दें|Issue goods to artisan
અન્ય કામની નોંધ|अन्य कार्य की प्रविष्टि|Other work entry
આપેલો જથ્થો|दी गई मात्रा|Quantity issued
કુલ નંગ|कुल नग|Total pieces
નોંધ સુધારો|प्रविष्टि सुधारें|Edit entry
નોંધ રદ કરો|प्रविष्टि रद्द करें|Clear entry
નોંધ રદ કરીને સ્ટોક પરત ગોઠવવો છે?|प्रविष्टि रद्द करके स्टॉक समायोजित करें?|Clear this entry and reverse its stock movements?
PDF / WhatsApp શેર કરો|PDF / WhatsApp साझा करें|Share PDF / WhatsApp
બંચનો સ્ટોક શોધો|बंच का स्टॉक खोजें|Search bunch stock
વસ્તુ અથવા સાઇઝ શોધો|वस्तु या आकार खोजें|Search item or size
બંચ પસંદ કરો|बंच चुनें|Select bunch
કોઈ વસ્તુ મળી નથી|कोई वस्तु नहीं मिली|No items found
બંચમાંથી પેકેટ બનાવો|बंच से पैकेट बनाएँ|Pack bunches into packets
બંચનો સ્ટોક|बंच का स्टॉक|Bunch stock item
આપેલા બંચ|दिए गए बंच|Bunches issued
એક બંચમાં નંગ|प्रति बंच नग|Pieces per bunch
એક પેકેટમાં નંગ|प्रति पैकेट नग|Pieces per packet
પેકેટ દીઠ મજૂરી|प्रति पैकेट मजदूरी|Labour per packet
બંચ કારીગરને આપો|कारीगर को बंच दें|Issue bunches to artisan
મળેલા પેકેટ|प्राप्त पैकेट|Packets received
બાકી પેકેટ|बाकी पैकेट|Packets pending
પેકેટ સ્ટોકમાં લો|पैकेट स्टॉक में लें|Receive packets into stock
એડવાન્સ ક્રેડિટ|अग्रिम जमा|Advance credit
એડવાન્સમાંથી એડજસ્ટ|अग्रिम से समायोजित|Applied from advance
બાકી એડવાન્સ ક્રેડિટ|शेष अग्रिम जमा|Remaining advance credit
ખાતાનું PDF / WhatsApp / પ્રિન્ટ|खाता PDF / WhatsApp / प्रिंट|Account PDF / WhatsApp / Print
અન્ય બિલોની બાકી|अन्य बिलों का बकाया|Other invoices outstanding
ઉપલબ્ધ જમા રકમ|उपलब्ध अग्रिम राशि|Available advance credit
ખાતાની કુલ બાકી|खाते का कुल बकाया|Total account outstanding
ખાતાનું નિવેદન|खाते का विवरण|Account statement
બિલ તારીખે ખાતાની સ્થિતિ|बिल की तारीख पर खाते की स्थिति|Account position on invoice date

આવક–જાવક / ખર્ચ|आय और खर्च|Income & expenses
આવક–જાવક / ખર્ચ હિસાબ|आय और खर्च का हिसाब|Income & expense accounts
ચા-નાસ્તો, સ્ટેશનરી, લાઇટ બિલ, ભાડું અને અન્ય આવક-ખર્ચનો અલગ હિસાબ અહીં રાખો.|चाय, स्टेशनरी, बिजली, किराया और अन्य आय व खर्च यहाँ दर्ज करें।|Track refreshments, stationery, electricity, rent and other income or expenses here.
પ્રકાર|प्रकार|Type
જાવક / ખર્ચ|खर्च|Expense
આવક / જમા|आय / जमा|Income / deposit
ખાતાનું નામ|खाते का नाम|Account name
રકમ (₹)|राशि (₹)|Amount (₹)
રકમ લખો|राशि लिखें|Enter amount
વિગત / નોંધ|विवरण / टिप्पणी|Details / notes
જેમ કે ડિસેમ્બર મહિનાનું લાઇટ બિલ|जैसे दिसंबर का बिजली बिल|e.g. December electricity bill
＋ હિસાબ સેવ કરો|＋ हिसाब सहेजें|＋ Save entry
ખાતાનું નામ ઉમેરો|खाता जोड़ें|Add account
નવું ખાતાનું નામ|नए खाते का नाम|New account name
જેમ કે ટ્રાન્સપોર્ટ ખર્ચ|जैसे परिवहन खर्च|e.g. Transport expense
આવક–જાવકનો સારાંશ|आय और खर्च का सारांश|Income & expense summary
રિપોર્ટ પ્રિન્ટ / PDF|रिपोर्ट प्रिंट / PDF|Print report / PDF
હિસાબની નોંધો|खाते की प्रविष्टियाँ|Account entries
મહિનો પસંદ કરો|महीना चुनें|Select month
કારીગર / બહાર કામ માટે માલ આપ્યો|कारीगर को दिया गया माल|Material issued to artisans
કારીગરને આપેલો માલ સ્ટોકમાંથી ઘટશે. પાછો આવેલો ન વપરાયેલો માલ સ્ટોકમાં ફરી ઉમેરાશે. મજૂરીનો હિસાબ અલગથી રહેશે.|दिया गया माल स्टॉक से घटेगा। लौटाया गया बचा माल स्टॉक में जुड़ेगा। मजदूरी का हिसाब अलग रहेगा।|Issued material reduces stock. Unused returns are added back. Labour payments are tracked separately.
કારીગરનું નામ|कारीगर का नाम|Artisan name
સરનામું / વિસ્તાર|पता / क्षेत्र|Address / area
કામની વિગત|काम का विवरण|Work details
ઉદાહરણ: પેકેટ બનાવવાનું / દુકાનનું કામ|जैसे पैकेट बनाना / दुकान का काम|e.g. Making packets / shop work
વસ્તુ / સાઇઝ (સ્ટોકમાંથી)|आइटम / साइज़ (स्टॉक से)|Item / size (from stock)
આપેલો જથ્થો|दी गई मात्रा|Issued quantity
પરત આવેલો માલ|लौटाया गया माल|Returned material
તૈયાર થયેલા પેકેટ / કામના નંગ|तैयार पैकेट / इकाइयाँ|Finished packets / units
મજૂરી દર (₹ / નંગ)|मजदूरी दर (₹ / इकाई)|Labour rate (₹ / unit)
આપેલી મજૂરી / એડવાન્સ (₹)|दी गई मजदूरी / अग्रिम (₹)|Labour paid / advance (₹)
વપરાયેલો માલ|इस्तेमाल किया गया माल|Material used
કુલ મજૂરી|कुल मजदूरी|Total labour
બાકી મજૂરી|बकाया मजदूरी|Labour due
કામની વિગત સેવ કરો|काम का विवरण सहेजें|Save work details
કારીગરોના કામનો ઇતિહાસ|कारीगरों के काम का इतिहास|Artisan work history
નામ અથવા મોબાઇલ|नाम या मोबाइल|Name or mobile
જૂના બિલ ફરી પ્રિન્ટ કરો|पुराने बिल फिर प्रिंट करें|Reprint previous bills
ખરીદીમાં માલ ઓછો આવે તો નોંધો|खरीद और कम प्राप्त माल दर्ज करें|Record purchases & shortages
વેપારીની વિગતો સાથે ખરીદી નોંધો. મળેલો જથ્થો સ્ટોકમાં આપમેળે ઉમેરાશે; ઓછો આવેલો જથ્થો અને તેની કિંમત Loss તરીકે ગણાશે.|व्यापारी के विवरण के साथ खरीद दर्ज करें। प्राप्त माल स्टॉक में जुड़ेगा; कम मिले माल की कीमत नुकसान में गिनी जाएगी।|Record purchases with supplier details. Received quantities are added to stock; missing quantities are recorded as a loss.
સપ્લાયર / વેપારીનું નામ|आपूर्तिकर्ता / व्यापारी का नाम|Supplier name
વેપારીનું નામ|व्यापारी का नाम|Supplier name
વેપારીનો મોબાઇલ નંબર|व्यापारी का मोबाइल|Supplier mobile
વેપારીનું સરનામું|व्यापारी का पता|Supplier address
બિલ / ઇન્વોઇસ નંબર|बिल / इनवॉइस नंबर|Bill / invoice number
બિલ નંબર|बिल नंबर|Bill number
ખરીદી તારીખ|खरीद की तारीख|Purchase date
ઉદાહરણ: BOPP Bag|उदाहरण: BOPP Bag|e.g. BOPP Bag
ઉદાહરણ: 6×8 inch|उदाहरण: 6×8 inch|e.g. 6×8 inch
મંગાવેલો જથ્થો|मंगाई गई मात्रा|Ordered quantity
મળેલો જથ્થો|प्राप्त मात्रा|Received quantity
ખરીદ ભાવ (₹ / એકમ)|खरीद मूल्य (₹ / इकाई)|Purchase price (₹ / unit)
દર|दर|Rate
ખરીદીના દસ્તાવેજના ફોટા (વૈકલ્પિક)|खरीद के दस्तावेजों की फोटो (वैकल्पिक)|Purchase document photos (optional)
ખરીદીના બિલનો ફોટો|खरीद के बिल की फोटो|Purchase invoice photo
વેપારીનું વિઝિટિંગ કાર્ડ|व्यापारी का विज़िटिंग कार्ड|Supplier visiting card
ઓછો જથ્થો|कम मात्रा|Short quantity
અંદાજિત ખોટ|अनुमानित नुकसान|Estimated loss
આ બિલમાં વસ્તુ ઉમેરો|इस बिल में आइटम जोड़ें|Add item to purchase
આખું ખરીદી બિલ સેવ કરો|पूरा खरीद बिल सहेजें|Save purchase bill
હજુ આ બિલમાં કોઈ વસ્તુ ઉમેરેલી નથી.|इस बिल में अभी कोई आइटम नहीं है।|No items added to this bill yet.
ખરીદીમાં થયેલી ખોટનો હિસાબ|खरीद में नुकसान का हिसाब|Purchase shortage history
વેચાણ અને નફાનો રિપોર્ટ|बिक्री और लाभ की रिपोर्ट|Sales & profit report
વેચાણની વિગતો PDF / પ્રિન્ટ|बिक्री का विवरण PDF / प्रिंट|Sales details PDF / print
સ્ટોકની વિગતો PDF / પ્રિન્ટ|स्टॉक का विवरण PDF / प्रिंट|Stock details PDF / print
ડેટા બેકઅપ (JSON) ડાઉનલોડ|डेटा बैकअप (JSON) डाउनलोड|Download data backup (JSON)
JSON બેકઅપમાંથી ડેટા પાછો લાવો|JSON बैकअप से डेटा वापस लाएँ|Restore data from JSON backup
જૂની JSON બેકઅપ ફાઇલ પસંદ કરીને સ્ટોક અને અન્ય સેવ કરેલી વિગતો પાછી લાવી શકો છો.|पुरानी JSON बैकअप फ़ाइल चुनकर स्टॉक और अन्य विवरण वापस लाएँ।|Select a JSON backup to restore stock and other saved records.
સેવ કરેલા ગ્રાહકમાંથી પસંદ કરો|सहेजे गए ग्राहकों में से चुनें|Select a saved customer
-- ગ્રાહક પસંદ કરો --|-- ग्राहक चुनें --|-- Select customer --
ગ્રાહકનું નામ / મોબાઇલ / સરનામું શોધો|ग्राहक का नाम / मोबाइल / पता खोजें|Search customer name / mobile / address
નામ, મોબાઇલ, સરનામું, ગામ કે અન્ય વિગતો લખો|नाम, मोबाइल, पता, गाँव या अन्य विवरण लिखें|Enter name, mobile, address, village or other details
માલ કોના મારફતે લેવામાં આવ્યો?|माल किसके माध्यम से लिया गया?|Who collected the goods?
સ્ટાફનું નામ / સગાનું નામ / કુરિયરનું નામ લખો|कर्मचारी / रिश्तेदार / कूरियर का नाम लिखें|Enter staff / relative / courier name
ઉદાહરણ: રમેશભાઈ (સ્ટાફ), ગ્રાહકના ભાઈ, ABC Courier|जैसे रमेश (कर्मचारी), ग्राहक के भाई, ABC Courier|e.g. Ramesh (staff), customer's brother, ABC Courier
＋ આ વસ્તુ બિલમાં ઉમેરો|＋ यह आइटम बिल में जोड़ें|＋ Add this item to bill
MRP મુજબ કુલ|MRP के अनुसार कुल|MRP total
ગ્રાહકને કુલ ડિસ્કાઉન્ટ|ग्राहक की कुल छूट|Customer discount
ચૂકવવાની રકમ|देय राशि|Amount payable
ખાસ ડિસ્કાઉન્ટ (આખા બિલ પર)|विशेष छूट (पूरे बिल पर)|Special discount (whole bill)
ટકાવારી (%)|प्रतिशत (%)|Percentage (%)
રૂપિયા (₹)|रुपये (₹)|Rupees (₹)
ડિસ્કાઉન્ટ લખો|छूट लिखें|Enter discount
ખાસ ડિસ્કાઉન્ટ|विशेष छूट|Special discount
અગાઉની બાકી રકમ (₹) — જાતે દાખલ કરો|पुराना बकाया (₹) — स्वयं दर्ज करें|Previous balance (₹) — enter manually
જૂના હિસાબની બાકી રકમ લખો|पुराने खाते की बकाया राशि लिखें|Enter previous outstanding balance
આ એપ શરૂ કરતાં પહેલાંની ગ્રાહક પાસેથી લેવાની બાકી રકમ અહીં લખો.|इस ऐप से पहले का ग्राहक का बकाया यहाँ लिखें।|Enter the customer's outstanding balance from before using this app.
ગ્રાહક પૂરી રકમ આપે તો કુલ ચૂકવવાની રકમ લખો. થોડા પૈસા આપે તો મળેલી રકમ લખો; બાકી રકમ ગ્રાહકના ખાતામાં આપમેળે રહેશે.|पूरा भुगतान मिलने पर पूरी राशि लिखें। आंशिक भुगतान हो तो प्राप्त राशि लिखें; बाकी ग्राहक के खाते में रहेगा।|Enter the amount actually received. Any unpaid balance stays in the customer's account.
આજે મળેલી રોકડ રકમ (₹)|आज प्राप्त नकद (₹)|Cash received today (₹)
રોકડમાં મળેલી રકમ|प्राप्त नकद|Cash received
આજે મળેલી ઓનલાઈન રકમ (₹)|आज प्राप्त ऑनलाइन राशि (₹)|Online amount received today (₹)
UPI / બેંકથી મળેલી રકમ|UPI / बैंक से प्राप्त राशि|Amount received by UPI / bank
ઓનલાઈન પેમેન્ટ માધ્યમ|ऑनलाइन भुगतान का माध्यम|Online payment method
UPI (સામાન્ય)|UPI (सामान्य)|UPI (general)
અન્ય|अन्य|Other
કુલ આજે મળેલ પેમેન્ટ (₹)|आज प्राप्त कुल भुगतान (₹)|Total payment received today (₹)
બાકી રકમ|बकाया राशि|Outstanding balance
જૂના વેચાણના બિલ / ફરી પ્રિન્ટ|पुराने बिक्री बिल / फिर प्रिंट|Sales history / reprint
બિલ નંબર, ગ્રાહકનું નામ અથવા મોબાઇલ શોધો...|बिल नंबर, ग्राहक का नाम या मोबाइल खोजें...|Search bill number, customer name or mobile...
દુકાનનું સરનામું|दुकान का पता|Shop address
ભાવનગર|भावनगर|Bhavnagar
સમય, ઇમેઇલ વગેરે|समय, ईमेल आदि|Hours, email, etc.
હાલનો પાસવર્ડ|वर्तमान पासवर्ड|Current password
પાસવર્ડ બતાવો|पासवर्ड दिखाएँ|Show password
નવો પાસવર્ડ|नया पासवर्ड|New password
નવો પાસવર્ડ ફરી લખો|नया पासवर्ड फिर लिखें|Confirm new password
પાસવર્ડ બદલો|पासवर्ड बदलें|Change password
પાસવર્ડ રિકવરી PIN|पासवर्ड रिकवरी PIN|Password recovery PIN
પાસવર્ડ ભૂલી જાઓ ત્યારે આ 6 આંકડાના PIN થી નવો પાસવર્ડ બનાવી શકશો. PIN યાદ રાખો અને કોઈને આપશો નહીં.|पासवर्ड भूलने पर इस 6 अंकों के PIN से नया पासवर्ड बनाएँ। इसे याद रखें और साझा न करें।|Use this six-digit PIN to reset a forgotten password. Keep it private.
નવો / બદલવાનો Recovery PIN (6 આંકડા)|नया रिकवरी PIN (6 अंक)|New recovery PIN (6 digits)
6 આંકડાનો PIN|6 अंकों का PIN|Six-digit PIN
Recovery PIN ફરી લખો|रिकवरी PIN फिर लिखें|Confirm recovery PIN
PIN ફરી લખો|PIN फिर लिखें|Confirm PIN
Recovery PIN સેવ કરો|रिकवरी PIN सहेजें|Save recovery PIN
PIN બદલવા માટે એપમાં Owner તરીકે Login હોવું જરૂરી છે.|PIN बदलने के लिए मालिक के रूप में लॉग इन करें।|Sign in as the owner to change the recovery PIN.
કર્મચારી એકાઉન્ટ (મહત્તમ 3)|कर्मचारी खाते (अधिकतम 3)|Employee accounts (maximum 3)
કર્મચારીનું નામ|कर्मचारी का नाम|Employee name
નામ|नाम|Name
ઉદાહરણ: staff1|उदाहरण: staff1|e.g. staff1
કર્મચારીનો પાસવર્ડ|कर्मचारी का पासवर्ड|Employee password
પરવાનગી|अनुमति|Permission
વેચાણ અને બિલિંગ|बिक्री और बिलिंग|Sales & billing
સ્ટોક મેનેજમેન્ટ|स्टॉक प्रबंधन|Stock management
વેચાણ અને સ્ટોક|बिक्री और स्टॉक|Sales & stock
કર્મચારી ઉમેરો|कर्मचारी जोड़ें|Add employee
＋ નવો સ્ટોક ઉમેરો|＋ नया स्टॉक जोड़ें|＋ Add new stock
બધો સ્ટોક જુઓ|सारा स्टॉक देखें|View all stock
બારકોડ નંબર, વસ્તુનું નામ અથવા સાઇઝ લખીને શોધી શકો છો. મળેલી વસ્તુ પસંદ કરીને સ્ટોક અને ભાવ અપડેટ કરો.|बारकोड, आइटम का नाम या साइज़ खोजें। आइटम चुनकर स्टॉक और मूल्य बदलें।|Search by barcode, item name or size. Select an item to update its stock and price.
બારકોડ / વસ્તુનું નામ / સાઇઝ|बारकोड / आइटम का नाम / साइज़|Barcode / item name / size
બારકોડ, વસ્તુનું નામ અથવા સાઇઝ લખો|बारकोड, आइटम का नाम या साइज़ लिखें|Enter barcode, item name or size
વસ્તુ શોધો|आइटम खोजें|Find item
તમારી વસ્તુનું નામ લખો|आइटम का नाम लिखें|Enter item name
ઉદાહરણ: 6×8 inch, 10×14 inch, 500 gm અથવા પેકેટ|जैसे 6×8 inch, 10×14 inch, 500 gm या पैकेट|e.g. 6×8 inch, 10×14 inch, 500 gm or packet
જથ્થો (સ્ટોક ન હોય તો ખાલી અથવા 0 રાખો)|मात्रा (स्टॉक न हो तो खाली या 0)|Quantity (leave empty or 0 if unavailable)
સ્ટોક ન હોય તો 0 રાખો|स्टॉक न हो तो 0 रखें|Enter 0 if unavailable
સ્ટોક લોકેશન / ક્યાં રાખ્યો છે|स्टॉक का स्थान|Stock location
ઉદાહરણ: Box No. 1, Rack No. 2|जैसे Box No. 1, Rack No. 2|e.g. Box No. 1, Rack No. 2
ખરીદ કિંમત|खरीद मूल्य|Purchase price
વેચાણ કિંમત|बिक्री मूल्य|Selling price
સ્ટોક યાદીમાં શોધો|स्टॉक सूची में खोजें|Search stock list
વસ્તુ અથવા સાઇઝ લખો...|आइटम या साइज़ लिखें...|Enter item or size...
નવી A4 સ્ટીકર શીટ શરૂ કરો|नई A4 स्टिकर शीट शुरू करें|Start new A4 sticker sheet
સ્ટોક PDF / પ્રિન્ટ|स्टॉक PDF / प्रिंट|Stock PDF / print
કર્મચારી માટે અલગ ભાવપત્રક|कर्मचारी के लिए मूल्य सूची|Employee price list
વિભાગ / વસ્તુ પસંદ કરો|विभाग / आइटम चुनें|Select category / item
વિભાગ પસંદ કરો|विभाग चुनें|Select category
ભાવપત્રક PDF / પ્રિન્ટ કરો|मूल्य सूची PDF / प्रिंट|Price list PDF / print
આ ભાવપત્રકમાં માત્ર વેચાણ ભાવ રહેશે. ખરીદી ભાવ દર્શાવવામાં આવશે નહીં.|इस सूची में केवल बिक्री मूल्य होगा। खरीद मूल्य नहीं दिखेगा।|This price list shows selling prices only. Purchase costs are excluded.
વસ્તુના નામ પ્રમાણે અલગ ફોલ્ડર બનાવવામાં આવે છે. ફોલ્ડર પસંદ કરીને તે વસ્તુની બધી સાઇઝનો સ્ટોક જોઈ શકો છો.|आइटम के नाम से फ़ोल्डर बनते हैं। किसी फ़ोल्डर में उस आइटम के सभी साइज़ देखें।|Items are grouped by name. Open a group to see stock for all its sizes.
પાછા જાઓ|वापस जाएँ|Go back
પ્રિન્ટ કરો / PDF સેવ કરો|प्रिंट / PDF सहेजें|Print / Save PDF
ચા / નાસ્તો|चाय / नाश्ता|Tea / refreshments
સ્ટેશનરી|स्टेशनरी|Stationery
લાઇટ બિલ|बिजली बिल|Electricity bill
દુકાનનું ભાડું|दुकान का किराया|Shop rent
પાણી બિલ|पानी का बिल|Water bill
ટ્રાન્સપોર્ટ|परिवहन|Transport
મજૂરી|मजदूरी|Labour
અન્ય ખર્ચ|अन्य खर्च|Other expense
અન્ય આવક|अन्य आय|Other income
PACKAGING FOR JEWELLERY|आभूषणों की पैकेजिंग|Packaging for jewellery
SMART BUSINESS MANAGER|व्यवसाय प्रबंधन|Business management
DM PACKAGING · Inventory Management|DM PACKAGING · स्टॉक प्रबंधन|DM PACKAGING · Inventory management
બીજા ઉપકરણ પર ડેટા બદલાયો છે · New data available.|दूसरे उपकरण पर डेटा बदला है। पेज फिर लोड करें।|Records changed on another device. Reload to see updates.
સર્વર સાથે જોડાણ તપાસો · Check connection.|सर्वर से कनेक्शन जाँचें।|Check your connection to the server.
`;
export const EXTRA_TEXT: Record<string, {gu?: string; hi: string; en: string}> = Object.fromEntries(
  rows.trim().split("\n").map(row => { const [gu, hi, en] = row.split("|"); return [gu, {hi, en}]; }),
);
Object.assign(EXTRA_TEXT, {
  "Appearance": {gu:"દેખાવ",hi:"रूप",en:"Appearance"},
  "Default (system)": {gu:"ડિફૉલ્ટ (સિસ્ટમ)",hi:"डिफ़ॉल्ट (सिस्टम)",en:"Default (system)"},
  "White": {gu:"સફેદ",hi:"सफ़ेद",en:"White"},
  "Dark": {gu:"ડાર્ક",hi:"डार्क",en:"Dark"},
  "SALES INVOICE": {gu: "વેચાણ બિલ", hi: "बिक्री बिल", en: "SALES INVOICE"},
  "Bank Transfer": {gu: "બેંક ટ્રાન્સફર", hi: "बैंक ट्रांसफर", en: "Bank transfer"},
  "Cash": {gu: "રોકડ", hi: "नकद", en: "Cash"},
  "Other": {gu: "અન્ય", hi: "अन्य", en: "Other"},
  "ALWAYS USE DUSTBIN": {gu: "હંમેશા કચરાપેટીનો ઉપયોગ કરો", hi: "हमेशा कूड़ेदान का उपयोग करें", en: "ALWAYS USE DUSTBIN"},
  "SIZE": {gu: "સાઇઝ", hi: "साइज़", en: "SIZE"},
  "both": {gu: "વેચાણ અને સ્ટોક", hi: "बिक्री और स्टॉक", en: "Sales & stock"},
  "sales": {gu: "વેચાણ", hi: "बिक्री", en: "Sales"},
  "stock": {gu: "સ્ટોક", hi: "स्टॉक", en: "Stock"},
  "Save in progress": {gu: "સેવ થઈ રહ્યું છે", hi: "सहेजा जा रहा है", en: "Save in progress"},
  "Unable to finish this action": {gu: "આ કામ પૂર્ણ થઈ શક્યું નથી", hi: "यह काम पूरा नहीं हो सका", en: "Unable to finish this action"},
  "Check current and new passwords": {gu: "હાલનો અને નવો પાસવર્ડ તપાસો", hi: "वर्तमान और नया पासवर्ड जाँचें", en: "Check current and new passwords"},
  "Another device saved changes. Reload and repeat this edit.": {gu: "બીજા ઉપકરણ પર ફેરફાર સેવ થયો છે. ફરી લોડ કરીને ફેરફાર કરો.", hi: "दूसरे उपकरण पर बदलाव सहेजा गया। फिर लोड करके बदलाव दोहराएँ।", en: "Another device saved changes. Reload and repeat this edit."},
  "Reloading the saved records.": {gu: "સેવ થયેલી નોંધો ફરી લોડ થઈ રહી છે.", hi: "सहेजे गए रिकॉर्ड फिर लोड हो रहे हैं।", en: "Reloading the saved records."},
  Username: {gu: "વપરાશકર્તાનું નામ", hi: "उपयोगकर्ता नाम", en: "Username"},
  Password: {gu: "પાસવર્ડ", hi: "पासवर्ड", en: "Password"},
  Language: {gu: "ભાષા", hi: "भाषा", en: "Language"},
  Login: {gu: "લૉગ ઇન", hi: "लॉग इन", en: "Sign in"},
  Loading: {gu: "લોડ થઈ રહ્યું છે…", hi: "लोड हो रहा है…", en: "Loading…"},
  Reload: {gu: "ફરી લોડ કરો", hi: "फिर लोड करें", en: "Reload"},
  Retry: {gu: "ફરી પ્રયત્ન કરો", hi: "फिर प्रयास करें", en: "Try again"},
  "Show password": {gu: "પાસવર્ડ બતાવો", hi: "पासवर्ड दिखाएँ", en: "Show password"},
  "Hide password": {gu: "પાસવર્ડ છુપાવો", hi: "पासवर्ड छिपाएँ", en: "Hide password"},
  "Forgot password?": {gu: "પાસવર્ડ ભૂલી ગયા?", hi: "पासवर्ड भूल गए?", en: "Forgot password?"},
  "Sign in to manage your shop": {gu: "દુકાનનું સંચાલન કરવા લૉગ ઇન કરો", hi: "दुकान का प्रबंधन करने के लिए लॉग इन करें", en: "Sign in to manage your shop"},
  "Enter your six-digit recovery PIN": {gu: "તમારો 6 આંકડાનો રિકવરી PIN દાખલ કરો", hi: "अपना 6 अंकों का रिकवरी PIN लिखें", en: "Enter your six-digit recovery PIN"},
  "Enter a new password (at least 4 characters)": {gu: "નવો પાસવર્ડ લખો (ઓછામાં ઓછા 4 અક્ષર)", hi: "नया पासवर्ड लिखें (कम से कम 4 अक्षर)", en: "Enter a new password (at least 4 characters)"},
  "Confirm new password": {gu: "નવો પાસવર્ડ ફરી લખો", hi: "नया पासवर्ड फिर लिखें", en: "Confirm new password"},
  "Passwords must match": {gu: "બંને પાસવર્ડ સરખા હોવા જોઈએ", hi: "दोनों पासवर्ड समान होने चाहिए", en: "Passwords must match"},
  "Password changed. Sign in with your new password.": {gu: "પાસવર્ડ બદલાયો. નવા પાસવર્ડથી લૉગ ઇન કરો.", hi: "पासवर्ड बदल गया। नए पासवर्ड से लॉग इन करें।", en: "Password changed. Sign in with your new password."},
  "Incorrect username or password": {gu: "વપરાશકર્તાનું નામ અથવા પાસવર્ડ ખોટો છે", hi: "उपयोगकर्ता नाम या पासवर्ड गलत है", en: "Incorrect username or password"},
  "Unable to contact the shop server": {gu: "દુકાનના સર્વર સાથે જોડાણ થઈ શક્યું નથી", hi: "दुकान के सर्वर से संपर्क नहीं हो सका", en: "Unable to contact the shop server"},
  "Check the recovery PIN and new password": {gu: "રિકવરી PIN અને નવો પાસવર્ડ તપાસો", hi: "रिकवरी PIN और नया पासवर्ड जाँचें", en: "Check the recovery PIN and new password"},
});
