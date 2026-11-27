import { NextResponse } from "next/server";
import { MDT_COOKIE_NAME } from "@/lib/mdtAuth";

/** Fin de service : ferme la session du terminal (la session du site, elle, reste ouverte). */
export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(MDT_COOKIE_NAME, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
