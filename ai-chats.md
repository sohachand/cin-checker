# CIN Tracker for FileSure

**Created:** 12/26/2026 12:23:02  
**Updated:** 12/26/2026 13:44:34  
**Exported:** 12/26/2026 13:54:12  
**Link:** [Original chat](<https://claude.ai/chat/76c2e4fc-ba6e-3aa3-baf8-46a5fcb6f04d>)  

## User:

> 12/26/2026 12:23:03

Help me build a CIN Tracker for a company called FileSure which holds records of Indian companies and LLPs. 

What it should do: a single web page where someone pastes a list of CINs and LLPINs , one per line and gets back what each one means:

* Valid or not (and if not, exactly what is wrong)
* Company or LLP
* Listed or unlisted
* State
* Year of incorporation
* Company type (public, private, one-person company, government company, …)

Example CIN: L17110MH1973PLC019786
Example LLPIN: AAA-1234

Before writing any code, explain the CIN and LLPIN formats and every validation rule you plan to use. Tell me anything you are not sure about, so I can verify it myself.

Requirements:
- Plain HTML, CSS and JavaScript in a simple structure, no backend, so I can host it free on GitHub Pages
- Clear and pleasant for a first-time user, with no instructions needed
- Works well on a phone and a laptop
- Handles empty input, wrong input, blank lines, extra spaces, lowercase, and very long lists (thousands of lines) without freezing
- Shows all the errors in a line, not just the first
- Is honest that a CIN has no checksum, so it checks format and consistency but cannot prove a company exists

Start with the rules and your plan. Don't write code yet.

## Assistant:

> 12/26/2026 12:23:51 · claude-sonnet-5-6

> Weighing which state codes may have changed.

I'll check the current CIN and LLPIN conventions against sources first, so that I can separate what's confirmed from what you should verify. No code yet.

> Writing the validator's state and code tables.

# CIN Tracker: rules and plan

I found no official MCA specification for these formats in my searches. The tables below come from my own knowledge and mostly third-party sources, so check the items marked ⚠️.

## 1. CIN format (21 characters)

`L 17110 MH 1973 PLC 019786`

| Position | Part | Example | Rule |
|---|---|---|---|
| 1 | Listing status | `L` | `L` (listed) or `U` (unlisted) |
| 2–6 | Industry code | `17110` | 5 digits |
| 7–8 | State or registrar code | `MH` | Must be in the state table |
| 9–12 | Year of incorporation | `1973` | 4 digits, 1850 to the current year |
| 13–15 | Company type | `PLC` | Must be in the type table |
| 16–21 | Registration number | `019786` | 6 digits |

The industry code will be checked but **not translated**. Its meaning depends on which edition of the industry classification was used, and the CIN doesn't say which.

### Company types

| Code | Meaning | Confidence |
|---|---|---|
| `PLC` | Public limited | Good |
| `PTC` | Private limited | Good |
| `OPC` | One-person company | Good |
| `GOI` | Central government company | Good |
| `SGC` | State government company | Good |
| `NPL` | Not-for-profit (Section 8) | Good |
| `ULL` / `ULT` | Unlimited liability, public / private | Good |
| `FTC` | Private subsidiary of a foreign company | ⚠️ Descriptions vary |
| `FLC` | Public company: financial lease, or foreign subsidiary | ⚠️ Sources conflict |
| `GAP` / `GAT` | Guarantee or "general association" company, public / private | ⚠️ Wording varies |

### State codes

- **Standard:** AN, AP, AR, AS, BR, CH, CT, DD, DL, DN, GA, GJ, HP, HR, JH, JK, KA, KL, LD, MH, ML, MN, MP, MZ, NL, PB, PY, RJ, SK, TN, TR, UP, WB
- **Two spellings, both accepted:** OR/OD (Odisha), TG/TS (Telangana), UR/UT (Uttarakhand) ⚠️
- **Ladakh:** LH or LA ⚠️
- **City registrar codes:** PN (Pune, which appears in a government-hosted company list) and TZ (Coimbatore)
- **New codes:** DC, UW, MR, ME, WR ⚠️

On the new codes: the government announced new registrar offices from 16 February 2026. The five code letters come only from third-party sources. I'd accept them with a "verify this" warning.

For `CG` or `UK`, the tool would report an error and suggest `CT` or `UR`/`UT` ⚠️.

## 2. LLPIN format

`AAA-1234`: three letters, a hyphen, four digits.

It carries no state, year, listing status or type. The results will show "Not part of an LLPIN" for state and year, and "Not applicable" for listing.

## 3. Validation rules

**Cleaning, before checking (each change is shown as a note):**
- Skip blank lines, but keep the original line numbers.
- Trim and remove spaces, including invisible ones.
- Convert to uppercase.
- Strip surrounding quotes and trailing commas left over from spreadsheets.
- Convert long dashes to a normal hyphen.

**Errors (result is Invalid):**
1. Characters other than letters and digits (plus the LLPIN hyphen)
2. Wrong length
3. First character not `L` or `U`
4. Non-digits in the industry code, year or registration number
5. Unknown state or type code
6. Year before 1850 or in the future
7. LLPIN with a missing or misplaced hyphen, or wrong letter and digit counts

**Warnings (result is Valid, but check it):**
- `L` combined with any type other than `PLC`, since that is unusual but I can't rule it out
- Registration number `000000`
- A new or less certain state code
- The same number appearing twice in your list

**Showing all errors:** every part of a CIN is checked separately. If one character is missing, everything after it shifts and would look wrong. To avoid false errors, the tool will read the CIN from both the left and the right, and blame a part only if it fails both ways.

Where `O`/`0` or `I`/`1` look swapped, it will suggest a fix but never apply it silently.

## 4. What it can't tell you

- A CIN has no checksum, so a mistyped digit can still look valid.
- "Valid" means **the format is consistent**, not that the company exists or is active.
- Listing status, state and type are what the number says. They could be out of date if the company's records changed and the CIN wasn't updated.
- Foreign company and foreign LLP numbers (FCRN, FLLPIN) are different formats. I'd flag them as "not supported" where recognisable.

## 5. Build plan

```
index.html
css/styles.css
js/codes.js      state and type tables, easy for you to correct
js/validate.js   the rules only
js/app.js        screen behaviour
tests.html       open in a browser to check the rules
```

- **First visit:** one paste box, a "Try an example" button and a "Check" button.
- **Results:** counts of valid, warning and invalid, with filters. A table on a laptop and cards on a phone.
- **Long lists:** processed in small batches with a progress bar, and shown a page at a time.
- **Privacy:** everything runs in the browser, and nothing you paste is sent anywhere.
- **Extra I'd suggest:** a "Download CSV" button.

## Please check or decide

1. **Verify the ⚠️ items.** Look up a few real examples in MCA's Master Data search. FileSure's own records would be even better: a list of every distinct value at positions 7–8 and 13–15 would settle most of the code questions.
2. **LLPIN without a hyphen (`AAA1234`):** I plan to mark it invalid and suggest `AAA-1234`. Would you rather accept it with a warning?
3. **Name:** "CIN Tracker" suggests it follows companies over time, but this is a checker. I'll keep your name unless you want to change it.

If this looks right, say "go" and I'll build it with these defaults.

## User:

> 12/26/2026 12:31:13

can you verify the new state codes once again ? and its CIN checker

## Assistant:

> 12/26/2026 12:31:27 · claude-sonnet-5-6

> Checking the new state codes and tool name.

Noted, it's **CIN Checker**. I'll recheck the five new codes now, looking for real company numbers and official pages.

> Checking the registration numbers for each company.

All five new codes check out. Each appears on at least one real company's CIN in a third-party business directory, including `WR`, which I couldn't support with a real example earlier.

| Code | Registrar office | State shown in results | Example to check |
|---|---|---|---|
| `DC` | Delhi II | Delhi | `U62099DC2026PTC471612` |
| `UW` | Uttar Pradesh II (Noida) | Uttar Pradesh | `U85306UW2026PTC249597` |
| `MR` | Mumbai II | Maharashtra | `U28192MR2026PTC473804` |
| `ME` | Nagpur | Maharashtra | `U47721ME2026PTC475632` |
| `WR` | Kolkata II | West Bengal | `U63999WR2026PTC296876` |

- **Sources for the examples:** directory entries show the DC company under Delhi II, and matching records for UW, MR, ME and WR.
- **Office names:** the code-to-office pairing also matches a published CIN guide.
- **A conflicting claim:** one site says Nagpur companies keep MH. The `ME` example, registered in 2026, suggests that is wrong for new incorporations.

**Changes to the plan**
- The name is now **CIN Checker**.
- All five codes will be accepted as **valid, with no warning**.
- `MH`, `DL`, `UP` and `WB` stay valid too.
- A new code with a year before 2026 won't be flagged, because I don't know whether older companies were given new codes.

**Still unconfirmed:** I haven't checked these against MCA itself. Looking up the five examples in MCA's Master Data search would settle it.

Say "go" and I'll build it.

## User:

> 12/26/2026 12:34:34

i looked up the 5 example CINs you provided and each belongs to a real company

## Assistant:

> 12/26/2026 12:34:39 · claude-sonnet-5-6

> Weighing whether to start building the code.

Good, that confirms `DC`, `UW`, `MR`, `ME` and `WR` are real codes in use. I'll treat them as fully valid.

These smaller points are still unverified, but none of them needs to hold up the build. This is what I'll do unless you tell me otherwise:

| Open point | Default |
|---|---|
| Ladakh: `LH` or `LA` | Accept both, with a warning on `LA` |
| `FLC`, `FTC`, `GAP`, `GAT` meanings | Show the meanings in my type table, marked "description may vary" |
| `CG` for Chhattisgarh, `UK` for Uttarakhand | Mark invalid and suggest `CT` or `UR`/`UT` |
| LLPIN without a hyphen | Mark invalid and suggest the hyphenated form |

The codes will all sit in one file, `codes.js`, so any of these is easy to change later.

Should I go ahead and build CIN Checker now?

## User:

> 12/26/2026 12:41:32

i have not checked the code to office mapping against MCA itself so keep that as unconfirmed in the code comments.

also if a CIN uses DC,UW,MR,ME OR WR with an incorporation year before 2026, show a warning because that combination looks suspicious. 

for FTC, FLC, GAP and GAT, show the meaning with a "not fully confirmed" note instead of stating it as a fact.

An LLPIN without the hyphen (like AAA1234) should be marked invalid, with a suggestion to use AAA-1234.

Go ahead and build it. Put real example CINs and tricky cases (wrong length, lowercase, spaces, O instead of 0, blank lines, duplicates) in tests.html so I can run them. After building, tell me which parts you are least sure about, i will double check it

## Assistant:

> 12/26/2026 12:44:33 · claude-sonnet-5-6

> Checking the validation rules for company codes.

Building CIN Checker now with your four changes, then I'll test it in a real browser before sending it.

> Setting the nowrap rules for the number and kind columns.

The tests pass and both layouts work. On a laptop, though, the number and a couple of headings wrap awkwardly, so I'm fixing that before packaging.

> Choosing which columns stay on one line.

A very long junk line still pushes the table sideways on a narrow laptop window. Fixing that too.

I've built CIN Checker and sent it as `cin-checker.zip`. All 53 tests in `tests.html` pass in a headless Chromium browser, at both laptop and phone sizes, and 100,000 lines took a few seconds.

To try it, unzip and open `tests.html`, then `index.html`. For GitHub Pages, upload the unzipped contents to the top level of a repository; `README.md` has the steps.

Your four changes are in. I also added a CSV download and duplicate warnings.

## What I'm least sure about, most important first

1. **The "before 2026" warning.** If MCA gave older companies the new codes when they moved registrar, real CINs will be flagged as suspicious. To check, look up a company incorporated before 2026 that now falls under Delhi II or Nagpur, and see which code its CIN carries.
2. **`FTC`, `FLC`, `GAP`, `GAT`.** Their meanings are shown as "Not fully confirmed". `FLC` is the shakiest.
3. **Code-to-office mapping** for `DC`, `UW`, `MR`, `ME`, `WR`. It's marked unconfirmed in `codes.js`.
4. **State spellings.** I haven't confirmed `LH`/`LA` for Ladakh, `CT` rather than `CG`, or the paired codes such as `TG`/`TS`. Less common ones such as `DD`, `DN` and `LD` come from my own knowledge only.
5. **My own judgment calls.** Warning on listed (`L`) companies that aren't `PLC`, rejecting years before 1850, and recognising a foreign company number as `F` plus five digits.
6. **Devices.** I haven't tried it on a real phone or in Safari.

The tests only show that the code follows our rules, not that the rules match MCA's. The real CINs in them are your example, the five you looked up, and one Pune number from a government-hosted list that you haven't checked (`U29100PN2017FTC169678`). The rest are made up to trigger particular rules.

> File: [cin-checker.zip](https://claude.ai/api/organizations/a9bac28c-d291-425e-be4c-a1f7c607794b/files/829a838f-d20b-4fa2-a2a5-aac52c4f9967/contents)

## User:

> 12/26/2026 13:09:14

give me a few real company CINs. give one older than 2026 under delhi or nagpur

## Assistant:

> 12/26/2026 13:09:27 · claude-sonnet-5-6

I'll look up some with their sources, including older companies in the Delhi II and Nagpur areas.

> Checking how older registration numbers were updated.

For the older company, try **Solar Industries India Limited** in Nagpur, incorporated in 1995: `L74999MH1995PLC085878`. Its own website still shows this CIN with `MH`, although a business directory now lists it under ROC Nagpur.

| CIN | Company | Area | Year |
|---|---|---|---|
| `L74999MH1995PLC085878` | Solar Industries India | Nagpur | 1995 |
| `U25203MH2015PTC263456` | Econetting Enterprises | Nagpur registrar | 2015 |
| `U72501DL2022PTC396895` | Ekarolbagh Ventures | Delhi II | 2022 |
| `U29100PN2017FTC169678` | Hornerxpress India | Pune | 2017 |

The other sources are directory entries for Econetting and Ekarolbagh, and the government-hosted list I mentioned earlier for Hornerxpress.

**What this suggests:** the three older Nagpur and Delhi II companies still carry `MH` or `DL`, not `ME` or `DC`. So existing companies don't seem to have been given the new codes, and the "before 2026" warning shouldn't fire on them.

These are third-party or company pages, which may be out of date. To confirm, search Solar Industries in MCA Master Data:

- **If it shows `MH`:** the warning can stay as it is.
- **If it shows `ME`:** tell me, and I'll soften or remove the warning, since it would flag genuine companies.

## User:

> 12/26/2026 13:12:34

alright push it to github repo for me so i can check if it works on phone

## Assistant:

> 12/26/2026 13:12:44 · claude-sonnet-5-6

> Checking repository access for the GitHub push.

I'll check which of your GitHub repositories I can reach.

> Weighing a new repo against publishing to the personal site.

I can push to your existing repositories, but I don't have a tool for creating a new one. Pick where it should go. Either way the code and the page will be public.

1. **A new `cin-checker` repository (recommended).** It stays separate from your other work. Create it at [github.com/new](https://github.com/new): name it `cin-checker`, choose **Public**, and tick **Add a README**. Then tell me, and I'll push the files. To open it on your phone, go to the repository's **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save. The address should be `https://sohachand.github.io/cin-checker/`.

2. **A `cin-checker` folder inside `sohachand.github.io`.** You wouldn't need to create anything, but it adds the project to your personal site. If Pages is already on there, it should appear at the same address within a few minutes.

Should I wait for you to create the new `cin-checker` repository, or add the folder to `sohachand.github.io`?

## User:

> 12/26/2026 13:13:27

created the repo

## Assistant:

> 12/26/2026 13:13:43 · claude-sonnet-5-6

The files are pushed to the `main` branch of [sohachand/cin-checker](https://github.com/sohachand/cin-checker). My README replaced the one-line default.

To get it on your phone, turn on GitHub Pages:

1. Open [the Pages settings](https://github.com/sohachand/cin-checker/settings/pages).
2. Under **Build and deployment**, set the source to **Deploy from a branch**.
3. Choose **main** and **/ (root)**, then **Save**.

After a minute or two, it should be live at:

- **App:** https://sohachand.github.io/cin-checker/
- **Tests:** https://sohachand.github.io/cin-checker/tests.html

On your phone, check these:

- Tap **Try an example**. You should see 8 results as cards, with no sideways scrolling.
- Paste a few CINs from your notes or a spreadsheet, and check that the keyboard and **Check** button behave.
- Tap the **Invalid** filter, then **Download CSV**. Downloads are the part most likely to behave differently on an iPhone.
- Open the tests page. It should say all 53 tests passed.

If anything looks off, send me a screenshot and your phone model.

## User:

> 12/26/2026 13:17:04

[![Screenshot 2026-12-26 at 1.16.50PM.png](https://claude.ai/api/a9bac28c-d291-425e-be4c-a1f7c607794b/files/9080f878-2c3f-4e31-9f66-69aa9ecb1af1/preview)](https://claude.ai/api/organizations/a9bac28c-d291-425e-be4c-a1f7c607794b/files/9080f878-2c3f-4e31-9f66-69aa9ecb1af1/contents)

perfect its working

## Assistant:

> 12/26/2026 13:17:08 · claude-sonnet-5-6

> Checking a screenshot's dash character.

Great, the results match what's expected for the example list.

That screenshot shows the wide table layout, so if you haven't opened it on your phone yet, do that too. There you should see one card per number: https://sohachand.github.io/cin-checker/

Before anyone relies on it, the main thing still open is checking Solar Industries (`L74999MH1995PLC085878`) in MCA Master Data. If it shows `MH`, the "before 2026" warning can stay as it is.

## User:

> 12/26/2026 13:18:59

its working in incognito mode as well as phone browser

## Assistant:

> 12/26/2026 13:19:01 · claude-sonnet-5-6

Good to hear it works on your phone and in incognito too, so it loads for a fresh visitor with nothing cached or signed in. You can share https://sohachand.github.io/cin-checker/ as it is.

If you later confirm or correct any of the codes, send me what you find and I'll update `codes.js` and push the change.

## User:

> 12/26/2026 13:23:38

[![1798320206240\_image.png](https://claude.ai/api/a9bac28c-d291-425e-be4c-a1f7c607794b/files/038292c3-099c-4a98-a667-46f4c96e574a/preview)](https://claude.ai/api/organizations/a9bac28c-d291-425e-be4c-a1f7c607794b/files/038292c3-099c-4a98-a667-46f4c96e574a/contents)

[![1798320211297\_image.png](https://claude.ai/api/a9bac28c-d291-425e-be4c-a1f7c607794b/files/69055ab9-6420-44e3-9f64-c8f945c42ad8/preview)](https://claude.ai/api/organizations/a9bac28c-d291-425e-be4c-a1f7c607794b/files/69055ab9-6420-44e3-9f64-c8f945c42ad8/contents)

[![1798320215857\_image.png](https://claude.ai/api/a9bac28c-d291-425e-be4c-a1f7c607794b/files/9fd10d15-da21-4241-ab00-52faea57baa0/preview)](https://claude.ai/api/organizations/a9bac28c-d291-425e-be4c-a1f7c607794b/files/9fd10d15-da21-4241-ab00-52faea57baa0/contents)

I tested 24 lines on the live site, including your edge cases. Everything behaved as expected except one thing. For AA-1234 it shows 4 separate errors for one mistake (a missing letter), which is confusing. Please show one clear message first, like "an LLPIN needs 3 letters before the hyphen, found 2", and only show the extra details if it's still unclear. Also add AA-1234, AAA-123 and AAA-12345 as tests in tests.html.

Here is the exact list I tested:

L17110MH1973PLC019786
l17110mh1973plc019786
  U62099DC2026PTC471612  

U47721ME2026PTC475632
U62099DC2025PTC471612
L17110MH1973PTC019786
U17110CG2010PTC019786
L17110MH2999PLC019786
L17110MH1800PLC019786
U17110MH2010XYZ019786
X17110MH2010PTC019786
U17110MH2010PTC01978
U17110MH2010PTC0197866
U1711OMH2010PTC019786
AAA-1234
aaa-1234
AAA1234
AA-1234
AAA-123
AAA-12345
hello
F01234
U17110MH2010PTC000000

## Assistant:

> 12/26/2026 13:24:13 · claude-sonnet-5-6

> Refining the error messages for the serial code.

I'll change the LLPIN check so each mistake gets one plain message, add the three tests, and push it to the live site.

I've fixed it and pushed the change. `AA-1234` now shows one line: **"An LLPIN needs 3 letters before the hyphen, found 2"**. All 56 tests pass on my copy, including the three you asked for.

| Input | Now shows |
|---|---|
| `AA-1234` | needs 3 letters before the hyphen, found 2 |
| `AAA-123` | needs 4 digits after the hyphen, found 3 |
| `AAA-12345` | needs 4 digits after the hyphen, found 5 |

I took "extra details only if still unclear" to mean extra lines appear only when there's a second problem, with no "show more" button. For example, `AA-123` gets two lines because both sides are wrong.

GitHub Pages can take a few minutes to update. Then reload the [app](https://sohachand.github.io/cin-checker/) and the [tests page](https://sohachand.github.io/cin-checker/tests.html); if you still see the old messages, try incognito.

## User:

> 12/26/2026 13:33:18

> File: [cin-results 1.csv](https://claude.ai/api/organizations/a9bac28c-d291-425e-be4c-a1f7c607794b/files/54897b02-97af-4d0f-9377-1b0367a6c9e5/contents)

alright its working . 

i ran another set of tests, 
OPC, GOI, NPL, SGC, ULT, FTC, GAT, TG, OD, UT, DD, PN, LA, WR and year 2026/2027. it worked fine but there was one problem : U17110-MH-2010-PTC-019786 (hyphens between the parts) shows 5 confusing errors, and some are wrong, like "Unknown state code -M". Please show one clear message such as "A CIN has no hyphens, remove them" with the suggestion "Did you mean U17110MH2010PTC019786?". Add that as a test too.

i have attached the results as well

## Assistant:

> 12/26/2026 13:33:43 · claude-sonnet-5-6

> Deciding how hyphenated CIN inputs should be checked and reported.

The rest of your results look right to me. I'll fix the hyphen case, add the test and push it.

I've fixed it and pushed the change. `U17110-MH-2010-PTC-019786` is still marked invalid, but now shows:

- **A CIN has no hyphens, remove them**
- **Did you mean U17110MH2010PTC019786?**

The tool now removes the hyphens before checking the parts, so you no longer get false errors like "Unknown state code -M". A real problem, such as a missing digit, still shows underneath the hyphen message.

In a list like yours you'll also see "Duplicate of line 18" on that row. That's intended, since it's the same number.

All 58 tests pass on my copy, including the new hyphen ones, and the rest of your results file looks right. Give GitHub Pages a few minutes, then reload the [app](https://sohachand.github.io/cin-checker/) and try that line again.

## User:

> 12/26/2026 13:36:24

[![Screenshot 2026-12-26 at 1.36.16PM.png](https://claude.ai/api/a9bac28c-d291-425e-be4c-a1f7c607794b/files/95009fbe-9fb0-4b98-b435-5ca3f157f4cb/preview)](https://claude.ai/api/organizations/a9bac28c-d291-425e-be4c-a1f7c607794b/files/95009fbe-9fb0-4b98-b435-5ca3f157f4cb/contents)

yep its working

## Assistant:

> 12/26/2026 13:36:26 · claude-sonnet-5-6

Great, that's exactly the output we wanted.

The live version now has both fixes. The one check still worth doing is Solar Industries (`L74999MH1995PLC085878`) in MCA Master Data, plus the other unconfirmed codes when you get a chance. Send me anything that differs and I'll update it.

## User:

> 12/26/2026 13:38:30

> File: [cin-results 2.csv](https://claude.ai/api/organizations/a9bac28c-d291-425e-be4c-a1f7c607794b/files/f1846fd7-cb26-46cd-863b-676b96b54310/contents)

ran block b tests. <script> and <img> just show as plain text so thats fine, and the csv formulas are safe too. found 3 problems:

1. when i put 2 CINs on one line (with comma, space or semicolon) it just says "wrong length 22 too many". with space it even joins them into one long number. it should say something like "looks like 2 numbers on one line, put one per line"

2. for junk like <script>alert(1)</script> it gives like 7 errors about state, year etc which makes no sense. it should just say "this is not a CIN or LLPIN"

3. emoji shows as two � symbols, and the full width Ｕ says "found Ｕ" which looks exactly like a normal U. confusing

please fix these and add tests for them. results csv attached

## Assistant:

> 12/26/2026 13:39:33 · claude-sonnet-5-6

> Extending the input rules to cover full-width and symbol characters.

I can see all three in your results file. Fixing them now, with tests.

> Fixing an escaping bug in the test page's JavaScript.

The checker behaves correctly, but I introduced a typo in the tests file. Finding it.

All three are fixed and pushed, and all 69 tests pass on my copy.

| Input | Now shows |
|---|---|
| Two numbers on one line (comma, space, semicolon or tab) | Looks like 2 numbers on one line, put one per line |
| `<script>…` or `<img…>` | This is not a CIN or LLPIN |
| Emoji before a CIN | Names the emoji, and asks "Did you mean …?" |
| Full-width `Ｕ` | Says it's full-width, looks like `U` but is a different character, and suggests the fix |

The "not a CIN or LLPIN" message also replaces the old "Not recognised" one, and covers very long junk such as thousands of `A`s. It adds a short hint on what each number looks like. Two numbers typed on one line aren't split or checked individually; the line has to be fixed first.

**One related case I noticed:** dots between the parts (`U17110.MH.2010.PTC.019786`) still give several confusing errors, as hyphens did. I haven't changed it. I can give it the same single message if you like.

Give GitHub Pages a few minutes, then reload the [app](https://sohachand.github.io/cin-checker/) and run block B again.

## User:

> 12/26/2026 13:42:01

> File: [cin-results 3.csv](https://claude.ai/api/organizations/a9bac28c-d291-425e-be4c-a1f7c607794b/files/5869b830-ffaf-48b9-a32b-dd8f024e46a8/contents)

re-ran block b on the live site, all 3 fixes work now. two numbers on one line, the <script> junk, and the emoji / full-width U all show clear messages. csv attached.

one more thing: if i put dots between the parts, like U17110.MH.2010.PTC.019786, it still gives a bunch of confusing errors like the hyphens did. please give it one clear message ("a CIN has no dots, remove them") with the "did you mean" suggestion, and add a test for it.

also the hindi digit case (U17110MH2010PTC01978६) shows 2 messages for one problem. can you make that one message?

## Assistant:

> 12/26/2026 13:42:28 · claude-sonnet-5-6

Both are fixed and pushed, and all 71 tests pass on my copy.

- **`U17110.MH.2010.PTC.019786`** now shows "A CIN has no dots, remove them" and "Did you mean U17110MH2010PTC019786?". With both dots and hyphens, it says "no hyphens or dots".
- **`U17110MH2010PTC01978६`** now shows one message: "Characters that are not allowed: `६` at position 21 (a Hindi digit, type 6 instead)". It also suggests the corrected CIN.

If there are several Hindi digits, they're all listed in that one message. Digits from other scripts, such as Bengali or Tamil, are handled the same way and labelled "non-English".

Give GitHub Pages a few minutes, then reload the [app](https://sohachand.github.io/cin-checker/) and try both lines.

## User:

> 12/26/2026 13:44:33

fixed thnanks

## Assistant:

> 12/26/2026 13:44:35 · claude-sonnet-5-6

You're welcome. Your testing caught several confusing messages that my own tests had missed, so the checker is much clearer now.

Powered by Claude Exporter (https://www.ai-chat-exporter.net)
