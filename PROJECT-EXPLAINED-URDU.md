# Trendora — Poora Project Roman Urdu Mein Samjhaya Gaya

Yeh document is liye likha gaya hai taake aap (developer) ko apne poore Trendora
project ki har cheez achi tarah samajh aa jaye — kya bana hai, kaise kaam karta
hai, har feature ke andar kya ho raha hai, aur aage kya karna hai.

---

## 1. Yeh Project Hai Kya

Trendora ek **poora e-commerce store** hai — jaisay koi real online shopping
website hoti hai (clothes, accessories, footwear waghera). Yeh CodeAlpha
internship ka Task 1 tha, lekin ab isay ek **asli SaaS product** jaisa banaya
gaya hai — jaisay Shopify ya koi real store hota hai.

Do hisse hain:

1. **Frontend** — jo browser mein dikhta hai (HTML, CSS, JavaScript). Koi
   framework (React/Vue) nahi use hua, sab plain/vanilla JS hai. Koi "build
   step" nahi — files seedha browser mein chal jati hain.
2. **Backend** — jo server par chalta hai (Node.js + Express). Yeh database
   se baat karta hai aur frontend ko data deta hai (products, users, orders
   waghera) API ke zariye.

Database **MongoDB** hai — yeh ek NoSQL database hai jahan data "documents"
(JSON jaisi cheezein) mein store hota hai, tables ki bajaye.

---

## 2. Project Kaise Chalayein (Run Karna)

### Backend chalane ke liye:
```bash
cd backend
npm install          # sab zaroori packages install honge
npm start            # server shuru hoga → http://localhost:5001
```

### Frontend chalane ke liye:
```bash
cd frontend
python3 -m http.server 8934   # simple static server
```

Phir browser mein `http://localhost:8934/index.html` kholein.

**MongoDB bhi chalna zaroori hai** — local computer par ya MongoDB Atlas
(cloud) par. `backend/.env` file mein `MONGO_URI` set karna hota hai jo bataye
ke database kahan hai.

---

## 3. `.env` File Kya Hai Aur Kyun Zaroori Hai

`.env` ek chhoti si file hai jahan **secret aur settings** rakhe jaate hain —
jaise passwords, API keys, database ka address waghera. Yeh file kabhi bhi
GitHub par upload nahi hoti (`.gitignore` mein hai) kyunke isme secrets hote
hain.

Is project ki `.env` mein yeh cheezein hain:

| Naam | Kya Hai |
|---|---|
| `MONGO_URI` | Database ka address |
| `JWT_SECRET` | Ek random lambi string jo login tokens ko secure banati hai |
| `CLIENT_ORIGIN` | Frontend ka address (security ke liye) |
| `ADMIN_EMAIL` | Woh email jo automatically admin ban jata hai (neeche detail mein) |
| `STRIPE_SECRET_KEY` waghera | Payment gateways ki keys |
| `SMTP_HOST` waghera | Email bhejne ke liye settings (neeche detail mein) |

---

## 4. Database Ke Models (Yeh Kya Store Karte Hain)

MongoDB mein har cheez ke liye ek "model" hota hai — jaise ek blueprint jo
bataye ke data ki shape kya hogi.

- **User** — naam, email, password (hashed/encrypted), `isAdmin` (true/false),
  saved addresses
- **Product** — naam, price, category, image, stock count, reviews[]
  (customers ke reviews andar hi save hote hain)
- **Cart** — har user ka apna cart, jisme products aur quantity hoti hai
- **Order** — jab checkout hota hai to yahan order create hota hai — items,
  address, payment method, total price, status (pending/shipped/delivered)
- **Wishlist** — har user ki apni wishlist, sirf product IDs ki list

---

## 5. Login Aur Register Kaise Kaam Karta Hai

1. User `register` karta hai → naam, email, password deta hai
2. Password **kabhi bhi plain text mein save nahi hota** — `bcrypt` naam ki
   library se hash (encrypt) ho jata hai, taake database leak ho bhi jaye to
   koi asli password na dekh sake
3. Login par, agar email+password sahi ho, to server ek **JWT token** deta
   hai — yeh ek "digital pass" hai jo har request ke sath bhejna hota hai
   taake server jaan sake yeh request kis user ki hai
4. Yeh token browser ke `localStorage` mein save hota hai

---

## 6. Email Bhejna — Welcome Aur Order Confirmation

Pehle is project mein koi email-bhejne wala system hi nahi tha. Ab do jaga
par email jati hai:

### A) Welcome Email — Register Karne Par
Jab bhi koi naya user **register** karta hai, use ek **"Welcome to
Trendora"** email jati hai — naam ke sath, ek chhota sa welcome message.
Login par yeh email nahi jati, sirf **pehli baar register** karne par.

### B) Order Confirmation Email — Checkout Karne Par
Jab bhi koi order place karta hai (checkout complete karta hai), use ek
email jati hai jisme yeh sab hota hai:
- Order number
- Kaunse products liye, kitni quantity, kitne paise ki
- Total price
- Shipping address
- Payment method (Stripe/JazzCash/Easypaisa/Cash on Delivery)

### Yeh Kaam Kaise Karta Hai
- `nodemailer` naam ki library use hoti hai, jo kisi bhi SMTP email service
  (jaise Gmail) ke zariye email bhej sakti hai
- `.env` file mein `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` set karne parte hain
- **Jab tak yeh empty hain, koi email nahi jayegi** — lekin register/checkout
  dono phir bhi normal kaam karenge, sirf email skip ho jayegi (koi
  error/crash nahi hoga, backend ke log mein sirf ek chhota sa message aayega)

### Gmail Se Kaise Setup Karein
1. Apne Gmail account mein **2-Step Verification** on karein
2. Google Account settings mein ja kar ek **App Password** banayein (16
   letters ka special password, normal Gmail password nahi)
3. `.env` mein daalein:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=apka-gmail@gmail.com
   SMTP_PASS=<woh 16-letter app password>
   ```
4. Backend restart karein — ab se har naye register aur har order par email
   chali jayegi

---

## 7. Admin Wala Masla — Yeh Sab Se Zaroori Hissa Hai

Aapne poocha tha ke **admin sirf developer ke liye hona chahiye**, koi bhi
register karke admin na ban jaye — jaisay Shopify ya WordPress mein hota hai.

### Pehle Check Kiya Ke Koi Khaami To Nahi
Maine pehle dekha ke kya koi user register karte waqt khud ko `isAdmin: true`
bana sakta hai. **Achi baat yeh hai ke aisa mumkin nahi tha** — register wale
code mein sirf naam, email, password liye jaate hain, `isAdmin` field kahin
bhi user se accept nahi hoti. Yeh already secure tha.

### Phir Bhi Ek Proper Tareeqa Banaya
Lekin developer ke paas koi asaan tareeqa nahi tha khud ko admin banane ka —
sirf manually database mein ja kar `isAdmin: true` set karna padta tha. Ab
maine yeh system banaya:

- `backend/.env` mein ek naya variable: **`ADMIN_EMAIL`**
- Jab bhi koi is exact email se **register ya login** karta hai, server khud
  check karta hai: "kya yeh wahi email hai jo ADMIN_EMAIL mein likha hai?"
  Agar haan, to us account ko automatically `isAdmin: true` bana diya jata
  hai
- Baaki koi bhi user, chahe kuch bhi bheje (`isAdmin: true` bhi bhej ke
  dekhein), kabhi admin nahi banega

Yeh bilkul waisa hi hai jaisay:
- **WordPress** mein installation ke waqt jo pehla account banaya jata hai
  woh admin hota hai
- **Shopify** mein jo account store banata hai woh "owner" hota hai

**Aapko sirf itna karna hai:** apna khud ka email `ADMIN_EMAIL` mein daal dein
`.env` file mein, phir us email se register/login kar lein — bas, aap admin
ban jayenge. Koi aur is tareeqe se admin nahi ban sakta.

**Password** koi fixed cheez nahi hai — woh wahi password hoga jo aap khud us
email se register karte waqt normal form se set karenge.

---

## 8. Product Search Aur Filters

Shop page (`products.html`) par ab yeh options hain:

- **Search box** — koi bhi keyword likhein (jaise "hoodie"), MongoDB ka
  `$text` search feature use hota hai jo product ke naam aur description mein
  dhoondta hai
- **Category chips** — Women, Men, Accessories, Footwear
- **Price range** — Min aur Max price daal ke filter kar sakte hain
- **Rating filter** — sirf woh products dikhayein jinki rating 4 star ya
  zyada ho
- **Sort by** — Featured, Price Low-to-High, High-to-Low, Newest, Top Rated

Yeh sab ek dusre ke sath mil ke bhi kaam karte hain — jaise "Women" category
+ "$50 se $150" price + "4 star se upar" — sab ek sath filter ho sakta hai.

---

## 9. Wishlist Feature

Har product card par ek **dil ka nishaan (♥)** hai. Usay click karke product
wishlist mein save ho jata hai. Dobara click karein to nikal jata hai.

- Navbar mein ek alag "Wishlist" wala icon hai jisme number dikhta hai (kitne
  items saved hain)
- Ek poora `wishlist.html` page hai jahan saari saved cheezein dikhti hain
- Yeh sirf login kiye hue users ke liye hai — agar login nahi to login page
  par bhej diya jata hai

---

## 10. Reviews Aur Ratings

Product detail page (`product.html`) par ab:

- Upar average rating dikhti hai (jaise ★★★★☆ 4.0 · 12 reviews)
- Neeche sab logon ke reviews (naam, stars, comment, date) list hote hain
- Agar aap logged in hain aur pehle review nahi diya to ek form dikhta hai —
  stars choose karein (1 se 5), comment likhein, submit karein
- **Ek user sirf ek hi baar review de sakta hai** har product par — dobara
  koshish karega to error aayega "You have already reviewed this product"
- Jab review submit hota hai, product ki average rating **automatically**
  recalculate ho jati hai

---

## 11. Checkout Aur Payment Methods

Checkout page par ab **4 payment options** hain (tiles ki tarah dikhte hain):

1. **Card (Stripe)** — international card payments, test mode mein
2. **JazzCash** — Pakistan ka mobile wallet
3. **Easypaisa** — Pakistan ka mobile wallet
4. **Cash on Delivery** — jaisay pehle tha, ghar par cash de dena

### Yeh Kaam Kaise Karta Hai (Technical Tareeqa)

Jab user koi bhi paid method (Stripe/JazzCash/Easypaisa) choose karta hai:

1. Pehle order create hota hai (status = "pending", abhi paid nahi)
2. Phir backend us payment company ko batata hai "itne paisay ka payment
   session bana do"
3. User ko us company ke apne payment page par bhej diya jata hai (redirect)
4. Wahan payment karne ke baad, wapas Trendora par aata hai
5. Backend confirm karta hai ke payment hui ya nahi, order ko "paid" mark kar
   deta hai

Yeh tareeqa **hosted redirect** kehlata hai — yehi tareeqa asli JazzCash,
Easypaisa aur Stripe integrations mein use hota hai.

### Sandbox/Test Mode Ka Matlab

**Abhi koi asli paisa move nahi hota.** Yeh sab "test mode" mein hai:

- **Stripe** — free mein test account bana sakte hain (stripe.com par), turant
  test keys mil jati hain, koi verification nahi chahiye
- **JazzCash/Easypaisa** — inke apne "sandbox" (developer test) portals hain
  jahan free mein test credentials mil jati hain

Jab tak aap apni **asli sandbox keys** `.env` file mein nahi daalenge, yeh 3
payment methods "not configured" ka error dikhayenge — lekin site crash nahi
hogi, sirf ek clean error message aayega. Cash on Delivery hamesha kaam
karega kyunke usay kisi gateway ki zaroorat nahi.

---

## 12. Order History

`orders.html` page par ab har order ke sath yeh dikhta hai:

- Order number, date
- Status (pending/processing/shipped/delivered/cancelled) — rang ke sath
  badge
- Payment method aur kya paid ho chuka hai ya nahi ("Paid via..." ya
  "Awaiting payment via...")
- Sab items aur total price

---

## 13. Admin Dashboard

Sirf admin account ke liye ek naya page: `admin.html`

Isme yeh dikhta hai:

- **Total Revenue** (kitne paise aaye — sirf paid orders ke)
- **Paid Orders** aur **Total Orders** ka count
- **Total Users** aur **Total Products**
- **Low Stock** — kaunse products khatam hone wale hain (5 se kam stock)
- Pichle 30 din ki revenue ka ek chota sa graph (sparkline)
- **Recent Orders table** — har order ka status yahin se badla ja sakta hai
  (dropdown se), turant save ho jata hai

Agar koi normal user (non-admin) is page par jaye, to usay "aap ke paas access
nahi hai" ka message milega — page load nahi hoga.

---

## 14. Mobile Responsive (Chhote Screen Ke Liye)

Poori site ab mobile phone par bhi sahi dikhti hai:

- Navbar mein ek "hamburger" (☰) button aata hai chhote screens par jo menu
  kholta hai
- Saare pages (Shop, Checkout, Login, Orders, Admin waghera) chhote screen
  par sahi se adjust ho jate hain

### Ek Bug Mila Aur Theek Kiya

Jab maine Wishlist aur Admin nav links add kiye, to ek masla paida ho gaya
tha: **darmiyani size ke screens par (jaise tablet/chhota laptop, 768px se
1040px tak)**, navbar ke icons (cart, wishlist) aur hamburger button bilkul
ghayab ho jate the — screen se bahar chale jate the, bina kisi scroll ke.
Matlab user unko chhoo bhi nahi sakta tha.

Maine isay theek kar diya — ab hamburger menu 1040px par hi aa jata hai
(pehle sirf 768px par aata tha), taake itni jagah mil jaye ke sab kuch fit ho
jaye.

---

## 15. QA Testing Mein Kya-Kya Check Kiya

Maine har feature ko ghaur se test kiya — sirf normal use nahi, balke "galat
cheezein" bhi try ki (jese hackers/testers karte hain):

- Galat password se login → sahi se reject hota hai
- Dusre ke order ko dekhne/payment karne ki koshish → 403 error (allowed
  nahi)
- Bina login ke protected cheezein access karne ki koshish → 401 error
- Ek hi product ko dobara review dene ki koshish → reject hota hai
- Empty cart se checkout karne ki koshish → reject hota hai

### 2 Asli Bugs Mile Aur Theek Kiye:

1. **Price/Rating filter mein agar koi ajeeb/ghalat value daale** (jaise
   "minRating=abc"), to server crash ho jata tha (500 error). Ab yeh
   gracefully ignore ho jata hai.
2. **Navbar overflow bug** (upar section 14 mein bataya gaya)

---

## 16. Folder Structure Ka Khulasa

```
trendora/
├── backend/
│   ├── models/        → Database ki shapes (User, Product, Order, waghera)
│   ├── controllers/    → Asli logic (jab koi request aaye to kya karna hai)
│   ├── routes/         → Kaunsa URL kis controller function ko bulaye
│   ├── middleware/      → Auth check, error handling
│   ├── utils/            → mailer.js (email), paymentHash.js (JazzCash/Easypaisa)
│   └── server.js        → Server yahan se shuru hota hai
└── frontend/
    ├── *.html           → Har page ki apni file
    ├── css/              → Styling
    └── js/
        ├── apiClient.js  → Backend se baat karne ka tareeqa
        ├── api.js         → Har feature ka apna function (getProducts, addToCart, waghera)
        └── *.js           → Har page ki apni logic
```

---

## 17. Aage Kya Karna Hai (Agar Real Store Banani Ho)

1. **JazzCash aur Easypaisa** ke free sandbox account bana kar unki test
   keys `.env` mein daalein — phir un dono se bhi test payment ho sakegi
2. **Stripe** ka free test account bana kar keys daalein — turant kaam karna
   shuru ho jayega
3. **Gmail SMTP** setup karein taake welcome aur order-confirmation emails
   asal mein jaani shuru ho jayein
4. Jab site ko real logon ke liye kholein, to `ADMIN_EMAIL` apni asli email
   par set karein aur us email se sab se pehle register kar lein
5. Production mein jaane se pehle `DEPLOYMENT.md` file dekhein — usme
   MongoDB Atlas, Render, aur Netlify par deploy karne ka poora tareeqa hai

---

Bas, yeh thi Trendora project ki mukammal tafseel. Agar kisi bhi hisse ke
baare mein aur detail chahiye ho, ya kuch samajh na aaye, to bataein.
