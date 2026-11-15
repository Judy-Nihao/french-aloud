# French Aloud

A simple tool for listening to French with natural-sounding voices, powered by
ElevenLabs. Type or paste French text, choose a voice, and listen.

Try the live demo: https://french-aloud.judychen.dev

## Features

- **French text-to-speech** with six male and female voice options.
- **Adjustable playback speed** from 0.7× to 1.2×, with pitch preserved.
- **Playback controls** to stop audio or cancel generation.
- **Recent readings** saved in your browser for quickly revisiting texts.
- **One-click copying** of your French text.
- **Access token gate** with a token saved in this browser after validation.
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
