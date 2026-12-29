# Basit | Backend Developer

My personal portfolio. Scrolling the page follows an API request from the first screen to a `200 OK` at the contact section.

![The portfolio in a browser and on two phones, in the Navy dark, Yellow dark and light designs](docs/mockup.webp)

**Live:** [basit.dev](https://basit.dev)

[GitHub](https://github.com/abdulbasit-dev) · [LinkedIn](https://www.linkedin.com/in/basit-dev/)

## Features

- **Follow a request:** a request line moves through the sections as you scroll
- **Ask my API:** pick a question and get the answer as a card or as JSON
- **Technology map:** tap a technology to see its layer
- **Career as versions:** work history shown as a version history
- **Projects:** filters by type, with a page for each project. A project's title links to its website when it has one
- **Concepts:** a separate section for projects from my own ideas, so they aren't mixed with client work
- **Themes:** Auto, Light and Dark. Auto uses light from 06:00 to 18:00 on your device
- **Designs:** the gear menu switches the light design (Classic or Diagram) and the dark design (Navy or Yellow), saved on your device
- **Mobile first:** designed for small screens, with support for reduced motion

## Built with

HTML, CSS and JavaScript, with [GSAP](https://gsap.com) and ScrollTrigger for scroll animation. There is no build step and no database. All content comes from JSON files.

## Run it locally

```bash
python3 -m http.server 8000 -d public
```

Then open <http://localhost:8000>. Opening `index.html` directly from disk will not load the content.

## Deploy

Import the repository into [Vercel](https://vercel.com). `vercel.json` already sets `public` as the output directory.

## Project structure

```text
public/
├── index.html
├── css/          styles
├── js/           app, theme and animation scripts
├── data/         profile.json and projects.json
└── assets/       fonts, icons, images and project screenshots
docs/             README images
```

## Add a project

Add one object to `public/data/projects.json` and put its images in `public/assets/projects/{slug}/`. No code changes are needed.

```json
{
  "slug": "my-project",
  "name": "My Project",
  "type": "website",
  "published": true,
  "order": 10,
  "summary": "A short description.",
  "cover": "screenshot.webp",
  "screenshots": [{ "src": "screenshot.webp", "device": "desktop", "caption": "" }],
  "stack": ["Laravel", "MySQL"],
  "links": [{ "label": "Visit site", "url": "https://example.com" }]
}
```

| Field | Notes |
|---|---|
| `slug`, `name`, `type`, `published` | Required to show a project. `type` is `system`, `website` or `mobile` |
| `featured`, `private`, `order` | `private` hides images and links on the page |
| `coverFrame` | Optional. Set to `plain` to show a mockup cover without the browser frame |
| `section`, `conceptNote` | Set `section` to `concepts` to show the project under Concepts (my own idea projects). `conceptNote` is a short note shown on its page |
| `overview`, `role`, `problem`, `solution` | Text |
| `features`, `stack`, `challenges`, `results` | Lists of text |
| `userRoles`, `modules`, `workflow`, `architecture` | Extra fields for systems |
| `platforms`, `userFlow` | Extra fields for mobile apps |

Empty fields are hidden.

## Edit the profile

Everything else is in `public/data/profile.json`: introduction, technology stack, jobs, education and contact links. To add a CV, put the PDF in `public/assets/files/` and set `"cv"` to its file name. Set `"draft"` to `false` to remove the draft notice.

> **Note:** everything in `public/` can be downloaded by anyone. `private` and `published: false` only change what the page shows, so keep confidential data out of this folder.

## Credits

Technology icons are partly from [Simple Icons](https://simpleicons.org). Logos and trademarks belong to their owners. GSAP is used under its [standard license](https://gsap.com/standard-license).

## Suggestion forms

`public/suggest.js` sends suggestion forms from any of my sites to my WhatsApp or Gmail. Each project draws its own form and only marks it with `data-suggest`, `name` and `data-send`; the file's first comment lists them. A starter to copy is at https://www.basit.dev/suggest.html. A change to this file reaches every project that loads it.
