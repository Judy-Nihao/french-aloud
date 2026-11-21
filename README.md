# French Aloud

一個簡單的法文朗讀工具。輸入法文、選擇聲音，就能開始聆聽。

A simple tool for listening to French with natural-sounding voices, powered by
ElevenLabs. Type or paste French text, choose a voice, and listen.

Try the live demo: https://french-aloud.judychen.dev

<img width="1712" height="954" alt="image" src="https://github.com/user-attachments/assets/d89769d3-f49a-4995-8fc1-2872afdd423b" />

<img width="1782" height="935" alt="image" src="https://github.com/user-attachments/assets/794c0e4f-3cdb-4f8e-8c51-3a7221a92186" />

## Features

- **French text-to-speech** with six male and female voice options.
- **Adjustable playback speed** from 0.7× to 1.2×, with pitch preserved.
- **Playback controls** to stop audio or cancel generation.
- **Recent readings** saved in your browser for quickly revisiting texts.
- **One-click copying** of your French text.
- **Access token gate** rejects requests without a valid shared token, without requiring user accounts.
- **Backend usage cap** limits total service consumption.
- **Responsive layout** for mobile and desktop.

## Built with

Next.js, React, TypeScript, Tailwind CSS, and ElevenLabs.

## ElevenLabs API

French Aloud uses the ElevenLabs **Text to Speech** API to turn French text into
natural-sounding audio with a choice of six voices.

## Development and access setup

See [development conventions](docs/development.md) and
[access token setup and verification](docs/access-token.md) for local configuration,
Vercel environment variables, browser settings, and verification limits.

See [speech status toast behavior and verification](docs/status-toast.md) for
preparing, cancellation, and playback error feedback.
