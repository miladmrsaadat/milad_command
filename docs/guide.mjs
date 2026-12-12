import { chromium } from "@playwright/test";
import { readFileSync as read } from "node:fs";
const data = (path) => read(path).toString("base64");
const pages = [
  [
    "میلاد کامند",
    "راهنمای نسخهٔ ۰٫۲٫۰  •  دسکتاپ و موبایل",
    "new-rtl",
    "اجرا در ویندوز",
    "بستهٔ کامل را استخراج کنید. فایل اجرایی و کتابخانهٔ همراه آن را در پوشهٔ Windows کنار هم نگه دارید. برای نسخهٔ ۶۴ بیتی ویندوز ۱۰ یا ۱۱ به WebView2 نیاز دارید.",
    "نمایش و پنهان کردن",
    "در ویندوز از منوی کنار ساعت یا در صورت آزاد بودن از Ctrl+Alt+M استفاده کنید. در پنجرهٔ برنامه Ctrl+K جست‌وجو را باز می‌کند.",
  ],
  [
    "اتصال به میلاد پورتال",
    "راه‌اندازی روی یک رایانه با پایتون ۳٫۱۰ یا جدیدتر",
    "receipt",
    "۱. باز کردن پورتال و ویجت",
    "از پورتال پشتیبان بگیرید. نسخه‌های باز دیگر را ببندید و Start-Command.cmd را اجرا کنید. در پورتال روی «اتصال میلاد کامند» بزنید و کد ترمینال را وارد کنید. همان کد را در «صف ارسال» ویجت وارد کنید.",
    "۲. کنترل تحویل",
    "پس از ذخیرهٔ محلی، «ارسال به صندوق پورتال» را بزنید. رسید سبز نشان می‌دهد مورد در صندوق ثبت شده است. برای ارجاع به ایجنت، پروژه یا روز مشخص، آن را در صندوق پورتال باز کنید. تصویر بالا آزمون با دادهٔ نمونه است.",
  ],
  [
    "ایجنت‌های متحرک",
    "تصاویر اصلی پورتال و مجموعهٔ تخصص‌های نسخهٔ ۶",
    "stage",
    "حرکت در کارت‌ها",
    "هر ۱۰ تصویر متحرک شاخهٔ اصلی با شناسهٔ اصلی خود نمایش داده می‌شوند. در تنظیمات، «حرکت کمتر» را فعال کنید تا تصویر ثابت نمایش داده شود.",
    "سارا و تخصص‌ها",
    "از بخش «ایجنت‌ها» وارد «سارا و تخصص‌ها» شوید. برای دیدن بقیهٔ ویدئوهای پرتره به پایین بروید. این گالری جدا از فهرست مسئولان کار است. برای دیدن حرکت واقعی فایل Walkthrough.mp4 را باز کنید.",
  ],
  [
    "تصویر فایل و پوشه",
    "حفظ نسبت عکس و محو کردن هر چهار لبه",
    "file-cards",
    "۱. انتخاب میانبر",
    "از بخش «پوشه‌ها» گزینهٔ افزودن پوشه یا فایل را انتخاب کنید. در ویندوز روی کارت بزنید تا مسیر در اکسپلورر باز شود. برای فایل، محل فایل انتخاب می‌شود.",
    "۲. انتخاب عکس",
    "دکمهٔ «تصویر» زیر کارت را بزنید و یک تصویر تا ۸ مگابایت انتخاب کنید. تصویر به‌صورت محلی نگهداری می‌شود. سطل زباله فقط میانبر را حذف می‌کند. در این آزمون، مسیرها شبیه‌سازی شدند و عکس‌ها واقعی‌اند.",
  ],
  [
    "موبایل و وضعیت آزمون",
    "نمای مرورگر موبایل در اندازهٔ ۳۹۰ در ۸۴۴ پیکسل",
    "new-mobile",
    "اندروید",
    "بستهٔ آزمایشی در پوشهٔ Android است. برای افزودن میانبر به صفحهٔ اصلی، از فهرست ویجت‌ها استفاده کنید. برای نمایش روی برنامه‌های دیگر، کلید میانبر شناور و مجوز جداگانه لازم است. ضربدر آن را می‌بندد.",
    "محدودیت‌ها",
    "امضای APK بررسی شد. ویندوز و اندروید روی دستگاه واقعی آزمایش نشده‌اند. نسخهٔ آیفون کد منبع است. اتصال بین گوشی و رایانه خودکار نیست. مسیر آزمایشی اندروید از طریق کابل در BRIDGE.md توضیح داده شده است.",
  ],
];
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage();
  await p.setContent(
    `<html dir=rtl lang=fa><title>میلاد کامند ۰٫۲٫۰</title><style>@font-face{font-family:Est;src:url(data:font/ttf;base64,${data("public/Estedad.ttf")})} @page{size:820px 1120px;margin:0}*{box-sizing:border-box} body{margin:0;color:#163937;font:450 17px/1.9 Est}section{height:1120px;padding:38px 55px;background:linear-gradient(160deg,#dcf8ef,white 42%);border-top:9px solid #067c5b;break-after:page}h1{font-size:36px;margin:8px 0 0}h3{margin:18px 0 3px;color:#087b5c}img{display:block;height:442px;max-width:100%;margin:24px auto;object-fit:contain;border-radius:20px} small{color:#05765b;font-weight:700}</style>` +
      pages
        .map(
          ([title, intro, img, a, t, b, u], i) =>
            `<section><small>MILAD COMMAND   /   0${i + 1}</small><h1>${title}</h1>${intro}<img src="data:image/png;base64,${data("docs/screens/" + img + ".png")}"><h3>${a}</h3>${t}<h3>${b}</h3>${u}</section>`,
        )
        .join(""),
  );
  await p.evaluate(() => document.fonts.ready);
  if (
    await p.evaluate(() =>
      [...document.querySelectorAll("section")].some(
        (s) => s.scrollHeight > 1120,
      ),
    )
  )
    throw Error("overflow");
  await p.pdf({
    path: "docs/Guide-FA.pdf",
    preferCSSPageSize: true,
    printBackground: true,
  });
} finally {
  await b.close();
}
