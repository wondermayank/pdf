<div align="center">

<img src="favicon.svg" alt="PDF Editor logo" width="96" height="96" />

# 📄 PDF Editor

### Edit, sign, merge and compress PDFs. Free and private.

**A full PDF editor that runs in your browser. Edit text, sign, fill forms, reorder pages, add a password and more.**
No sign-up, no watermark, no page limit, and your files never leave your device.

<br />

[![Use It Now](https://img.shields.io/badge/🚀_USE_IT_NOW-pdf.wondermayank.in-573AFC?style=for-the-badge)](https://pdf.wondermayank.in/)
[![Free](https://img.shields.io/badge/100%25-FREE-2ea44f?style=for-the-badge)](https://pdf.wondermayank.in/)
[![Private](https://img.shields.io/badge/PRIVATE-NEVER_UPLOADED-0A84FF?style=for-the-badge)](#-privacy)

[![Website](https://img.shields.io/badge/🌐_WONDERMAYANK.IN-1f2937?style=for-the-badge)](https://wondermayank.in/)
[![Contact](https://img.shields.io/badge/✉️_CONTACT-1f2937?style=for-the-badge)](https://wondermayank.in/contact)
[![GitHub](https://img.shields.io/badge/GITHUB-wondermayank-181717?style=for-the-badge&logo=github)](https://github.com/wondermayank)

<br />

[![Tech](https://skillicons.dev/icons?i=html,css,js,cloudflare)](#-deploy)

<br />

⭐ **If this helps you, please star the repo!** ⭐

</div>

---

> 🚀 **Looking for more features?** The more advanced version is here: **[wondermayank/wonderpdf](https://github.com/wondermayank/wonderpdf)**

## 🧭 How it works

| Step | What you do |
| :-: | --- |
| 1️⃣ **Open your PDF** | Press Open or drag the file onto the page. It stays on your device. |
| 2️⃣ **Edit it** | Pick a tool: edit text, add text, highlight, draw, shapes, images or your signature. |
| 3️⃣ **Organise or convert** | Use **Pages** to reorder or split, and **Convert** to compress, protect, number or watermark. |
| 4️⃣ **Save a new copy** | Press **Save PDF**. You get a new file and your original is never changed. |

## ✨ Features

| | Feature | Details |
| :-: | --- | --- |
| ✏️ | **Edit text** | Click a line of text and type new words. Works best on PDFs with real text. |
| ➕ | **Add text, draw, shapes, images** | Place them anywhere, then drag to move and resize |
| 🖍️ | **Highlight and whiteout** | Mark or cover parts of a page |
| ✍️ | **Sign PDF** | Draw, type or upload your signature, and save it in your browser to reuse |
| 📝 | **Fill forms** | Click a field to fill it, with optional flatten on save |
| 🗂️ | **Pages view** | Reorder, rotate, duplicate, delete, extract and split pages |
| 🔗 | **Merge PDFs** | Combine several PDFs into one |
| 🗜️ | **Compress** | Light (keeps text sharp) or Strong (smaller, pages become images) |
| 🔒 | **Password protect** | AES-256 encryption, with optional limits on printing, copying and editing |
| 🔓 | **Unlock PDF** | Remove a password you already know |
| 🔢 | **Page numbers and watermark** | Stamp numbers, text or an image on every page |
| ✂️ | **Crop and page size** | Trim margins, or fit pages onto A4, A3, A5, Letter or Legal |
| 🖼️ | **Convert** | PDF to PNG/JPG, images to PDF, and PDF to text |

## 🛠️ Separate tool pages

Each tool also has its own page for search engines and quick use:

| Tool | Page |
| --- | --- |
| Sign PDF | [`/sign-pdf.html`](https://pdf.wondermayank.in/sign-pdf.html) |
| Merge PDF | [`/merge-pdf.html`](https://pdf.wondermayank.in/merge-pdf.html) |
| Split PDF | [`/split-pdf.html`](https://pdf.wondermayank.in/split-pdf.html) |
| Compress PDF | [`/compress-pdf.html`](https://pdf.wondermayank.in/compress-pdf.html) |
| Protect PDF | [`/protect-pdf.html`](https://pdf.wondermayank.in/protect-pdf.html) |
| Unlock PDF | [`/unlock-pdf.html`](https://pdf.wondermayank.in/unlock-pdf.html) |
| Page numbers | [`/add-page-numbers.html`](https://pdf.wondermayank.in/add-page-numbers.html) |
| Watermark | [`/watermark-pdf.html`](https://pdf.wondermayank.in/watermark-pdf.html) |
| Crop PDF | [`/crop-pdf.html`](https://pdf.wondermayank.in/crop-pdf.html) |
| Page size | [`/resize-pdf.html`](https://pdf.wondermayank.in/resize-pdf.html) |
| Images to PDF | [`/jpg-to-pdf.html`](https://pdf.wondermayank.in/jpg-to-pdf.html) |
| PDF to images | [`/pdf-to-jpg.html`](https://pdf.wondermayank.in/pdf-to-jpg.html) |
| PDF to text | [`/pdf-to-text.html`](https://pdf.wondermayank.in/pdf-to-text.html) |

## 🔒 Privacy

- 🧠 Everything runs **inside your browser**
- 🚫 Your PDF is **never uploaded** to any server
- 🪪 Safe for ID cards, contracts and certificates
- 💾 The original file is never changed, because Save makes a new copy

## ⚠️ Good to know

- **Edit text** works best on PDFs that contain real text. A scanned PDF is only a picture, so use **Add text** on top of it.
- **Strong** compression turns pages into images, so the text can no longer be selected.
- **Unlock PDF** only works if you know the password. It cannot guess or break one.
- A lost password **cannot be recovered**, so keep it safe.
- The editor is built for a larger screen. It opens on phones, but a laptop is easier for detailed editing.

## 🖥️ Run it locally

```bash
git clone https://github.com/wondermayank/pdf.git
cd pdf
python3 -m http.server
```

Then open `http://localhost:8000`.

## 🚀 Deploy

It is a static site, so any static host works (Cloudflare Pages, Vercel, Netlify or GitHub Pages).

1. Upload **everything in this repo** and keep the folder structure.
2. Framework preset: **None**. Build command: *(empty)*. Output directory: the folder that has `index.html`.
3. After you host it, change `pdf.wondermayank.in` to your own domain in `index.html` (canonical and social links), `robots.txt` and `sitemap.xml`.

## 📜 License and credit

The code is **dual-licensed**. You can use it under either of:

- [MIT License](LICENSE-MIT)
- [Apache License 2.0](LICENSE-APACHE)

at your option. Both let you use, modify and share the code, but you **must keep the copyright notice and license** in every copy. If you pick Apache-2.0, you must also keep the [NOTICE](NOTICE) file. Third-party libraries used in the browser keep their own licenses.

If you use or fork this project, please give credit:

> Based on [PDF Editor](https://github.com/wondermayank/pdf) by [Wondermayank](https://wondermayank.in/)

## 📬 Contact

[![Website](https://img.shields.io/badge/WEBSITE-wondermayank.in-573AFC?style=for-the-badge)](https://wondermayank.in/)
[![Contact](https://img.shields.io/badge/CONTACT-wondermayank.in/contact-1f2937?style=for-the-badge)](https://wondermayank.in/contact)
[![Instagram](https://img.shields.io/badge/INSTAGRAM-wondermayank-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/wondermayank)
[![YouTube](https://img.shields.io/badge/YOUTUBE-@wondermayank-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@wondermayank)
[![Telegram](https://img.shields.io/badge/TELEGRAM-wondermayank-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://t.me/wondermayank)

<div align="center">

Made with ❤️ in India by **[Wondermayank](https://wondermayank.in/)**

</div>
