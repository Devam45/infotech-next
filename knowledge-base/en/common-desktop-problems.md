---
title: Common Desktop PC Problems and What They Usually Mean
category: repair-info
language: en
---

# Common Desktop PC Problems and What They Usually Mean

Desktop PCs tend to live longer than laptops, but when they go wrong, the symptoms can be confusing. This guide walks through the most common problems and what is usually behind them. For a real diagnosis on your specific machine, drop by the shop with the PC — most issues become obvious within a few minutes of hands-on inspection.

## PC will not turn on at all

**Possible causes, from most to least common:**

1. **Power cable loose or socket dead.** Sounds obvious, but happens often — especially after a power cut. Check the cable on both ends and try a different wall socket.

2. **Power switch on the SMPS (power supply) at the back of the cabinet.** Many desktops have a small toggle switch on the SMPS that gets accidentally flipped to "0" during cleaning.

3. **Failed SMPS (Switch Mode Power Supply).** The most common internal hardware failure on older desktops. SMPS units degrade over years, especially with poor mains voltage. Typically a clean replacement.

4. **Failed motherboard.** Less common but possible. Often caused by a power surge that bypassed the UPS.

5. **CMOS battery dead.** Will not stop the PC from turning on usually, but can cause boot to fail with strange error messages. Coin-sized battery on the motherboard<!-- price -->, ₹50 part<!-- /price -->.

**What to do:** check the obvious (cable, switch, socket). If nothing works, bring the cabinet in — most diagnoses are quick.

## PC turns on but no display on monitor

This is one of the most common calls we get. The PC is "running" (fan spinning, lights on) but the monitor stays black.

**Possible causes:**

1. **Monitor cable loose, or wrong cable.** Modern PCs often have multiple video outputs (HDMI on motherboard, HDMI on graphics card). Connecting to the wrong one is extremely common, especially after the cabinet has been moved.

2. **Monitor on the wrong input source.** Press the monitor's input/source button to cycle through HDMI, VGA, DisplayPort etc.

3. **Failed RAM module.** PCs often won't display anything if RAM has failed or come loose. Re-seating RAM (with the PC unplugged) sometimes brings it back.

4. **Failed graphics card.** If the PC has a dedicated GPU and that has failed, the PC may not output video. Sometimes removing the dedicated GPU and connecting to the motherboard's HDMI port confirms this.

5. **Failed power-good signal from SMPS.** SMPS provides power but not the signal the motherboard needs to actually boot. Diagnostic, not a customer-fixable issue.

**What to do:** check the simple things first (cable, source, second port). If those don't help, bring it in.

## PC randomly restarts or shuts down

**Possible causes:**

1. **Overheating.** Dust buildup in the CPU heatsink and case fans causes thermal shutdowns. Indian summers + dusty environments + 2+ years = guaranteed overheating issue. **A full internal cleaning and thermal paste reapplication fixes this in most cases.**

2. **Failing SMPS.** When the SMPS can't deliver stable power under load, the PC restarts. Common symptom: PC fine for browsing, restarts during games or heavy work.

3. **Bad RAM.** Memory errors cause random restarts. Free testing tool (MemTest86) confirms.

4. **Power fluctuations.** PCs without a UPS take the full brunt of voltage spikes. Install a UPS if you don't have one — it pays for itself within months.

5. **Failing storage drive.** Specifically the drive Windows is on. As the drive starts failing, Windows crashes more often.

**What to do:** if it's happening more than once a week, bring it in — letting it continue can damage data.

## PC very slow

**Possible causes, from most to least common:**

1. **Old HDD as primary drive.** A 5+ year old HDD is the single biggest performance killer in old desktops. **Upgrading the OS drive to an SSD is the cheapest meaningful upgrade for any older PC — often makes a 6-year-old PC feel new again.**

2. **Years of software bloat.** Background apps, browser extensions, antivirus running, automatic updates, malware. Often a clean Windows reinstall + selective software install is the fastest fix.

3. **Not enough RAM.** Modern Windows + modern browsers want 8GB minimum. A PC with 4GB struggles. RAM is cheap and easy to upgrade on most desktops.

4. **Overheating causing thermal throttling.** PC slows itself down to avoid damage. A clean-and-repaste service usually restores full performance.

5. **Malware.** Less common than it used to be but still happens, especially from pirated software.

**What to do:** bring it in for a 15-minute look. We can almost always tell within a few minutes which of the above is the bottleneck.

## Strange noises from the cabinet

**Different sounds mean different things:**

- **Clicking or grinding** — almost always a failing HDD. Back up immediately.
- **Loud whining or grinding from fans** — failing fan bearings or extreme dust. Usually a cheap repair (fan replacement and cleaning).
- **High-pitched coil whine from the SMPS or graphics card** — usually harmless but can indicate a failing component if it's new and getting worse.
- **Constant loud fan noise** — usually dust + overheating. Cleaning resolves.

## USB ports not working

**Possible causes:**

1. **Front USB ports unplugged inside the case.** Common after the cabinet has been moved or opened. The front USB ports connect via internal cables that can come loose.
2. **Driver problem.** Reinstalling USB drivers in Device Manager often resolves.
3. **Failed USB ports.** Individual ports can fail; usually the others still work. Replacement ports can be added via an internal expansion card.

## "Boot failure" or "Operating system not found"

The PC turns on, displays something briefly, then shows an error like "Boot device not found" or "Operating system not found."

**Possible causes:**

1. **Boot order changed in BIOS.** The PC is trying to boot from the wrong drive (a USB stick or an empty secondary HDD). Quick BIOS fix.

2. **Storage drive disconnected.** SATA cable came loose, often after moving the cabinet.

3. **Failed storage drive.** The drive Windows is on has died. Data recovery may still be possible if the drive isn't completely dead.

**What to do:** if you have important data on the PC and see this error, **stop and bring it in** rather than experimenting. Continued attempts to boot can make data unrecoverable.

## Wi-Fi / network not working

Most desktops connect via Ethernet, but some use Wi-Fi cards.

**Common fixes (try in order):**

1. Restart the router (5 second power-off).
2. Restart the PC.
3. Check network cable on both ends.
4. Run Windows network troubleshooter (built-in).
5. Reinstall network drivers.
6. If using Wi-Fi: try a USB Wi-Fi adapter<!-- price --> (under ₹500)<!-- /price --> to confirm it's the internal Wi-Fi card vs. something else.

## Display flickering or strange colours

**Possible causes:**

1. **Bad cable.** HDMI/DisplayPort/VGA cable damaged or partially disconnected. Try a different cable.
2. **Failing graphics card.** Especially common in older dedicated GPUs.
3. **Monitor issue.** Test the monitor on a different PC if possible.
4. **Failing display output on motherboard.** Less common.

## Liquid spill on a desktop

Less common than laptops, but happens (sambar in the keyboard tray, tea down the cabinet vents).

Steps:

1. **Power off immediately** — hold the power button, then unplug from the wall.
2. **Do NOT turn it back on** to test.
3. **Open the cabinet and dry visible liquid** if you're comfortable doing so.
4. **Bring it in.** Liquid in a desktop is often fixable if caught early — internal components can be cleaned. Letting it sit causes corrosion within hours.

## When to upgrade vs. replace

If your desktop is 5+ years old and starts having multiple problems, the question shifts from "fix this issue" to "is it worth fixing this PC at all?"

Rules of thumb:

- **Worth repairing:** single component failure (SMPS, RAM, drive), age 3-6 years, the rest of the PC is healthy.
- **Worth upgrading instead of repairing:** old HDD + slow boot + general sluggishness. Add an SSD + RAM upgrade for half the cost of a new PC.
- **Time to replace:** multiple component failures within a short period, age 7+ years, motherboard failure (motherboard replacements often cost as much as a new mid-range PC).

We will always tell you honestly which category your PC falls into. Drop by the shop with it and we'll walk through it together.
