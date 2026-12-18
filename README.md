<div align="center">

# Sunny Li

I'm a Salesforce Developer at Justworks, where I build Salesforce automations and integrations for the Lifecycle pod in Business Operations.

**[sunnnnyli.github.io](https://sunnnnyli.github.io/)** &nbsp;|&nbsp; [Résumé](https://sunnnnyli.github.io/resume.html) &nbsp;|&nbsp; [LinkedIn](https://www.linkedin.com/in/sunnyli2003) &nbsp;|&nbsp; [Email](mailto:sunnyli2003@gmail.com)

</div>

## About

This repo is the code behind my portfolio. It's where I share what I've built at Justworks, NYC's Office of Technology and Innovation, and Olympix, plus a few projects along the way.

I built it from scratch with plain HTML, CSS, and JavaScript. There's no framework and no build step, just files that GitHub Pages serves exactly as they are.

## Features

| Feature | Why |
| --- | --- |
| **Light and dark themes** | It follows your system setting, and the toggle remembers what you pick |
| **Motion you can turn off** | The scroll animations respect your reduced-motion setting, and there's a switch in the nav too |
| **Light on any device** | Self-hosted fonts trimmed to the weights and characters in use, photos sized for each screen, lighter effects on touch screens, and looping animations that pause while they're off screen |
| **Skills linked to work** | Pick a skill in the toolkit to see the roles and projects where I used it |
| **Smooth transitions** | Pages ease into each other (the résumé starts loading when you hover its link, so it opens right away), the impact numbers roll into place like an odometer, and the skill rows pick up speed as you scroll |
| **Little details** | An ink landscape is painted in behind the first screen, under a sky that follows your clock (dawn, day, dusk, or night), the chips on a role or project mark everywhere else that skill was used, cards, tiles, and skills lean toward your mouse, project diagrams draw themselves in, project cards open into their write-ups (swipe one down to close it on a phone, or step to the next project), the timeline fills as you scroll, the theme button's sun folds into a moon, the proverb under my photo shows its pinyin and opens the story behind it, each write-up gives its reading time and explains its technical terms in plain words when you hover or tap them, the Vulnerability Management diagram is a before-and-after picture (the brush stroke follows your mouse on the card, and in the write-up you drag it while the hours given back count up), a project's whole card opens its write-up, "Take the tour" in the intro walks the page for you and brushes a circle around four things worth seeing, pressing ? lists every keyboard shortcut, and my signature signs the top bar and footer. On phones, the back-to-top button rings with your progress. |
| **Sample runs** | The Vulnerability Management write-up runs on made-up data, splitting a list by agency and sending notices once you approve it, Bug PoCer replays a made-up run of its agents failing their way to a working exploit, and Journal lets you take a made-up manuscript through its workflow as an editor, author, or referee. Each write-up also opens with an at-a-glance strip. |
| **Résumé page** | My résumé as a web page, with the same theme, contrast, and motion switches, gentle animations, a reading progress line, a PDF download, and a button that copies it as plain text for application forms |
| **Accessible** | A skip link, native dialogs, keyboard focus styles, alt text, and a high-contrast switch that also follows your system setting |
| **Print-friendly** | Printing the page gives you a clean, light copy, and the résumé page prints on one sheet |
| **Shares nicely** | Every section and project write-up has its own link, plus link previews, structured data, a sitemap, and a 404 page that suggests where a mistyped link meant to go |
| **Works offline** | After your first visit it loads fast and still opens without a connection |

## Files

```
index.html              the page itself
resume.html             my résumé as a web page
404.html                where you land if a link is wrong
vm/, pocer/, journal/   a page for sharing each write-up, with its own link-preview card, that opens the write-up
Sunny-Li-Resume.pdf     my résumé as a PDF
sw.js                   keeps a copy of the site for fast repeat visits and offline use
assets/css/styles.css   the shared styles: both themes, high contrast, motion, and print
assets/css/resume.css   the résumé page's layout, animations, and one-page print
assets/js/main.js       scroll effects, the tilt, the theme, contrast, and motion switches, the Ctrl+K menu, and the toolkit
assets/js/resume.js     the résumé page's switches, reveals, and Back, Print, and Copy text buttons
assets/fonts/           self-hosted fonts, with their licenses
assets/img/             my photo, Rocky's, company logos, the paper grain, and the link-preview images
assets/icons/           favicons and app icons
.github/                checks that run on every push: broken links, plus Lighthouse audits of both pages
```

The rest of the root is the small stuff browsers and search engines look for: `favicon.ico`, `apple-touch-icon.png`, `site.webmanifest`, `robots.txt`, `sitemap.xml`, and `.nojekyll`.

## License

You're welcome to read the code and borrow any ideas you like. The writing, photo, and résumé are mine, so please leave those out.

© 2026 Sunny Li
