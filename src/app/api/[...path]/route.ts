// Unknown API paths answer JSON (not the HTML 404 page).
import { NextResponse } from 'next/server';

const notFound = () => NextResponse.json({ error: 'Neznáma adresa' }, { status: 404, headers: { 'cache-control': 'no-store' } });

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
