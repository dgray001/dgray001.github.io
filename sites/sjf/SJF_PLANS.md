# SJF Site — Draft Spec Summary

Source: Philip's email + `Page Drafts 1.docx` (draft pages, draft text, color scheme).
This is a summary of what was sent, not a design decision. Open questions are flagged.

## Organization

- **Name**: The St. Joseph Foundation (SJF)
- **Founded**: 1984, San Antonio, by Charles "Chuck" Wilson and his wife Terry
- **Mission**: assist the faithful in vindicating their rights under Catholic Canon Law;
  all services free of charge, funded by donations
- **Newsletter**: *Christifidelis*, ~6-8 issues/year, postal mail only
- **Address**: 85882 Water Works Rd., Hopedale, OH 43976 (corporate office remains Texas)
- **Phone**: 740-937-2054 · **Fax**: 866-257-6883 · **Email**: info@stjosephcanonlaw.com
- **EIN**: 74-2339653, 501(c)(3)
- **Copyright**: 2026
- **Logo**: St. Joseph lily-and-crest (whites, greens, browns, gold)

## Color scheme / design directives (from email)

- **Home banner**: stark white background, color logo, Name in **dark brown**, Mission
  Statement in **deep green**
- **Page-links bar**: black background, white text
- **Home body**: stark white background, black text
- **Home sidebar**: a "News" box for SJF news items
- **Secondary pages**: styled like CUF secondary pages — banner with logo + Name +
  Mission + the links bar, separated from body by a bold black strip; body black on
  stark white
- Payment methods shown: Visa / MasterCard / Discover (card-only donate)

## Navigation

Home · About Us · Christifidelis (Newsletter and References) · Articles, Opinions
(and Canon Law Links) · Priests · Parishes and Churches · News · Contact · Donate · Log In

Two nav labels are two-line in the draft: "Christifidelis / Newsletter and References"
and "Parishes / and Churches" — confirm intended.

## Pages

| Page | Status | Notes |
|---|---|---|
| Home | Text drafted | Banner + mission + News sidebar. Minor typo in source: "patronage of Saith Joseph" → "Saint". |
| About Us | **Stub** | "Provide a chronological history similar to the CUF history page." |
| Christifidelis | Text drafted | Newsletter info + **gated archive**: register for access to current issue + back issues. Registration enrolls the postal mailing list. |
| Articles, Opinions + Canon Law | Text drafted | ~24 article titles listed; Canon Law reference section with links to the 7 Books of the Code. |
| Priests | **Stub** | Info on priests' rights + "links to certain documents we prepared for our priests cases." Gating: **not specified**. |
| Parishes and Churches | **Stub** | Info on parishioners' rights + "links to documents for parish merger and church closure cases." Gating: **not specified**. |
| News | **Stub** | Regularly updated, like CUF news. Philip suggests it be the only sidebar, home-page only. |
| Contact | Text drafted | Strong policy copy (no anonymous/third-party requests). Requires an explicit acknowledgment ("I have read and understand the Contact Policy. I wish to proceed.") before the form. |
| Donate | Text drafted | Card-only. Standard authorize.net flow. |
| Log In / Register | Reuse | "Just like the one currently used on the [CUF] website" + registration. |

## New vs CUF (the real design work)

1. **Self-registration → mailing list.** Public register flow that captures name + postal
   address and enrolls the person for surface-mail Christifidelis. CUF has no self-signup
   (admin-created accounts only), so this needs new user-table columns and an endpoint.
2. **Gated downloads must be enforced server-side.** SJF content includes legal case
   documents that are legally confidential, so unlike CUF's faith facts, the role check
   cannot be client-side only. Confirmed gated: Christifidelis archive. TBD: which
   Priests/Parishes documents.
3. **Contact policy acknowledgment gate** before the contact form (trivial).
4. **reCAPTCHA verified server-side** on register/login/contact (must-fix, was never done
   on CUF).

## Editable-content requirement (from Daniel)

Informational page bodies should be **admin-editable content, not baked into the bundle**,
so rewording a page doesn't require a new release. Content stored as HTML in `data/`
(same mechanism as CUF's news/position-papers JSON), edited via the admin dashboard,
cache-busted via `data_control`.

## Immediate goal

A **dev page hosted on GitHub** for review. Pages don't need to be finished. Note:
GitHub Pages is static-only, so informational pages/layout/colors will render (they fetch
static JSON), but PHP-backed features (donate, login, admin save, gated download) will not
function there — those need the PHP host (InMotion) or a local PHP dev server.

## Open questions for Philip

- Which Priests / Parishes documents are confidential/member-gated vs public?
- What member roles/tiers exist (registered mailing-list member vs. anything higher)?
- Confirm the two-line nav labels and the final nav order.
- About Us, Priests, Parishes, News still need real text.

## Current

 - When someone signs up in SJF website they get manually added to onprem db
 - Currently, sjf new users have to get approved and manually added
 - sql server on prem was source of truth ??
 - One time donations don't have to go into db
 - Probably move to stripe + want qr code