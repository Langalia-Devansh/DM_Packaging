import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, firefox, webkit } from "playwright";
const url=process.env.TEST_URL||"http://127.0.0.1:3011";
assert.equal(new URL(process.env.DATABASE_URL).pathname,"/dm_packaging_qa");
const tabs=["sections","home","sale","stock","customers","artisan","settings","reports"];
const sizes=[{width:320,height:740},{width:390,height:844},{width:600,height:960},{width:768,height:1024},{width:1024,height:768},{width:1440,height:900}];
const engines=[ ["chrome",chromium,{channel:"chrome"}], ["edge",chromium,{channel:"msedge"}], ["firefox",firefox,{}], ["webkit",webkit,{}] ];
const results=[];
await mkdir("test-results",{recursive:true});
for(const [name,engine,options] of engines) {
  if(process.argv.length>2 && !process.argv.includes(name)) continue;
  const browser=await engine.launch({...options,headless:true});
  try {
    const context=await browser.newContext({viewport:sizes[1],hasTouch:true});
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(url);
    await page.locator(".login-language select").selectOption("en");
    await page.locator(".theme-control select").selectOption("dark");
    await page.locator("#loginPass").fill(process.env.OWNER_PASSWORD);
    await page.locator(".login-submit").click();
    await page.locator("#sections").waitFor();
    assert.equal(await page.locator("html").getAttribute("data-color"),"dark");
    for(const size of sizes) {
      await page.setViewportSize(size);
      for(const theme of ["light","dark","default"]) {
        await page.locator(".theme-control select").selectOption(theme);
        for(const tab of tabs) {
          if (!await page.locator("#sections").isVisible())
            await page.locator('#nav [data-tab="sections"]').click({timeout:5000});
          // WebKit limits history updates during rapid automated navigation.
          if (name === "webkit") await page.waitForTimeout(250);
          if (tab !== "sections")
            await page.locator(`[data-section="${tab}"]`).click({timeout:5000});
          await page.locator("#"+tab).waitFor({timeout:5000});
          const geometry=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
          assert.ok(geometry.scroll<=geometry.width+1,`${name} ${size.width} ${theme} ${tab}: horizontal overflow ${JSON.stringify(geometry)}`);
          assert.ok(await page.locator(`#${tab}`).isVisible());
          const colors=await page.locator(tab==="sections" ? "#sections button" : `#${tab} .panel`).first().evaluate(el=>{
            const style=getComputedStyle(el);return {background:style.backgroundColor,color:style.color};
          });
          assert.notEqual(colors.background,colors.color,`${name}: unreadable ${tab}`);
          results.push({browser:name,width:size.width,height:size.height,theme,tab});
        }
        if(size.width===390 || size.width===1440) {
          await page.locator('#nav [data-tab="sections"]').click();
          await page.locator('[data-section="home"]').click();
          await page.screenshot({path:`test-results/${name}-${size.width}-${theme}.png`,fullPage:true});
        }
      }
    }
    await page.emulateMedia({colorScheme:"dark"});
    await page.locator(".theme-control select").selectOption("default");
    await page.waitForFunction(()=>document.documentElement.dataset.color==="dark",null,{timeout:5000});
    await page.emulateMedia({colorScheme:"light"});
    await page.waitForFunction(()=>document.documentElement.dataset.color==="light",null,{timeout:5000}).catch(async error => {
      console.error(name, await page.evaluate(()=>({system:matchMedia("(prefers-color-scheme: dark)").matches,theme:document.documentElement.dataset.theme,color:document.documentElement.dataset.color})));
      throw error;
    });
    await page.locator(".theme-control select").selectOption("dark");
    await page.reload();await page.locator("#app").waitFor();
    assert.equal(await page.locator(".theme-control select").inputValue(),"dark");
    await page.locator('#nav [data-tab="sections"]').click();
    await page.locator('[data-section="history"]').click();
    const reprint=page.locator('#salesHistoryList [data-action^="printBill"]').first();
    await reprint.click();
    const preview=page.locator("#sales-bill-preview");
    await preview.locator(".sheet").waitFor();
    const bill=await preview.locator(".sheet").innerText();
    assert.ok(!/profit|purchase price|payment history|previous bill date|total account balance|collected by/i.test(bill),"Customer bill includes internal information");
    assert.equal(await preview.locator(".sheet").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(255, 255, 255)");
    await page.screenshot({path:`test-results/${name}-invoice.png`,fullPage:true});
    await preview.locator("#close-sales-bill").click();
    assert.equal(await page.locator("#app [onclick],#app [onchange],#app [oninput]").count(),0,"React views must not use inline executable handlers");
    assert.deepEqual(errors,[],`${name} page errors`);
    console.log(`${name}: 144 screen/theme/viewport combinations, theme persistence and customer invoice passed`);
  } finally {await browser.close();}
}
await writeFile("test-results/responsive-matrix.json",JSON.stringify({checks:results.length,results},null,2));
