# aidenjajo.com

Personal portfolio site for Aiden B. Jajo — data analytics projects, resume, and background.

**Live at:** [aidenjajo.com](https://aidenjajo.com)

## Built with

Plain HTML, CSS, and vanilla JavaScript — no build step or framework. Fonts loaded from Google Fonts (Newsreader for headings, IBM Plex Sans for text).

## Structure

```
index.html              Homepage: the one-page resume (about, projects, experience, education, skills, contact)
about.html, journey.html  Redirects to /#about and /#experience (old links keep working)
projects/                Case studies for each portfolio project
assets/
  css/                  site.css, shared by the homepage and the case studies
  js/                   site.js (section highlighting, skill filter, local time)
  images/               Portraits and project chart images
documents/              Downloadable PDFs (resume, etc.)
```

## Projects

- **Medicare Part D Analysis** — `projects/medicare-part-d.html`
- **Airline Passenger Satisfaction** — `projects/airline-satisfaction.html`
- **Fraud Detection with SMOTE** — `projects/fraud-detection.html`

## Deployment

Hosted on GitHub Pages with a custom domain (see `CNAME`). Pushing to the default branch deploys automatically.
