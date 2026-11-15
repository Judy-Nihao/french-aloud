import { authorizeAccess } from "@/lib/access-token";
import { NextResponse } from "next/server";
import { voices, defaultVoiceId } from "@/lib/voices";

export const runtime = "nodejs";

export const GET = (request: Request) => {
  const denied = authorizeAccess(request);
  if (denied) return denied;
  return NextResponse.json(
    {
      voices: voices.map((voice) => ({
        ...voice,
        isDefault: voice.id === defaultVoiceId,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
};
