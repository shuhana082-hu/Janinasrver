# ডোমেইন খোঁজ: GitHub + Render গাইড

সব ফাইল একই ফোল্ডারে আছে: `index.html`, `server.js`, `config.json`, `package.json`। কোনো প্যাকেজ ইনস্টল করতে হয় না।

## ১. config.json ঠিক করুন
- `siteUrl`: যে ঠিকানায় সাইট চলবে, যেমন `https://mysite.com` (শেষে `/` নয়)। ডোমেইন লাগানোর আগে Render-এর দেওয়া `https://নাম.onrender.com` ঠিকানা বসাতে পারেন।
- `siteName`, `tlds`: নাম ও কোন কোন শেষাংশে যাচাই হবে।
- `registrars`: কেনার লিংক। নিজের অ্যাফিলিয়েট লিংক পেলে `{domain}` রেখে বসান। কমিশনের নিয়ম প্রতিটি কোম্পানির সাইটে দেখে নিন।

## ২. GitHub-এ আপলোড
1. github.com-এ নতুন repository বানান (নাম যেমন `domain-finder`)।
2. "uploading an existing file" দিয়ে এই ফোল্ডারের সব ফাইল (zip নয়, ফাইলগুলো) টেনে ছাড়ুন। `index.html`, `server.js`, `package.json`, `config.json`, `.gitignore`, `README-bn.md` repository-র একদম উপরের স্তরে থাকতে হবে।
3. Commit করুন।

## ৩. Render-এ চালু
1. render.com-এ GitHub দিয়ে সাইন ইন করুন।
2. **New + → Web Service** চেপে আপনার repository বাছুন।
3. সেটিংস:
   - **Language/Runtime:** Node
   - **Build Command:** `npm install` (বা ফাঁকা রাখুন)
   - **Start Command:** `node server.js`
   - **Instance type:** Free দিয়ে শুরু করা যায়
4. **Create Web Service** চাপুন। কিছুক্ষণ পর `https://নাম.onrender.com` ঠিকানায় সাইট চালু হবে।

Render-এ আলাদা পোর্ট দিতে হয় না, সার্ভার নিজেই Render-এর দেওয়া পোর্ট নেয়।

## ৪. নিজের ডোমেইন লাগান
Render-এ সার্ভিসের **Settings → Custom Domains** থেকে ডোমেইন যোগ করুন। Render যে DNS রেকর্ড দেখাবে সেটা ডোমেইনের DNS-এ বসান। HTTPS নিজে থেকেই চালু হয়। এরপর `config.json`-এর `siteUrl` নতুন ডোমেইনে বদলে GitHub-এ commit করুন (Render নিজে আবার চালু করে নেবে)।

## ৫. Google-এ আনুন
1. search.google.com/search-console এ ডোমেইন যোগ ও যাচাই করুন।
2. "Sitemaps"-এ `sitemap.xml` জমা দিন (সাইট নিজেই বানায়: `/sitemap.xml`)।
3. সূচিতে আসতে কয়েক দিন থেকে কয়েক সপ্তাহ লাগে। প্রথমে আসার নিশ্চয়তা কেউ দিতে পারে না।

## জেনে রাখুন
- Render-এর Free প্ল্যানে কিছুক্ষণ কেউ না এলে সাইট ঘুমিয়ে যায়, পরের প্রথম ভিজিটে খুলতে কিছুটা সময় লাগে। সার্বক্ষণিক চালু রাখতে পেইড প্ল্যান লাগে। দাম ও নিয়ম Render-এর সাইটে দেখে নিন।
- "ফাঁকা" মানে RDAP-এ নিবন্ধন পাওয়া যায়নি। কিছু ডোমেইন সংরক্ষিত বা প্রিমিয়াম দামের হতে পারে, তাই চূড়ান্ত দাম রেজিস্ট্রারের পেজে দেখুন।
- যে শেষাংশে RDAP সাড়া দেয় না, সেটা "যাচাই হয়নি" দেখায়।
- প্রতি IP থেকে মিনিটে ৩০টি অনুরোধ চলে, ফলাফল ১০ মিনিট মনে থাকে।
- `.demo` নামে আসল কোনো শেষাংশ নেই, তাই সেটা যাচাই করা যায় না।
