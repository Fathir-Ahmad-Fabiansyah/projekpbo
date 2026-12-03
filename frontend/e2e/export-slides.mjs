import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";

const slides = new URL("../../docs/uas/slides.html", import.meta.url);
const pdf = new URL("../../docs/uas/slides-foundly.pdf", import.meta.url);
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.goto(slides.href);
  const count = await page.locator(".slide").count();
  await page.getByRole("button", { name: "Berikutnya", exact: true }).click();
  if ((await page.locator("#counter").textContent()) !== `2 / ${count}`)
    throw new Error("Navigasi slide gagal.");
  await page.keyboard.press("End");
  if ((await page.locator("#counter").textContent()) !== `${count} / ${count}`)
    throw new Error("Navigasi keyboard gagal.");
  await page.keyboard.press("Home");
  await page.pdf({
    path: fileURLToPath(pdf),
    format: "A4",
    landscape: true,
    printBackground: true,
  });
  console.log(
    `${count} slide: navigasi tombol/keyboard berhasil, PDF disimpan di docs/uas/slides-foundly.pdf.`,
  );
} finally {
  await browser.close();
}
