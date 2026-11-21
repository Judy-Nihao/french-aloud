# French Aloud

一個簡單的法文朗讀工具。輸入法文、選擇聲音，就能開始聆聽。

A simple tool for listening to French with natural-sounding voices, powered by
ElevenLabs. Type or paste French text, choose a voice, and listen.

Try the live demo: https://french-aloud.judychen.dev

<img width="1712" height="954" alt="French Aloud application screenshot" src="https://github.com/user-attachments/assets/d89769d3-f49a-4995-8fc1-2872afdd423b" />

<img width="1782" height="935" alt="French Aloud application screenshot" src="https://github.com/user-attachments/assets/794c0e4f-3cdb-4f8e-8c51-3a7221a92186" />

## Features

- **French text-to-speech** with six configured male and female voice options.
- **Adjustable playback speed** from 0.7× to 1.2×, with pitch preserved and no new generation request.
- **Playback controls** to stop audio or cancel generation.
- **Status toast** for speech preparation and errors, without shifting the reading controls.
- **Recent readings** keeping the latest 10 unique texts in this browser.
- **Copy and Clear** inside the editor, with plain-text copying.
- **Access token gate** rejecting requests without a valid shared token, without requiring user accounts.
- **Backend usage cap** to limit total service consumption.
- **Responsive layout** with a bottom history drawer on mobile and a side drawer on desktop.

## Built with

| Role                        | Technology                                         |
| --------------------------- | -------------------------------------------------- |
| Application                 | Next.js, React, TypeScript                         |
| Interface styling           | Tailwind CSS                                       |
| History drawer interactions | Base UI                                            |
| Icons                       | Lucide React                                       |
| Playback icon animation     | Motion, with a design adapted from Lucide Animated |
| Speech generation           | ElevenLabs                                         |
| Hosting                     | Vercel                                             |

The interface combines Base UI drawer interactions with custom Tailwind styling.
The playback icon and browser tab icon share the same Audio Lines shape.
