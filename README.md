# aidenjajo.com

Personal portfolio site for Aiden B. Jajo — data analytics projects, resume, and background.

**Live at:** [aidenjajo.com](https://aidenjajo.com)

## Built with

Plain HTML, CSS, and vanilla JavaScript — no build step or framework. Fonts: the system font on Apple devices, Inter and JetBrains Mono from Google Fonts elsewhere.

## Structure

```
index.html              Homepage: the one-page resume (about, projects, experience, education, skills, contact)
about.html, journey.html  Redirects to /#about and /#experience (old links keep working)
projects/                Case studies for each portfolio project
assets/
  css/                  home.css (homepage) and site.css (case studies)
  js/                   site.js (section highlighting, skill filter, scroll-drifting bands, local time)
  images/               Portraits and project chart images
documents/              Downloadable PDFs (resume, etc.)
```

## Projects

- **Medicare Part D Analysis** — `projects/medicare-part-d.html`
- **Airline Passenger Satisfaction** — `projects/airline-satisfaction.html`
- **Fraud Detection with SMOTE** — `projects/fraud-detection.html`

## Deployment

Hosted on GitHub Pages with a custom domain (see `CNAME`). Pushing to the default branch deploys automatically.
